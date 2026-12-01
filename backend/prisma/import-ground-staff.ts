/**
 * Import Regional Ground Staff data.xlsx → Region, Venue, User (EMPLOYEE).
 *
 * Usage (from backend/):
 *   npm run import:ground-staff -- "../Regional Ground Staff data.xlsx"
 *
 * Env:
 *   DATABASE_URL          — SQL Server (laptop or ECS-AIMATIX)
 *   IMPORT_DEFAULT_PASSWORD — temp mobile password (default ChangeMe123!)
 */
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';
import { LeaveType } from '../src/domain/enums';
import { resolvePcbRegion } from '../src/domain/pcbRegions';

const prisma = new PrismaClient();

type StaffRow = {
  fullName: string;
  cnic: string;
  designation: string;
  region: string;
  venue: string;
};

function normalizeCnic(cnic: string): string {
  const digits = cnic.replace(/\D/g, '');
  if (digits.length !== 13) return cnic.trim();
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function syntheticEmail(cnic: string, fullName: string): string {
  const digits = cnic.replace(/\D/g, '');
  const slug = fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '')
    .slice(0, 40);
  return `${slug || 'staff'}.${digits}@ground.pcb.gov.pk`;
}

function parseWorkbook(filePath: string): StaffRow[] {
  const wb = XLSX.readFile(filePath, { cellDates: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: null,
    raw: false,
  });

  let headerRow = -1;
  let col: Record<string, number> = {};
  for (let i = 0; i < matrix.length; i++) {
    const row = matrix[i];
    if (!row) continue;
    const cells = row.map((c) => (c == null ? '' : String(c).trim()));
    const idxCnic = cells.findIndex((c) => c.toLowerCase() === 'cnic');
    if (idxCnic >= 0) {
      headerRow = i;
      cells.forEach((label, j) => {
        const key = label.toLowerCase().replace(/\s+/g, ' ');
        if (key.includes('name') && !key.includes('ground')) col.name = j;
        if (key === 'cnic') col.cnic = j;
        if (key.includes('deslgnatlon') || key.includes('designation')) col.designation = j;
        if (key === 'region') col.region = j;
        if (key.includes('ground') || key.includes('venue')) col.venue = j;
      });
      break;
    }
  }

  if (headerRow < 0 || col.cnic == null) {
    throw new Error('Could not find header row with CNIC column in spreadsheet.');
  }

  const out: StaffRow[] = [];
  for (let i = headerRow + 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!row) continue;
    const cnicRaw = row[col.cnic];
    const nameRaw = col.name != null ? row[col.name] : null;
    if (!cnicRaw || !nameRaw) continue;
    const cnic = normalizeCnic(String(cnicRaw));
    const fullName = String(nameRaw).trim();
    if (!fullName || fullName.length < 2) continue;

    out.push({
      fullName,
      cnic,
      designation: col.designation != null && row[col.designation] ? String(row[col.designation]).trim() : '',
      region: col.region != null && row[col.region] ? String(row[col.region]).trim() : '',
      venue: col.venue != null && row[col.venue] ? String(row[col.venue]).trim() : '',
    });
  }
  return out;
}

async function ensureBalances(userId: string) {
  const year = new Date().getFullYear();
  const defaults = [
    { leaveType: LeaveType.ANNUAL, total: 14 },
    { leaveType: LeaveType.SICK, total: 10 },
    { leaveType: LeaveType.CASUAL, total: 5 },
  ];
  for (const item of defaults) {
    await prisma.leaveBalance.upsert({
      where: { userId_year_leaveType: { userId, year, leaveType: item.leaveType } },
      create: { userId, year, leaveType: item.leaveType, total: item.total, used: 0 },
      update: {},
    });
  }
}

async function main() {
  const argPath = process.argv[2];
  const defaultPath = path.resolve(__dirname, '..', '..', 'Regional Ground Staff data.xlsx');
  const filePath = path.resolve(argPath ?? defaultPath);

  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    console.error('Pass path: npm run import:ground-staff -- "..\\Regional Ground Staff data.xlsx"');
    process.exit(1);
  }

  const rows = parseWorkbook(filePath);
  console.log(`Parsed ${rows.length} staff rows from ${path.basename(filePath)}`);

  const defaultPassword = process.env.IMPORT_DEFAULT_PASSWORD ?? 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(defaultPassword, 12);

  let regions = 0;
  let venues = 0;
  let created = 0;
  let updated = 0;
  let skipped = 0;

  const regionCache = new Map<string, string>();
  const venueCache = new Map<string, string>();

  for (const row of rows) {
    if (!row.region) {
      skipped++;
      continue;
    }

    const def = resolvePcbRegion(row.region);
    if (!def) {
      console.warn(`Unknown region in Excel: "${row.region}" — row skipped for ${row.fullName}`);
      skipped++;
      continue;
    }

    let regionId = regionCache.get(def.code);
    if (!regionId) {
      const region = await prisma.region.upsert({
        where: { code: def.code },
        create: { code: def.code, name: def.name },
        update: { name: def.name, isActive: true },
      });
      regionId = region.id;
      regionCache.set(def.code, regionId);
      regions++;
    }

    let venueId: string | null = null;
    if (row.venue) {
      const vKey = `${regionId}::${row.venue}`;
      venueId = venueCache.get(vKey) ?? null;
      if (!venueId) {
        const venue = await prisma.venue.upsert({
          where: { regionId_name: { regionId, name: row.venue } },
          create: { regionId, name: row.venue },
          update: { isActive: true },
        });
        venueId = venue.id;
        venueCache.set(vKey, venueId);
        venues++;
      }
    }

    const employeeId = row.cnic.replace(/\D/g, '');
    const email = syntheticEmail(row.cnic, row.fullName);

    const existing = await prisma.user.findFirst({
      where: { OR: [{ cnic: row.cnic }, { employeeId }] },
    });

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: row.fullName,
          designation: row.designation || null,
          regionId,
          venueId,
          cnic: row.cnic,
          department: def.name,
          isActive: true,
        },
      });
      updated++;
    } else {
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName: row.fullName,
          employeeId,
          cnic: row.cnic,
          designation: row.designation || null,
          department: def.name,
          regionId,
          venueId,
          role: 'EMPLOYEE',
        },
      });
      await ensureBalances(user.id);
      created++;
    }
  }

  console.log('Import complete.');
  console.log({ regionsUpserted: regionCache.size, venuesUpserted: venueCache.size, created, updated, skipped });
  console.log(
    `Employees use CNIC for mobile login. Temp password (unless already set): ${defaultPassword} — reset in portal for production.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());