import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireSession();
    const [courses, enrollments, certificates] = await Promise.all([
      prisma.course.findMany({ orderBy: { code: "asc" } }),
      prisma.enrollment.findMany({
        where: session.employeeId ? { employeeId: session.employeeId } : {},
        include: { course: true },
      }),
      prisma.certificate.findMany({
        where: session.employeeId ? { employeeId: session.employeeId } : {},
        include: { course: true },
      }),
    ]);
    return NextResponse.json({ courses, enrollments, certificates });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json();

    if (body.kind === "COURSE") {
      await requireSession(["LMS_ADMIN", "HR_ADMIN", "SYS_ADMIN"]);
      const course = await prisma.course.create({
        data: {
          code: body.code,
          title: body.title,
          description: body.description,
          category: body.category || "TECHNICAL",
          durationMinutes: Number(body.durationMinutes || 60),
          mandatory: Boolean(body.mandatory),
        },
      });
      return NextResponse.json({ course }, { status: 201 });
    }

    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const enrollment = await prisma.enrollment.create({
      data: { employeeId: session.employeeId, courseId: body.courseId, status: "IN_PROGRESS", progress: 10 },
    });
    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    const { enrollmentId, progress } = await req.json();
    const prog = Math.min(100, Math.max(0, Number(progress)));
    const completed = prog === 100;

    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        progress: prog,
        status: completed ? "COMPLETED" : "IN_PROGRESS",
        completedAt: completed ? new Date() : null,
        score: completed ? 90 : null,
      },
      include: { course: true },
    });

    if (completed && session.employeeId) {
      const existingCert = await prisma.certificate.findFirst({
        where: { employeeId: session.employeeId, courseId: updated.courseId },
      });
      if (!existingCert) {
        await prisma.certificate.create({
          data: {
            employeeId: session.employeeId,
            courseId: updated.courseId,
            certificateNumber: `CERT-${Date.now().toString().slice(-6)}`,
          },
        });
      }
    }

    return NextResponse.json({ enrollment: updated });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
