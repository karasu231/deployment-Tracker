import { pgTable, text, serial } from "drizzle-orm/pg-core";

export const staffTable = pgTable("staff", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  role: text("role").notNull(),
  pinHash: text("pin_hash").notNull(),
});

export type Staff = typeof staffTable.$inferSelect;
