import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { handleApiError } from "@/lib/validation";

const HR_ALLOWED_ENTITIES = [
  "Employee",
  "LeaveRequest",
  "AttendanceEvent",
  "RegularizationRequest",
  "OffboardingRecord",
  "EmploymentHistory",
];

export async function GET(req: Request) {
  try {
    const session = await requireSession(["SYS_ADMIN", "HR_ADMIN"]);
    const { searchParams } = new URL(req.url);
    const actor = searchParams.get("actor")?.trim();
    const action = searchParams.get("action")?.trim();
    const entityType = searchParams.get("entityType")?.trim();
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = 50;

    const where: any = {
      ...(actor ? { actorEmail: { contains: actor, mode: "insensitive" } } : {}),
      ...(action ? { action: { contains: action, mode: "insensitive" } } : {}),
      ...(session.role === "HR_ADMIN"
        ? { entityType: entityType && HR_ALLOWED_ENTITIES.includes(entityType) ? entityType : { in: HR_ALLOWED_ENTITIES } }
        : entityType
        ? { entityType }
        : {}),
      ...(startDate || endDate
        ? {
            occurredAt: {
              ...(startDate ? { gte: new Date(startDate) } : {}),
              ...(endDate ? { lte: new Date(endDate + "T23:59:59Z") } : {}),
            },
          }
        : {}),
    };

    const [events, total] = await Promise.all([
      prisma.auditEvent.findMany({
        where,
        orderBy: { occurredAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditEvent.count({ where }),
    ]);

    return NextResponse.json({ events, total, page, pageSize });
  } catch (e: unknown) {
    return handleApiError(e);
  }
}
