import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import {
  db,
  attendanceRecordsTable,
  dutyAssignmentsTable,
  membersTable,
  eventsTable,
} from "@workspace/db";
import { z } from "zod";

const router: IRouter = Router();

const IdParam = z.object({ id: z.coerce.number().int().positive() });

const ScanInputSchema = z.object({
  qrCode: z.string().min(1),
  eventId: z.number().int().positive(),
});

async function buildAttendanceDetail(
  record: typeof attendanceRecordsTable.$inferSelect
) {
  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, record.memberId));

  if (record.dutyAssignmentId) {
    const [duty] = await db
      .select()
      .from(dutyAssignmentsTable)
      .where(eq(dutyAssignmentsTable.id, record.dutyAssignmentId));

    return {
      id: record.id,
      dutyAssignmentId: record.dutyAssignmentId,
      memberId: record.memberId,
      memberName: member?.name ?? "Unknown",
      memberEmail: member?.email ?? "",
      memberOrganization: member?.organization ?? "",
      memberUnit: member?.unit ?? "",
      designation: duty?.designation ?? null,
      startTime: duty?.startTime ?? null,
      endTime: duty?.endTime ?? null,
      isWalkIn: false,
      scannedAt: record.scannedAt,
    };
  }

  return {
    id: record.id,
    dutyAssignmentId: null,
    memberId: record.memberId,
    memberName: member?.name ?? "Unknown",
    memberEmail: member?.email ?? "",
    memberOrganization: member?.organization ?? "",
    memberUnit: member?.unit ?? "",
    designation: null,
    startTime: null,
    endTime: null,
    isWalkIn: true,
    scannedAt: record.scannedAt,
  };
}

router.get("/events/:id/attendance", async (req, res): Promise<void> => {
  const params = IdParam.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid event ID" });
    return;
  }

  const format = String(req.query["format"] ?? "json");

  const allRecords = await db
    .select()
    .from(attendanceRecordsTable)
    .where(eq(attendanceRecordsTable.eventId, params.data.id))
    .orderBy(attendanceRecordsTable.scannedAt);

  const details = await Promise.all(allRecords.map(buildAttendanceDetail));

  if (format === "csv") {
    const [event] = await db
      .select()
      .from(eventsTable)
      .where(eq(eventsTable.id, params.data.id));

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="attendance-${event?.name ?? "event"}-${params.data.id}.csv"`
    );

    const rows = details.map((d) =>
      [
        d.id,
        `"${d.memberName}"`,
        `"${d.memberEmail}"`,
        `"${d.memberOrganization}"`,
        `"${d.memberUnit ?? ""}"`,
        `"${d.designation ?? "Walk-in"}"`,
        d.startTime ?? "",
        d.endTime ?? "",
        new Date(d.scannedAt).toISOString(),
      ].join(",")
    );

    res.send(
      [
        "ID,Member Name,Email,Organization,Unit,Designation,Start Time,End Time,Scanned At",
        ...rows,
      ].join("\n")
    );
    return;
  }

  res.json(details);
});

router.post("/attendance/scan", async (req, res): Promise<void> => {
  const parsed = ScanInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Find member by QR code
  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.qrCode, parsed.data.qrCode));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  // Check for existing attendance record for this member+event
  const [existingRecord] = await db
    .select()
    .from(attendanceRecordsTable)
    .where(
      and(
        eq(attendanceRecordsTable.memberId, member.id),
        eq(attendanceRecordsTable.eventId, parsed.data.eventId)
      )
    );

  // Find duty assignment (optional)
  const [duty] = await db
    .select()
    .from(dutyAssignmentsTable)
    .where(
      and(
        eq(dutyAssignmentsTable.eventId, parsed.data.eventId),
        eq(dutyAssignmentsTable.memberId, member.id)
      )
    );

  const dutyDetail = duty
    ? {
        id: duty.id,
        eventId: duty.eventId,
        memberId: duty.memberId,
        memberName: member.name,
        memberEmail: member.email,
        memberOrganization: member.organization,
        designation: duty.designation,
        startTime: duty.startTime,
        endTime: duty.endTime,
        createdAt: duty.createdAt,
      }
    : null;

  const isWalkIn = !duty;

  if (existingRecord) {
    const detail = await buildAttendanceDetail(existingRecord);
    res.json({
      member,
      accessGranted: true,
      alreadyLogged: true,
      isWalkIn,
      duty: dutyDetail,
      attendance: detail,
      message: "Attendance already recorded.",
    });
    return;
  }

  // Log attendance — works for all members regardless of duty assignment
  const [record] = await db
    .insert(attendanceRecordsTable)
    .values({
      dutyAssignmentId: duty?.id ?? null,
      memberId: member.id,
      eventId: parsed.data.eventId,
    })
    .returning();

  const detail = await buildAttendanceDetail(record);

  const msg = duty
    ? `Attendance logged for ${member.name} — ${duty.designation} (${duty.startTime}–${duty.endTime}).`
    : `Walk-in attendance logged for ${member.name}.`;

  res.json({
    member,
    accessGranted: true,
    alreadyLogged: false,
    isWalkIn,
    duty: dutyDetail,
    attendance: detail,
    message: msg,
  });
});

export default router;
