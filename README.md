# `schema:update` emits spurious DROP/ADD for CHECK constraints that already match the entities (postgres)

After creating the schema from the entities, `getUpdateSchemaSQL()` (i.e. `schema:update`) is **not empty** — MikroORM wants to drop and re-create every CHECK constraint, even though the database already matches the entities. The root cause is that introspection reads the CHECK definitions back differently than the metadata that just created them, and the comparator doesn't reconcile them.

## Repro

```
# terminal 1
docker compose up

# terminal 2
npm install
npm run repro
```

`npm run repro` builds the schema with `orm.schema.refresh()` and then prints `getUpdateSchemaSQL()` (expected: empty). Output:

```
=== schema:update against an in-sync database (expected: empty) ===

alter table "widget" drop constraint "email_domain_check";
alter table "widget" drop constraint "kind_value_check";
alter table "widget" drop constraint "name_matches_data";
alter table "widget" add constraint "email_domain_check" check (email NOT LIKE '%@evil.com');
alter table "widget" add constraint "kind_value_check" check (CASE WHEN kind = 'POSITIVE' THEN value > 0 ELSE true END);
alter table "widget" add constraint "name_matches_data" check (name = data->>'name');

=== how introspection reads the checks back ===

email_domain_check: email !~~ '%@evil.com'::text
kind_value_check: CHECK (
CASE
    WHEN ((kind)::text = 'POSITIVE'::text) THEN (value > 0)
    ELSE true
END)
name_matches_data: "data" in ('name')

column "data": mappedType=EnumType, enumItems=["name"]
```

## Three distinct problems in how checks are introspected

1. **Operator/cast reformatting is not reconciled.** `email NOT LIKE '%@evil.com'` is read back as `email !~~ '%@evil.com'::text`, so the comparator treats the unchanged constraint as different and re-creates it on every `schema:update`.
2. **`CASE` expressions are double-wrapped.** The introspected `expression` literally begins with `CHECK (` (`CHECK (\nCASE ... END)`) instead of holding only the inner predicate.
3. **`->>` operators are mis-parsed.** `name = data->>'name'` is read back as `"data" in ('name')` — a completely different, wrong expression. As a side effect it also corrupts the `data` column, whose `mappedType` becomes `EnumType` with `enumItems: ["name"]` instead of `JsonType`.

## Versions

`@mikro-orm/*@next` (7.1.4-dev.0), Postgres 17.
