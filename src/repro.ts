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

  // Why: introspection reads the CHECK definitions back differently than the
  // metadata that just created them.
  const introspected = await DatabaseSchema.create(
    orm.em.getConnection(),
    orm.em.getPlatform(),
    orm.config,
  );
  const widget = introspected.getTable("widget")!;
  console.log("\n=== how introspection reads the checks back ===\n");
  for (const check of widget.getChecks()) {
    console.log(`${check.name}: ${check.expression}`);
  }
  const data = widget.getColumns().find((c) => c.name === "data")!;
  console.log(
    `\ncolumn "data": mappedType=${data.mappedType?.constructor.name}, enumItems=${JSON.stringify(data.enumItems)}`,
  );

  await orm.close();
})();
