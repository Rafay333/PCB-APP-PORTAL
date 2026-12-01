/**
 * Upsert all 16 official PCB regions (no staff).
 * Usage: npx tsx prisma/seed-regions.ts
 */
import { PrismaClient } from '@prisma/client';
import { PCB_REGIONS } from '../src/domain/pcbRegions';

const prisma = new PrismaClient();

async function main() {
  for (const r of PCB_REGIONS) {
    await prisma.region.upsert({
      where: { code: r.code },
      create: { code: r.code, name: r.name },
      update: { name: r.name, isActive: true },
    });
  }
  console.log(`Upserted ${PCB_REGIONS.length} PCB regions.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());