import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { dutyAssignmentsTable } from "./duties";
import { membersTable } from "./members";

export const attendanceRecordsTable = pgTable("attendance_records", {
  id: serial("id").primaryKey(),
  dutyAssignmentId: integer("duty_assignment_id")
    .notNull()
    .references(() => dutyAssignmentsTable.id, { onDelete: "cascade" }),
  memberId: integer("member_id")
    .notNull()
    .references(() => membersTable.id, { onDelete: "cascade" }),
  scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AttendanceRecord = typeof attendanceRecordsTable.$inferSelect;
