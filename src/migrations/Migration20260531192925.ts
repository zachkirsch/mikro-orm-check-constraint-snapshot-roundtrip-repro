import { Migration } from '@mikro-orm/migrations';

export class Migration20260531192925 extends Migration {

  override up(): void | Promise<void> {
    this.addSql(`create table "widget" ("id" serial primary key, "email" varchar(255) not null, "name" varchar(255) not null, "data" jsonb not null, "kind" varchar(255) not null, "value" int not null);`);

    this.addSql(`alter table "widget" add constraint "kind_value_check" check (CASE WHEN kind = 'POSITIVE' THEN value > 0 ELSE true END);`);
    this.addSql(`alter table "widget" add constraint "name_matches_data" check (name = data->>'name');`);
    this.addSql(`alter table "widget" add constraint "email_domain_check" check (email NOT LIKE '%@evil.com');`);
  }

  override down(): void | Promise<void> {
    this.addSql(`drop table if exists "widget" cascade;`);
  }

}
