import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try {
    await requireSession();
    const [employees, departments, locations] = await Promise.all([
      prisma.employee.findMany({
        select: {
          id: true,
          employeeNumber: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          managerId: true,
          employmentStatus: true,
          department: { select: { id: true, name: true, code: true } },
          location: { select: { id: true, name: true, code: true } },
        },
        orderBy: { employeeNumber: "asc" },
      }),
      prisma.department.findMany({ include: { _count: { select: { employees: true } } } }),
      prisma.location.findMany(),
    ]);
    return NextResponse.json({ employees, departments, locations });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}
