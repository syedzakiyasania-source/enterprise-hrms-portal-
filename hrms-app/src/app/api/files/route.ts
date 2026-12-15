import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { requireSession, recordAudit } from "@/lib/auth";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) {
      return NextResponse.json({ error: "Employee profile required to upload files." }, { status: 400 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const moduleName = String(formData.get("module") || "EXPENSE").toUpperCase();

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Unsupported file type. Allowed: PDF, JPG, PNG, WEBP." }, { status: 400 });
    }
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: "File exceeds maximum 5 MB size limit." }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueKey = `${moduleName.toLowerCase()}/${session.employeeId}/${crypto.randomUUID()}-${safeName}`;
    let storageProvider = "LOCAL";
    let storageKey = uniqueKey;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(uniqueKey, file, { access: "public" });
      storageProvider = "VERCEL_BLOB";
      storageKey = blob.url;
    } else {
      const uploadDir = path.join(process.cwd(), ".uploads", moduleName.toLowerCase(), session.employeeId);
      await mkdir(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, `${crypto.randomUUID()}-${safeName}`);
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(filePath, buffer);
      storageKey = filePath;
    }

    const record = await prisma.storedFile.create({
      data: {
        ownerEmployeeId: session.employeeId,
        module: moduleName,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        storageProvider,
        storageKey,
        uploadedBy: session.email,
      },
    });

    await recordAudit(session.email, "FILE_UPLOADED", "StoredFile", record.id, {
      module: moduleName,
      sizeBytes: file.size,
      storageProvider,
    });

    return NextResponse.json(
      {
        fileId: record.id,
        originalName: record.originalName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
        downloadUrl: `/api/files/${record.id}`,
      },
      { status: 201 }
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHENTICATED" ? 401 : 500 });
  }
}
