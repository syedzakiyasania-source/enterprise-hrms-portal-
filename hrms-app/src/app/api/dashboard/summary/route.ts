import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const isAdmin = ["HR_ADMIN", "IT_ADMIN", "FINANCE_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [leaveAgg, punchCount, openTicketCount] = await Promise.all([
      session.employeeId
        ? prisma.leaveBalance.aggregate({
            where: { employeeId: session.employeeId },
            _sum: { available: true },
          })
        : Promise.resolve({ _sum: { available: 0 } }),
      prisma.attendanceEvent.count({
        where: isAdmin ? {} : { employeeId: session.employeeId },
      }),
      prisma.ticket.count({
        where: {
          ...(isAdmin ? {} : { requesterId: session.employeeId }),
          status: { not: "CLOSED" },
        },
      }),
    ]);

    return NextResponse.json({
      availableLeave: leaveAgg._sum.available || 0,
      recentPunches: punchCount,
      openTickets: openTicketCount,
    });
  } catch {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
}
