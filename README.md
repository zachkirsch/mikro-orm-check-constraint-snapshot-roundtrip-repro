# `schema:update` re-creates a CHECK constraint that already matches (Postgres reformats the operator) (postgres)

After creating the schema from the entities, `getUpdateSchemaSQL()` (`schema:update`) is **not empty** — MikroORM drops and re-creates a CHECK constraint that is already present and semantically identical. Postgres rewrites the operator on storage (`NOT LIKE` → `!~~`) and keeps a `::text` cast on the literal, and MikroORM compares that introspected form against the as-authored metadata string, so it always sees a difference.

## Repro

```
# terminal 1
docker compose up

# terminal 2
npm install
npm run repro
```

Output:

```
=== schema:update against an in-sync database (expected: empty) ===

alter table "widget" drop constraint "email_domain_check";
alter table "widget" add constraint "email_domain_check" check (email NOT LIKE '%@evil.com');

=== introspected checks ===
email_domain_check: email !~~ '%@evil.com'::text
```

The entity check is `email NOT LIKE '%@evil.com'`; introspection reads it back as `email !~~ '%@evil.com'::text` (Postgres' canonical form). The two are equivalent, but the comparator treats them as different and re-creates the constraint on every `schema:update`.

## Versions

`@mikro-orm/*@next` (7.1.4-dev.0), Postgres 17.
