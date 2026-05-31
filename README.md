# `migrator.up()` rewrites the committed snapshot because CHECK constraints don't round-trip (Postgres)

`migration:create` writes the snapshot from entity metadata; `migrator.up()` rewrites it from DB introspection. For CHECK constraints the two never agree, so `migrator.up()` dirties the committed snapshot even though the schema is identical. (The same mismatch makes `migration:create` want to drop+recreate every check.)

## Repro

```
# terminal 1
docker compose up

# terminal 2
npm install
npm run repro   # runs orm.migrator.up()
git diff        # src/migrations/.snapshot-postgres.json has been rewritten
```

Expected: clean `git diff` (the committed snapshot already matches the entities + migration).

Actual: `src/migrations/.snapshot-postgres.json` is rewritten, with three distinct CHECK problems:

```diff
       "checks": [
         {
           "name": "email_domain_check",
-          "expression": "email NOT LIKE '%@evil.com'",
-          "definition": "check (email NOT LIKE '%@evil.com')"
+          "expression": "email !~~ '%@evil.com'::text",
+          "definition": "CHECK (((email)::text !~~ '%@evil.com'::text))",
+          "columnName": "email"
         },
         {
           "name": "kind_value_check",
-          "expression": "CASE WHEN kind = 'POSITIVE' THEN value > 0 ELSE true END",
-          "definition": "check (CASE WHEN kind = 'POSITIVE' THEN value > 0 ELSE true END)"
+          "expression": "CHECK (\nCASE\n    WHEN ((kind)::text = 'POSITIVE'::text) THEN (value > 0)\n    ELSE true\nEND)",
+          "definition": "CHECK (\nCASE\n    WHEN ((kind)::text = 'POSITIVE'::text) THEN (value > 0)\n    ELSE true\nEND)",
+          "columnName": "kind"
         },
         {
           "name": "name_matches_data",
-          "expression": "name = data->>'name'",
-          "definition": "check (name = data->>'name')"
+          "expression": "\"data\" in ('name')",
+          "definition": "check (\"data\" in ('name'))",
+          "columnName": "data"
         }
       ],
```

1. **Operator/cast reformatting is not normalized.** `email NOT LIKE '%@evil.com'` comes back as `(email)::text !~~ '%@evil.com'::text` and `check (...)` becomes `CHECK ((...))`. The constraint is semantically identical but the comparator treats it as changed.
2. **`CASE` expressions are double-wrapped.** The introspected `expression` becomes `CHECK (\nCASE ... END)` — the literal `CHECK (` prefix leaks into the `expression` field (it should hold the inner predicate only).
3. **`->>` JSON operators are mis-parsed.** `name = data->>'name'` is introspected as `"data" in ('name')` — a completely different, wrong expression. As a side effect it also corrupts the `data` column, flipping `mappedType` from `json` to `enum` with `enumItems: ["name"]`:

```diff
         "data": {
           ...
-          "enumItems": [],
-          "mappedType": "json"
+          "enumItems": [
+            "name"
+          ],
+          "mappedType": "enum"
         },
```

## Versions

`@mikro-orm/*@next` (7.1.4-dev.0), Postgres 17.
