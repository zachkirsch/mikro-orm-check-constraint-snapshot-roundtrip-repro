import { Check, Entity, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "widget" })
@Check({ name: "email_domain_check", expression: "email NOT LIKE '%@evil.com'" })
export class Widget {
  @PrimaryKey({ type: "number" })
  id!: number;

  @Property({ type: "string" })
  email!: string;
}
