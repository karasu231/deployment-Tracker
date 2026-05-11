import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, dutyAssignmentsTable, eventsTable, membersTable, attendanceRecordsTable } from "@workspace/db";
import { z } from "zod";

const router: IRouter = Router();

const IdParam = z.object({
  id: z.coerce.number().int().positive(),
  dutyId: z.coerce.number().int().positive().optional(),
});

const DutyInputSchema = z.object({
  memberId: z.number().int().positive(),
  designation: z.string().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM"),
});

const SwapSchema = z.object({
  newMemberId: z.number().int().positive(),
});

async function buildDutyDetail(duty: typeof dutyAssignmentsTable.$inferSelect) {
  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, duty.memberId));
  return {
    id: duty.id,
    eventId: duty.eventId,
    memberId: duty.memberId,
    memberName: member?.name ?? "Unknown",
    memberEmail: member?.email ?? "",
    memberOrganization: member?.organization ?? "",
    designation: duty.designation,
    startTime: duty.startTime,
    endTime: duty.endTime,
    createdAt: duty.createdAt,
  };
}

router.get("/events/:id/duties", async (req, res): Promise<void> => {
  const params = IdParam.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const duties = await db
    .select()
    .from(dutyAssignmentsTable)
    .where(eq(dutyAssignmentsTable.eventId, params.data.id))
    .orderBy(dutyAssignmentsTable.startTime);

  const details = await Promise.all(duties.map(buildDutyDetail));
  res.json(details);
});

router.post("/events/:id/duties", async (req, res): Promise<void> => {
  const params = IdParam.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const parsed = DutyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [event] = await db
    .select()
    .from(eventsTable)
    .where(eq(eventsTable.id, params.data.id));
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, parsed.data.memberId));
  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const [duty] = await db
    .insert(dutyAssignmentsTable)
    .values({
      eventId: params.data.id,
      memberId: parsed.data.memberId,
      designation: parsed.data.designation,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
    })
    .returning();

  res.status(201).json(await buildDutyDetail(duty));
});

router.delete("/events/:id/duties/:dutyId", async (req, res): Promise<void> => {
  const params = z
    .object({ id: z.coerce.number(), dutyId: z.coerce.number() })
    .safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [deleted] = await db
    .delete(dutyAssignmentsTable)
    .where(
      and(
        eq(dutyAssignmentsTable.id, params.data.dutyId),
        eq(dutyAssignmentsTable.eventId, params.data.id)
      )
    )
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Duty assignment not found" });
    return;
  }

  res.sendStatus(204);
});

router.put("/events/:id/duties/:dutyId/swap", async (req, res): Promise<void> => {
  const params = z
    .object({ id: z.coerce.number(), dutyId: z.coerce.number() })
    .safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const parsed = SwapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, parsed.data.newMemberId));
  if (!member) {
    res.status(404).json({ error: "New member not found" });
    return;
  }

  // Delete any attendance records for the old assignment so they don't carry over
  await db
    .delete(attendanceRecordsTable)
    .where(eq(attendanceRecordsTable.dutyAssignmentId, params.data.dutyId));

  const [updated] = await db
    .update(dutyAssignmentsTable)
    .set({ memberId: parsed.data.newMemberId })
    .where(
      and(
        eq(dutyAssignmentsTable.id, params.data.dutyId),
        eq(dutyAssignmentsTable.eventId, params.data.id)
      )
    )
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Duty assignment not found" });
    return;
  }

  res.json(await buildDutyDetail(updated));
});

export default router;
