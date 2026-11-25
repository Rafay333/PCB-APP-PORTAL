import { LeaveType, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function ensureBalances(userId: string) {
  const year = new Date().getFullYear();
  const defaults = [
    { leaveType: LeaveType.ANNUAL, total: 14 },
    { leaveType: LeaveType.SICK, total: 10 },
    { leaveType: LeaveType.CASUAL, total: 5 },
  ];
  for (const item of defaults) {
    await prisma.leaveBalance.upsert({
      where: {
        userId_year_leaveType: { userId, year, leaveType: item.leaveType },
      },
      create: { userId, year, leaveType: item.leaveType, total: item.total, used: 0 },
      update: {},
    });
  }
}

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@pcb.gov.pk' },
    update: {},
    create: {
      email: 'admin@pcb.gov.pk',
      passwordHash,
      fullName: 'PCB Admin',
      employeeId: 'PCB-ADMIN-001',
      department: 'Administration',
      designation: 'System Administrator',
      phone: '+920000000001',
      role: Role.ADMIN,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@pcb.gov.pk' },
    update: {},
    create: {
      email: 'manager@pcb.gov.pk',
      passwordHash,
      fullName: 'Ali Manager',
      employeeId: 'PCB-MGR-001',
      department: 'Operations',
      designation: 'Operations Manager',
      phone: '+920000000002',
      role: Role.MANAGER,
    },
  });

  const employees = [
    {
      email: 'ahmed@pcb.gov.pk',
      fullName: 'Ahmed Khan',
      employeeId: 'PCB-EMP-001',
      department: 'Operations',
      designation: 'Cricket Analyst',
      phone: '+920000000003',
    },
    {
      email: 'sara@pcb.gov.pk',
      fullName: 'Sara Malik',
      employeeId: 'PCB-EMP-002',
      department: 'Operations',
      designation: 'HR Coordinator',
      phone: '+920000000004',
    },
    {
      email: 'bilal@pcb.gov.pk',
      fullName: 'Bilal Hussain',
      employeeId: 'PCB-EMP-003',
      department: 'Finance',
      designation: 'Accounts Officer',
      phone: '+920000000005',
    },
  ];

  const created = [admin, manager];
  for (const emp of employees) {
    const user = await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        ...emp,
        passwordHash,
        role: Role.EMPLOYEE,
      },
    });
    created.push(user);
  }

  for (const user of created) {
    await ensureBalances(user.id);
  }

  console.log('Seed complete. Default password for all users: Password123!');
  console.log('Admin: admin@pcb.gov.pk');
  console.log('Manager: manager@pcb.gov.pk');
  console.log('Employees: ahmed@pcb.gov.pk, sara@pcb.gov.pk, bilal@pcb.gov.pk');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
