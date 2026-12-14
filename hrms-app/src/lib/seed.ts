import { prisma } from "./prisma";
import { hashPassword } from "./auth";

let seeded = false;

export async function ensureSeeded() {
  if (seeded) return;
  const existing = await prisma.legalEntity.count();
  if (existing > 0) {
    seeded = true;
    return;
  }

  const entity = await prisma.legalEntity.create({
    data: { code: "ACME-US", name: "Acme Enterprise Corp", countryCode: "US", timezone: "America/New_York" },
  });

  const deptEng = await prisma.department.create({ data: { legalEntityId: entity.id, code: "ENG", name: "Engineering" } });
  const deptHr = await prisma.department.create({ data: { legalEntityId: entity.id, code: "HR", name: "Human Resources" } });
  const deptFin = await prisma.department.create({ data: { legalEntityId: entity.id, code: "FIN", name: "Finance & Tax" } });
  const deptIt = await prisma.department.create({ data: { legalEntityId: entity.id, code: "IT", name: "IT & Security" } });

  const locHq = await prisma.location.create({
    data: {
      legalEntityId: entity.id,
      code: "HQ-NYC",
      name: "New York HQ",
      address: "350 Fifth Ave, New York, NY",
      latitude: 40.7484,
      longitude: -73.9857,
      timezone: "America/New_York",
    },
  });

  await prisma.geofence.create({
    data: { locationId: locHq.id, name: "NYC HQ Campus", centerLat: 40.7484, centerLon: -73.9857, radiusM: 500 },
  });

  const shiftDay = await prisma.shift.create({
    data: { legalEntityId: entity.id, code: "DAY-9-6", name: "Standard Day Shift", startTime: "09:00", endTime: "18:00", graceMinutes: 15 },
  });

  const pwdHash = await hashPassword("Password123!");

  const uAdmin = await prisma.user.create({ data: { email: "admin@hrms.com", passwordHash: pwdHash, role: "SYS_ADMIN", status: "ACTIVE" } });
  const uHr = await prisma.user.create({ data: { email: "hr@hrms.com", passwordHash: pwdHash, role: "HR_ADMIN", status: "ACTIVE" } });
  const uMgr = await prisma.user.create({ data: { email: "manager@hrms.com", passwordHash: pwdHash, role: "MANAGER", status: "ACTIVE" } });
  const uFin = await prisma.user.create({ data: { email: "finance@hrms.com", passwordHash: pwdHash, role: "FINANCE_ADMIN", status: "ACTIVE" } });
  const uEmp = await prisma.user.create({ data: { email: "employee@hrms.com", passwordHash: pwdHash, role: "EMPLOYEE", status: "ACTIVE" } });

  const eAdmin = await prisma.employee.create({
    data: {
      employeeNumber: "EMP-0001", userId: uAdmin.id, firstName: "Elena", lastName: "Vance",
      email: "admin@hrms.com", designation: "VP of People & Systems", legalEntityId: entity.id,
      departmentId: deptIt.id, locationId: locHq.id, hireDate: new Date("2022-01-15"),
    },
  });

  const eHr = await prisma.employee.create({
    data: {
      employeeNumber: "EMP-0002", userId: uHr.id, firstName: "Marcus", lastName: "Chen",
      email: "hr@hrms.com", designation: "HR Operations Lead", legalEntityId: entity.id,
      departmentId: deptHr.id, locationId: locHq.id, managerId: eAdmin.id, hireDate: new Date("2022-06-01"),
    },
  });

  const eMgr = await prisma.employee.create({
    data: {
      employeeNumber: "EMP-0003", userId: uMgr.id, firstName: "Sarah", lastName: "Jenkins",
      email: "manager@hrms.com", designation: "Engineering Manager", legalEntityId: entity.id,
      departmentId: deptEng.id, locationId: locHq.id, managerId: eAdmin.id, hireDate: new Date("2023-03-10"),
    },
  });

  const eFin = await prisma.employee.create({
    data: {
      employeeNumber: "EMP-0004", userId: uFin.id, firstName: "David", lastName: "Patel",
      email: "finance@hrms.com", designation: "Finance & Tax Controller", legalEntityId: entity.id,
      departmentId: deptFin.id, locationId: locHq.id, managerId: eAdmin.id, hireDate: new Date("2023-05-20"),
    },
  });

  const eEmp = await prisma.employee.create({
    data: {
      employeeNumber: "EMP-0005", userId: uEmp.id, firstName: "Alex", lastName: "Rivera",
      email: "employee@hrms.com", designation: "Senior Software Engineer", legalEntityId: entity.id,
      departmentId: deptEng.id, locationId: locHq.id, managerId: eMgr.id, hireDate: new Date("2024-02-01"),
      phone: "+1-555-0192", emergencyContact: "Maria Rivera (+1-555-0199)",
    },
  });

  // Onboarding record for Alex
  await prisma.onboardingRecord.create({
    data: {
      employeeId: eEmp.id,
      status: "ACTIVE",
      tasksJson: JSON.stringify([
        { id: "t1", title: "Complete personal profile", done: true },
        { id: "t2", title: "Upload government ID & tax form", done: true },
        { id: "t3", title: "Acknowledge IT security policy", done: true },
      ]),
      invitedAt: new Date("2024-01-20"),
      completedAt: new Date("2024-02-01"),
    },
  });

  // Leave Types & Balances
  const ltAnnual = await prisma.leaveType.create({ data: { code: "AL", name: "Annual Leave", annualMax: 20, paid: true } });
  const ltSick = await prisma.leaveType.create({ data: { code: "SL", name: "Sick Leave", annualMax: 10, paid: true } });
  const ltCasual = await prisma.leaveType.create({ data: { code: "CL", name: "Casual Leave", annualMax: 6, paid: true } });

  for (const emp of [eAdmin, eHr, eMgr, eFin, eEmp]) {
    await prisma.leaveBalance.createMany({
      data: [
        { employeeId: emp.id, leaveTypeId: ltAnnual.id, available: 16, pending: 0, used: 4 },
        { employeeId: emp.id, leaveTypeId: ltSick.id, available: 9, pending: 0, used: 1 },
        { employeeId: emp.id, leaveTypeId: ltCasual.id, available: 5, pending: 0, used: 1 },
      ],
    });
    await prisma.shiftAssignment.create({
      data: { employeeId: emp.id, shiftId: shiftDay.id, effectiveFrom: new Date("2026-01-01") },
    });
  }

  await prisma.holiday.createMany({
    data: [
      { legalEntityId: entity.id, date: new Date("2026-01-01"), name: "New Year's Day", holidayType: "PUBLIC" },
      { legalEntityId: entity.id, date: new Date("2026-07-04"), name: "Independence Day", holidayType: "PUBLIC" },
      { legalEntityId: entity.id, date: new Date("2026-12-25"), name: "Christmas Day", holidayType: "PUBLIC" },
    ],
  });

  // Sample Leave Request
  await prisma.leaveRequest.create({
    data: {
      employeeId: eEmp.id,
      leaveTypeId: ltAnnual.id,
      startDate: new Date("2026-12-21"),
      endDate: new Date("2026-12-23"),
      days: 3,
      partialDay: "FULL",
      reason: "Year-end family travel",
      status: "PENDING",
    },
  });

  // Sample Salary Document & Tax
  await prisma.salaryDocument.create({
    data: {
      employeeId: eEmp.id,
      docType: "CTC_LETTER",
      title: "Annual Compensation & CTC Statement FY 2026-27",
      effectiveDate: new Date("2026-04-01"),
      annualCtc: 145000,
      breakdownJson: JSON.stringify({ baseSalary: 115000, bonusTarget: 15000, benefitsValue: 15000 }),
    },
  });

  await prisma.taxComputationRun.create({
    data: {
      employeeId: eEmp.id,
      taxYear: "2026-27",
      grossIncome: 145000,
      totalDeductions: 14600,
      taxableIncome: 130400,
      taxPayable: 24800,
      configVersion: "v2026.1",
    },
  });

  // Sample Performance Cycle & OKR
  const cycle = await prisma.reviewCycle.create({
    data: {
      name: "FY 2026 Annual Appraisal",
      cycleType: "ANNUAL",
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      status: "ACTIVE",
    },
  });

  await prisma.objective.create({
    data: {
      cycleId: cycle.id,
      employeeId: eEmp.id,
      title: "Deliver Enterprise HRMS Portal v1.0",
      description: "Build and ship all 10 core HRMS modules with 99.9% uptime.",
      weight: 50,
      progress: 80,
      keyResults: {
        create: [
          { title: "Complete backend APIs & RBAC", targetValue: 100, actualValue: 95, unit: "%" },
          { title: "Achieve p95 latency < 2s", targetValue: 100, actualValue: 100, unit: "%" },
        ],
      },
    },
  });

  // Sample LMS Courses
  const c1 = await prisma.course.create({
    data: {
      code: "SEC-101",
      title: "Information Security & Data Privacy",
      description: "Annual mandatory compliance training on GDPR, SOC2, and phishing defense.",
      category: "COMPLIANCE",
      durationMinutes: 45,
      mandatory: true,
      passMark: 80,
    },
  });
  const c2 = await prisma.course.create({
    data: {
      code: "ENG-201",
      title: "Modern Full-Stack Architecture",
      description: "Modular monoliths, PostgreSQL optimization, and secure API design.",
      category: "TECHNICAL",
      durationMinutes: 90,
      mandatory: false,
      passMark: 75,
    },
  });

  await prisma.enrollment.create({
    data: { employeeId: eEmp.id, courseId: c1.id, progress: 100, score: 92, status: "COMPLETED", completedAt: new Date("2026-06-15") },
  });
  await prisma.certificate.create({
    data: { employeeId: eEmp.id, courseId: c1.id, certificateNumber: "CERT-2026-0001" },
  });
  await prisma.enrollment.create({
    data: { employeeId: eEmp.id, courseId: c2.id, progress: 40, status: "IN_PROGRESS" },
  });

  // Engagement: Badges, Rewards, Survey
  const b1 = await prisma.badge.create({ data: { code: "STAR", name: "Star Performer", points: 100, icon: "star" } });
  await prisma.badge.create({ data: { code: "TEAM", name: "Team Player", points: 50, icon: "heart" } });
  await prisma.recognition.create({
    data: {
      fromEmployeeId: eMgr.id,
      toEmployeeId: eEmp.id,
      badgeId: b1.id,
      message: "Outstanding ownership on the Q4 platform launch!",
    },
  });
  await prisma.reward.createMany({
    data: [
      { code: "GIFT-50", name: "$50 Amazon Gift Card", pointsCost: 100 },
      { code: "SWAG-HOODIE", name: "Enterprise Tech Hoodie", pointsCost: 75 },
    ],
  });
  await prisma.survey.create({
    data: {
      title: "Q4 2026 Employee Engagement & eNPS Pulse",
      surveyType: "ENPS",
      anonymous: true,
      minCohort: 3,
      questionsJson: JSON.stringify([
        { id: "q1", text: "How likely are you to recommend Acme Corp as a great place to work? (0-10)" },
        { id: "q2", text: "What can we improve in our workplace?" },
      ]),
    },
  });

  // Sample Ticket
  await prisma.ticket.create({
    data: {
      ticketNumber: "TKT-2026-001",
      requesterId: eEmp.id,
      assigneeId: eAdmin.id,
      service: "IT",
      category: "Access & VPN",
      subject: "Request staging database read-only access",
      description: "Need read-only credentials for the Q4 analytics verification.",
      priority: "MEDIUM",
      status: "IN_PROGRESS",
      slaDueAt: new Date(Date.now() + 48 * 3600 * 1000),
      comments: {
        create: [{ authorName: "Elena Vance", visibility: "PUBLIC", body: "Provisioning your VPN group now." }],
      },
    },
  });
}
