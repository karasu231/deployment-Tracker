import bcrypt from "bcryptjs";
import { db, staffTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const STAFF = [
  { name: "Commander", role: "Commander", pin: "1111" },
  { name: "Operations Chief", role: "Operations Chief", pin: "2222" },
  { name: "Logistics Officer", role: "Logistics Officer", pin: "3333" },
  { name: "Secretary", role: "Secretary", pin: "4444" },
];

export async function seedStaff() {
  const existing = await db.select({ id: staffTable.id }).from(staffTable).limit(1);
  if (existing.length > 0) return;

  for (const s of STAFF) {
    const pinHash = await bcrypt.hash(s.pin, 10);
    await db
      .insert(staffTable)
      .values({ name: s.name, role: s.role, pinHash })
      .onConflictDoNothing();
  }
}
