import { DatabaseSchema, MikroORM } from "@mikro-orm/postgresql";

import config from "./mikro-orm.config.ts";

void (async () => {
  const orm = await MikroORM.init(config);

  // Build the schema directly from the entity metadata.
  await orm.schema.refresh();

  // The database now matches the entities exactly, so this should be empty.
  const sql = (await orm.schema.getUpdateSchemaSQL()).trim();
  console.log("=== schema:update against an in-sync database (expected: empty) ===\n");
  console.log(sql || "(empty)");

  // Show how introspection reads the check(s) back.
  const introspected = await DatabaseSchema.create(
    orm.em.getConnection(),
    orm.em.getPlatform(),
    orm.config,
  );
  const table = introspected.getTable("widget")!;
  console.log("\n=== introspected checks ===");
  for (const check of table.getChecks()) {
    console.log(`${check.name}: ${check.expression}`);
  }

  await orm.close();
})();
