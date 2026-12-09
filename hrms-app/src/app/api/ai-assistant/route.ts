import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const { message } = await req.json();
    const q = String(message || "").toLowerCase();

    let reply =
      "I am your Enterprise HRMS AI Assistant. You can ask me about your leave balance, upcoming holidays, attendance, tax/salary documents, or how to raise an HR/IT/Finance ticket.";

    if (q.includes("leave") || q.includes("balance") || q.includes("vacation")) {
      const balances = session.employeeId
        ? await prisma.leaveBalance.findMany({ where: { employeeId: session.employeeId }, include: { leaveType: true } })
        : [];
      const summary = balances.map((b) => `${b.leaveType.name}: ${b.available} days available`).join(", ");
      reply = summary ? `Your current leave balances are: ${summary}.` : "No leave balances found for your profile.";
    } else if (q.includes("holiday")) {
      const holidays = await prisma.holiday.findMany({ orderBy: { date: "asc" }, take: 5 });
      const list = holidays.map((h) => `${h.name} (${h.date.toISOString().slice(0, 10)})`).join(", ");
      reply = list ? `Upcoming company holidays: ${list}.` : "No upcoming holidays configured.";
    } else if (q.includes("tax") || q.includes("salary") || q.includes("ctc") || q.includes("form 16")) {
      reply =
        "You can view your Tax Computation Sheets, Annual Tax Statements, and CTC/Salary-related documents in the 'Tax & Salary Docs' tab. You can also submit new tax declarations there.";
    } else if (q.includes("ticket") || q.includes("it") || q.includes("vpn") || q.includes("helpdesk")) {
      const count = session.employeeId
        ? await prisma.ticket.count({ where: { requesterId: session.employeeId, status: { not: "CLOSED" } } })
        : 0;
      reply = `You currently have ${count} open ticket(s). Go to 'Service Desk (Tickets)' to raise a new HR, IT, or Finance request.`;
    } else if (q.includes("attendance") || q.includes("check") || q.includes("geofence")) {
      reply =
        "Go to 'Attendance & Shifts' to capture your GPS coordinates and record a geo-fenced Check-In or Check-Out.";
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
}
