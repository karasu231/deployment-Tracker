import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { eventsTable } from "./events";
import { membersTable } from "./members";

export const dutyAssignmentsTable = pgTable("duty_assignments", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id")
    .notNull()
    .references(() => eventsTable.id, { onDelete: "cascade" }),
  memberId: integer("member_id")
    .notNull()
    .references(() => membersTable.id, { onDelete: "cascade" }),
  designation: text("designation").notNull(),
  startTime: text("start_time").notNull(), // HH:MM (24h)
  endTime: text("end_time").notNull(),     // HH:MM (24h)
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DutyAssignment = typeof dutyAssignmentsTable.$inferSelect;
