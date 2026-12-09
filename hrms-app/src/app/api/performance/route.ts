import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const isAdmin = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [cycles, objectives, feedbacks, reviews] = await Promise.all([
      prisma.reviewCycle.findMany({ orderBy: { startDate: "desc" } }),
      prisma.objective.findMany({
        where: isAdmin ? {} : { employeeId: session.employeeId },
        include: { keyResults: true, employee: { select: { firstName: true, lastName: true } } },
      }),
      prisma.feedback.findMany({
        include: {
          fromEmployee: { select: { firstName: true, lastName: true } },
          toEmployee: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.performanceReview.findMany({
        where: isAdmin ? {} : { OR: [{ subjectId: session.employeeId }, { reviewerId: session.employeeId }] },
        include: {
          subject: { select: { firstName: true, lastName: true } },
          reviewer: { select: { firstName: true, lastName: true } },
        },
      }),
    ]);

    return NextResponse.json({ cycles, objectives, feedbacks, reviews });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const body = await req.json();

    if (body.kind === "FEEDBACK") {
      const fb = await prisma.feedback.create({
        data: {
          fromEmployeeId: session.employeeId,
          toEmployeeId: body.toEmployeeId,
          visibility: body.visibility || "PUBLIC",
          content: body.content,
        },
      });
      return NextResponse.json({ feedback: fb }, { status: 201 });
    }

    if (body.kind === "REVIEW") {
      const cycle = await prisma.reviewCycle.findFirst({ where: { status: "ACTIVE" } });
      if (!cycle) return NextResponse.json({ error: "No active cycle" }, { status: 400 });
      const rev = await prisma.performanceReview.create({
        data: {
          cycleId: cycle.id,
          subjectId: body.subjectId || session.employeeId,
          reviewerId: session.employeeId,
          reviewType: body.reviewType || "SELF",
          rating: Number(body.rating),
          comments: body.comments,
          status: "SUBMITTED",
          submittedAt: new Date(),
        },
      });
      return NextResponse.json({ review: rev }, { status: 201 });
    }

    const cycle = await prisma.reviewCycle.findFirst({ where: { status: "ACTIVE" } });
    if (!cycle) return NextResponse.json({ error: "No active cycle" }, { status: 400 });

    const obj = await prisma.objective.create({
      data: {
        cycleId: cycle.id,
        employeeId: session.employeeId,
        title: body.title,
        description: body.description,
        weight: Number(body.weight || 25),
        keyResults: {
          create: [{ title: body.krTitle || "Achieve target milestone", targetValue: 100, actualValue: 0, unit: "%" }],
        },
      },
      include: { keyResults: true },
    });
    return NextResponse.json({ objective: obj }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireSession();
    const { objectiveId, progress } = await req.json();
    const updated = await prisma.objective.update({
      where: { id: objectiveId },
      data: { progress: Number(progress) },
    });
    return NextResponse.json({ objective: updated });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
