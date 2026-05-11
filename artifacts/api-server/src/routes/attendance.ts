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

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function currentTimeHHMM(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

async function buildAttendanceDetail(
  record: typeof attendanceRecordsTable.$inferSelect
) {
  const [duty] = await db
    .select()
    .from(dutyAssignmentsTable)
    .where(eq(dutyAssignmentsTable.id, record.dutyAssignmentId));
  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, record.memberId));

  return {
    id: record.id,
    dutyAssignmentId: record.dutyAssignmentId,
    memberId: record.memberId,
    memberName: member?.name ?? "Unknown",
    memberEmail: member?.email ?? "",
    memberOrganization: member?.organization ?? "",
    designation: duty?.designation ?? "",
    startTime: duty?.startTime ?? "",
    endTime: duty?.endTime ?? "",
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

  // Get all duty assignments for this event
  const duties = await db
    .select()
    .from(dutyAssignmentsTable)
    .where(eq(dutyAssignmentsTable.eventId, params.data.id));

  if (duties.length === 0) {
    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="attendance-event-${params.data.id}.csv"`
      );
      res.send("ID,Member Name,Email,Organization,Designation,Start Time,End Time,Scanned At\n");
    } else {
      res.json([]);
    }
    return;
  }

  const dutyIds = duties.map((d) => d.id);
  const records = await db
    .select()
    .from(attendanceRecordsTable)
    .where(
      dutyIds.length === 1
        ? eq(attendanceRecordsTable.dutyAssignmentId, dutyIds[0]!)
        : eq(attendanceRecordsTable.dutyAssignmentId, dutyIds[0]!) // we'll fix with IN below
    );

  // Fetch all records for the event duties using raw query
  const allRecords: (typeof attendanceRecordsTable.$inferSelect)[] = [];
  for (const dutyId of dutyIds) {
    const recs = await db
      .select()
      .from(attendanceRecordsTable)
      .where(eq(attendanceRecordsTable.dutyAssignmentId, dutyId));
    allRecords.push(...recs);
  }

  const details = await Promise.all(allRecords.map(buildAttendanceDetail));
  details.sort(
    (a, b) => new Date(a.scannedAt).getTime() - new Date(b.scannedAt).getTime()
  );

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
        `"${d.designation}"`,
        d.startTime,
        d.endTime,
        new Date(d.scannedAt).toISOString(),
      ].join(",")
    );

    res.send(
      [
        "ID,Member Name,Email,Organization,Designation,Start Time,End Time,Scanned At",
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

  // Find the member by QR code
  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.qrCode, parsed.data.qrCode));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  // Find duty assignment for this member in this event
  const [duty] = await db
    .select()
    .from(dutyAssignmentsTable)
    .where(
      and(
        eq(dutyAssignmentsTable.eventId, parsed.data.eventId),
        eq(dutyAssignmentsTable.memberId, member.id)
      )
    );

  if (!duty) {
    res.json({
      member,
      accessGranted: false,
      alreadyLogged: false,
      duty: null,
      attendance: null,
      message: "No duty assignment found for this member in this event.",
    });
    return;
  }

  // Check time window
  const now = currentTimeHHMM();
  const nowMin = timeToMinutes(now);
  const startMin = timeToMinutes(duty.startTime);
  const endMin = timeToMinutes(duty.endTime);
  const inWindow = nowMin >= startMin && nowMin <= endMin;

  const dutyDetail = {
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
  };

  if (!inWindow) {
    res.json({
      member,
      accessGranted: false,
      alreadyLogged: false,
      duty: dutyDetail,
      attendance: null,
      message: `Outside duty window (${duty.startTime} – ${duty.endTime}). Current time: ${now}.`,
    });
    return;
  }

  // Check if already logged
  const [existingRecord] = await db
    .select()
    .from(attendanceRecordsTable)
    .where(eq(attendanceRecordsTable.dutyAssignmentId, duty.id));

  if (existingRecord) {
    const detail = await buildAttendanceDetail(existingRecord);
    res.json({
      member,
      accessGranted: true,
      alreadyLogged: true,
      duty: dutyDetail,
      attendance: detail,
      message: "Attendance already recorded for this duty.",
    });
    return;
  }

  // Create attendance record
  const [record] = await db
    .insert(attendanceRecordsTable)
    .values({ dutyAssignmentId: duty.id, memberId: member.id })
    .returning();

  const detail = await buildAttendanceDetail(record);

  res.json({
    member,
    accessGranted: true,
    alreadyLogged: false,
    duty: dutyDetail,
    attendance: detail,
    message: `Attendance logged for ${member.name} at ${duty.designation}.`,
  });
});

export default router;
