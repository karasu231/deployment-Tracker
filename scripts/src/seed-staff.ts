import bcrypt from "bcryptjs";
import { db, staffTable } from "@workspace/db";

const staff = [
  { name: "Commander", role: "Commander", pin: "1111" },
  { name: "Operations Chief", role: "Operations Chief", pin: "2222" },
  { name: "Logistics Officer", role: "Logistics Officer", pin: "3333" },
  { name: "Secretary", role: "Secretary", pin: "4444" },
];

for (const s of staff) {
  const pinHash = await bcrypt.hash(s.pin, 10);
  await db
    .insert(staffTable)
    .values({ name: s.name, role: s.role, pinHash })
    .onConflictDoUpdate({ target: staffTable.name, set: { pinHash } });
  console.log("Seeded:", s.name);
}

process.exit(0);
