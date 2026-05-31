import {
  Check,
  Entity,
  PrimaryKey,
  Property,
} from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "widget" })
// (1) operator/cast reformatting: Postgres stores `NOT LIKE` as `!~~` with `::text` casts
@Check({ name: "email_domain_check", expression: "email NOT LIKE '%@evil.com'" })
// (2) JSON `->>` operator: Postgres stores `(name)::text = (data ->> 'name'::text)`
@Check({ name: "name_matches_data", expression: "name = data->>'name'" })
// (3) CASE expression: introspected definition is re-wrapped as `check (CHECK (...))`
@Check({
  name: "kind_value_check",
  expression: "CASE WHEN kind = 'POSITIVE' THEN value > 0 ELSE true END",
})
export class Widget {
  @PrimaryKey({ type: "number" })
  id!: number;

  @Property({ type: "string" })
  email!: string;

  @Property({ type: "string" })
  name!: string;

  @Property({ type: "json" })
  data!: unknown;

  @Property({ type: "string" })
  kind!: string;

  @Property({ type: "number" })
  value!: number;
}
