import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import multer from "multer";
import * as XLSX from "xlsx";
import { db, membersTable } from "@workspace/db";
import {
  CreateMemberBody,
  ScanMemberParams,
  GetMemberParams,
  DeleteMemberParams,
} from "@workspace/api-zod";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function generateMemberQrPayload(id: number, email: string): string {
  return `MEMBER:${id}:${email}`;
}

router.get("/members/stats", async (_req, res): Promise<void> => {
  const rows = await db.select().from(membersTable);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const total = rows.length;
  const uersc = rows.filter((m) => m.organization === "UERSC").length;
  const drrrc = rows.filter((m) => m.organization === "DRRRC").length;
  const both = rows.filter((m) => m.organization === "BOTH").length;
  const recentJoins = rows.filter((m) => new Date(m.createdAt) >= thirtyDaysAgo).length;

  res.json({ total, recentJoins, uersc, drrrc, both });
});

router.post("/members/import", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  let rows: Record<string, unknown>[];
  try {
    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]!];
    rows = XLSX.utils.sheet_to_json(sheet!) as Record<string, unknown>[];
  } catch {
    res.status(400).json({ error: "Could not parse file. Use CSV or Excel format." });
    return;
  }

  const created: (typeof membersTable.$inferSelect)[] = [];
  const errors: string[] = [];
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const name = String(row["name"] ?? row["Name"] ?? "").trim();
    const email = String(row["email"] ?? row["Email"] ?? "").trim().toLowerCase();
    const phone = String(row["phone"] ?? row["Phone"] ?? "").trim() || null;
    const organization = String(row["organization"] ?? row["Organization"] ?? "UERSC")
      .trim()
      .toUpperCase();
    const unit = String(row["unit"] ?? row["Unit"] ?? "").trim() || null;

    if (!name || !email) {
      errors.push(`Row ${i + 2}: missing name or email`);
      continue;
    }

    if (!email.includes("@")) {
      errors.push(`Row ${i + 2}: invalid email "${email}"`);
      continue;
    }

    const validOrg = ["UERSC", "DRRRC", "BOTH"].includes(organization)
      ? organization
      : "UERSC";

    try {
      const existing = await db
        .select()
        .from(membersTable)
        .where(eq(membersTable.email, email));

      if (existing.length > 0) {
        skipped++;
        continue;
      }

      const tempQr = `TEMP:${Date.now()}:${email}`;
      const [member] = await db
        .insert(membersTable)
        .values({ name, email, phone, organization: validOrg, unit, qrCode: tempQr })
        .returning();

      const finalQr = generateMemberQrPayload(member.id, member.email);
      const [updated] = await db
        .update(membersTable)
        .set({ qrCode: finalQr })
        .where(eq(membersTable.id, member.id))
        .returning();

      created.push(updated);
    } catch (err: any) {
      errors.push(`Row ${i + 2}: ${err?.message ?? "Unknown error"}`);
    }
  }

  res.json({ created: created.length, skipped, errors, members: created });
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

router.get("/members", async (_req, res): Promise<void> => {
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
      organization: parsed.data.organization,
      unit: parsed.data.unit ?? null,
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

router.patch("/members/:id/unit", async (req, res): Promise<void> => {
  const params = GetMemberParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const unit = req.body?.unit ?? null;

  const [updated] = await db
    .update(membersTable)
    .set({ unit: unit ? String(unit).trim() || null : null })
    .where(eq(membersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(updated);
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
