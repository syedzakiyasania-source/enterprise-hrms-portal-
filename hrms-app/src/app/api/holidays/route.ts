import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";
import { handleApiError } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const year = Number(searchParams.get("year") || new Date().getFullYear());
    const stateFilter = searchParams.get("state");
    const isAdminOrMgr = ["HR_ADMIN", "SYS_ADMIN", "MANAGER"].includes(session.role);

    const emp = session.employeeId
      ? await prisma.employee.findUnique({
          where: { id: session.employeeId },
          include: { location: true },
        })
      : null;

    const assignedState = emp?.location?.state || null;

    const holidays = await prisma.holiday.findMany({
      where: {
        year,
        ...(isAdminOrMgr
          ? stateFilter
            ? { state: stateFilter }
            : {}
          : {
              active: true,
              OR: [
                { state: "ALL" },
                { state: null },
                ...(assignedState ? [{ state: assignedState }] : []),
                ...(emp?.locationId ? [{ locationId: emp.locationId }] : []),
              ],
            }),
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json({ holidays, assignedState, assignedLocation: emp?.location?.name || null });
  } catch (e: unknown) {
    return handleApiError(e);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession(["HR_ADMIN", "SYS_ADMIN"]);
    const { name, date, state, holidayType, locationId } = await req.json();

    if (!name || !date) {
      return NextResponse.json({ error: "Holiday name and date are required." }, { status: 400 });
    }

    const parsedDate = new Date(date);
    const year = parsedDate.getFullYear();
    const targetState = state || "ALL";

    const duplicate = await prisma.holiday.findFirst({
      where: { date: parsedDate, state: targetState, name: name.trim() },
    });
    if (duplicate) {
      return NextResponse.json({ error: "Duplicate holiday entry for this state and date." }, { status: 409 });
    }

    const entity = await prisma.legalEntity.findFirst();
    const holiday = await prisma.holiday.create({
      data: {
        legalEntityId: entity!.id,
        locationId: locationId || null,
        state: targetState,
        year,
        date: parsedDate,
        name: name.trim(),
        holidayType: holidayType || "NATIONAL",
        active: true,
      },
    });

    await recordAudit(session.email, "HOLIDAY_CREATED", "Holiday", holiday.id, { state: targetState, year });
    return NextResponse.json({ holiday }, { status: 201 });
  } catch (e: unknown) {
    return handleApiError(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession(["HR_ADMIN", "SYS_ADMIN"]);
    const { id, active, name } = await req.json();

    const updated = await prisma.holiday.update({
      where: { id },
      data: {
        ...(active !== undefined ? { active: Boolean(active) } : {}),
        ...(name ? { name: name.trim() } : {}),
      },
    });

    await recordAudit(session.email, "HOLIDAY_UPDATED", "Holiday", id, { active: updated.active });
    return NextResponse.json({ holiday: updated });
  } catch (e: unknown) {
    return handleApiError(e);
  }
}
