import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET() {
  try {
    const session = await requireSession();
    const isAdmin = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(session.role);

    const [events, shifts, geofences, regularizations] = await Promise.all([
      prisma.attendanceEvent.findMany({
        where: isAdmin ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { serverTime: "desc" },
        take: 30,
      }),
      prisma.shift.findMany(),
      prisma.geofence.findMany({ include: { location: true } }),
      prisma.regularizationRequest.findMany({
        where: isAdmin ? {} : { employeeId: session.employeeId },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ events, shifts, geofences, regularizations });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const body = await req.json();

    if (body.kind === "REGULARIZATION") {
      const reg = await prisma.regularizationRequest.create({
        data: {
          employeeId: session.employeeId,
          workDate: new Date(body.workDate),
          proposedIn: body.proposedIn,
          proposedOut: body.proposedOut,
          reason: body.reason,
        },
      });
      await recordAudit(session.email, "REGULARIZATION_SUBMITTED", "RegularizationRequest", reg.id);
      return NextResponse.json({ regularization: reg }, { status: 201 });
    }

    // Check-in / Check-out
    const { eventType, latitude, longitude, accuracyM, selfieDataUrl } = body;
    let geofenceResult = "NOT_APPLICABLE";

    if (typeof latitude === "number" && typeof longitude === "number") {
      const fences = await prisma.geofence.findMany({ where: { active: true } });
      const insideAny = fences.some((f: { centerLat: number; centerLon: number; radiusM: number }) => haversineMeters(latitude, longitude, f.centerLat, f.centerLon) <= f.radiusM);
      geofenceResult = fences.length > 0 ? (insideAny ? "INSIDE" : "OUTSIDE") : "NOT_APPLICABLE";
    }

    const event = await prisma.attendanceEvent.create({
      data: {
        employeeId: session.employeeId,
        eventType: eventType || "CHECK_IN",
        clientTime: new Date(),
        latitude: typeof latitude === "number" ? latitude : null,
        longitude: typeof longitude === "number" ? longitude : null,
        accuracyM: typeof accuracyM === "number" ? accuracyM : null,
        geofenceResult,
        selfieDataUrl: selfieDataUrl || null,
        idempotencyKey: crypto.randomUUID(),
      },
    });

    await recordAudit(session.email, `ATTENDANCE_${event.eventType}`, "AttendanceEvent", event.id, { geofenceResult });
    return NextResponse.json({ event }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession(["MANAGER", "HR_ADMIN", "SYS_ADMIN"]);
    const { id, decision } = await req.json();
    const updated = await prisma.regularizationRequest.update({ where: { id }, data: { status: decision } });
    await recordAudit(session.email, `REGULARIZATION_${decision}`, "RegularizationRequest", id);
    return NextResponse.json({ regularization: updated });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
