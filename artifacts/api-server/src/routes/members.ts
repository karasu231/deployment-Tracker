import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import QRCode from "qrcode";
import { db, membersTable } from "@workspace/db";
import {
  CreateMemberBody,
  ScanMemberParams,
  GetMemberParams,
  DeleteMemberParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateMemberQrPayload(id: number, email: string): string {
  return `MEMBER:${id}:${email}`;
}

router.get("/members/stats", async (req, res): Promise<void> => {
  const rows = await db.select().from(membersTable);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const total = rows.length;
  const basic = rows.filter((m) => m.membershipType === "basic").length;
  const premium = rows.filter((m) => m.membershipType === "premium").length;
  const vip = rows.filter((m) => m.membershipType === "vip").length;
  const recentJoins = rows.filter((m) => new Date(m.createdAt) >= thirtyDaysAgo).length;

  res.json({ total, basic, premium, vip, recentJoins });
});

router.get("/members/scan/:qrCode", async (req, res): Promise<void> => {
  const params = ScanMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.qrCode, params.data.qrCode));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(member);
});

router.get("/members", async (req, res): Promise<void> => {
  const members = await db
    .select()
    .from(membersTable)
    .orderBy(sql`${membersTable.createdAt} DESC`);
  res.json(members);
});

router.post("/members", async (req, res): Promise<void> => {
  const parsed = CreateMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existingEmail = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.email, parsed.data.email));

  if (existingEmail.length > 0) {
    res.status(409).json({ error: "A member with this email already exists" });
    return;
  }

  const tempQr = `TEMP:${Date.now()}:${parsed.data.email}`;
  const [member] = await db
    .insert(membersTable)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone ?? null,
      membershipType: parsed.data.membershipType,
      memberRole: parsed.data.memberRole,
      organization: parsed.data.organization,
      notes: parsed.data.notes ?? null,
      qrCode: tempQr,
    })
    .returning();

  const finalQrCode = generateMemberQrPayload(member.id, member.email);

  const [updated] = await db
    .update(membersTable)
    .set({ qrCode: finalQrCode })
    .where(eq(membersTable.id, member.id))
    .returning();

  res.status(201).json(updated);
});

router.get("/members/:id", async (req, res): Promise<void> => {
  const params = GetMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.id, params.data.id));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(member);
});

router.delete("/members/:id", async (req, res): Promise<void> => {
  const params = DeleteMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(membersTable)
    .where(eq(membersTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
