import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const record = await prisma.storedFile.findUnique({ where: { id } });
    if (!record) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const isOwner = record.ownerEmployeeId === session.employeeId;
    const isHrOrSys = ["HR_ADMIN", "SYS_ADMIN"].includes(session.role);
    const isFinanceAllowed = session.role === "FINANCE_ADMIN" && ["EXPENSE", "TRAVEL", "TAX"].includes(record.module);
    const isManagerAllowed = session.role === "MANAGER" && ["EXPENSE", "TRAVEL"].includes(record.module);

    if (!isOwner && !isHrOrSys && !isFinanceAllowed && !isManagerAllowed) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 403 });
    }

    if (record.storageProvider === "VERCEL_BLOB") {
      const upstream = await fetch(record.storageKey);
      if (!upstream.ok) return NextResponse.json({ error: "Upstream file unavailable." }, { status: 502 });
      const data = await upstream.arrayBuffer();
      return new NextResponse(data, {
        headers: {
          "Content-Type": record.mimeType,
          "Content-Disposition": `attachment; filename="${record.originalName}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    const buffer = await readFile(record.storageKey);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": record.mimeType,
        "Content-Disposition": `attachment; filename="${record.originalName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHENTICATED" ? 401 : 500 });
  }
}
