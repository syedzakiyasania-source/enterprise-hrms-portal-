import { ensureSeeded } from "../src/lib/seed";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Seeding Enterprise HRMS database...");
  await ensureSeeded();
  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
