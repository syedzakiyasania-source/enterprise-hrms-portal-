import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const isAgent = ["HR_ADMIN", "IT_ADMIN", "FINANCE_ADMIN", "SYS_ADMIN"].includes(session.role);

    const tickets = await prisma.ticket.findMany({
      where: isAgent ? {} : { requesterId: session.employeeId },
      include: {
        requester: { select: { firstName: true, lastName: true, email: true } },
        assignee: { select: { firstName: true, lastName: true } },
        comments: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ tickets });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const { service, category, subject, description, priority } = await req.json();

    const ticketNumber = `TKT-${Date.now().toString().slice(-6)}`;
    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber,
        requesterId: session.employeeId,
        service: service || "HR",
        category: category || "General",
        subject,
        description,
        priority: priority || "MEDIUM",
        status: "NEW",
        slaDueAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });

    await recordAudit(session.email, "TICKET_CREATED", "Ticket", ticket.id, { service, ticketNumber });
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    const { id, status, comment, visibility } = await req.json();

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (status && status !== existing.status) {
      await prisma.$transaction([
        prisma.ticket.update({ where: { id }, data: { status } }),
        prisma.ticketStatusHistory.create({
          data: { ticketId: id, fromStatus: existing.status, toStatus: status, changedBy: session.email },
        }),
      ]);
      await recordAudit(session.email, "TICKET_STATUS_CHANGED", "Ticket", id, { from: existing.status, to: status });
    }

    if (comment) {
      await prisma.ticketComment.create({
        data: {
          ticketId: id,
          authorName: session.name || session.email,
          visibility: visibility || "PUBLIC",
          body: comment,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
