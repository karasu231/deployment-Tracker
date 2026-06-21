import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { dutyAssignmentsTable } from "./duties";
import { membersTable } from "./members";
import { eventsTable } from "./events";

export const attendanceRecordsTable = pgTable("attendance_records", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id")
    .notNull()
    .references(() => eventsTable.id, { onDelete: "cascade" }),
  dutyAssignmentId: integer("duty_assignment_id")
    .references(() => dutyAssignmentsTable.id, { onDelete: "set null" }),
  memberId: integer("member_id")
    .notNull()
    .references(() => membersTable.id, { onDelete: "cascade" }),
  scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AttendanceRecord = typeof attendanceRecordsTable.$inferSelect;
