/**
 * After renumber-ids.sql, move uploads/faces/{old-guid} to uploads/faces/1, 2, 3.
 *
 * From backend/:
 *   npx tsx prisma/scripts/rename-face-folders.ts
 */
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();
const uploadRoot = process.env.UPLOAD_ROOT
  ? path.resolve(process.env.UPLOAD_ROOT)
  : path.resolve(process.cwd(), 'uploads');

async function main() {
  const rows = await prisma.$queryRawUnsafe<Array<{ oldId: string; newId: number }>>(
    `SELECT CONVERT(varchar(36), oldId) AS oldId, newId FROM dbo.IdMap WHERE entity = N'User' ORDER BY newId`,
  );
  const faces = path.join(uploadRoot, 'faces');
  if (!fs.existsSync(faces)) {
    console.log('No faces folder:', faces);
    return;
  }

  let moved = 0;
  for (const row of rows) {
    const next = path.join(faces, String(row.newId));
    const from = [row.oldId, row.oldId.toLowerCase(), row.oldId.toUpperCase()]
      .map((name) => path.join(faces, name))
      .find((folder) => fs.existsSync(folder));
    if (!from) continue;
    if (path.resolve(from) === path.resolve(next)) continue;
    if (fs.existsSync(next)) {
      console.log('already numbered, left in place:', path.basename(from));
      continue;
    }
    fs.renameSync(from, next);
    moved += 1;
    console.log(`${path.basename(from)} -> ${row.newId}`);
  }
  console.log(`Moved ${moved} face folder(s) under ${faces}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
