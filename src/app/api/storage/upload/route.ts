import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/markdown",
]);

interface DemoFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

const demoFiles: DemoFile[] = [];

export async function GET() {
  if (!siteConfig.features.storageUploads) {
    return NextResponse.json({ error: "Storage uploads disabled." }, { status: 404 });
  }
  const user = await getAuthenticatedUser();
  if (!user) {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ mode: "demo", files: demoFiles });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ mode: "demo", files: demoFiles });
  }

  const { data } = await admin
    .from("user_files")
    .select("id, file_name, mime_type, size_bytes, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({
    mode: "live",
    files: (data ?? []).map((f) => ({
      id: f.id,
      fileName: f.file_name,
      mimeType: f.mime_type,
      sizeBytes: f.size_bytes,
      createdAt: f.created_at,
    })),
  });
}

export async function POST(request: Request) {
  if (!siteConfig.features.storageUploads) {
    return NextResponse.json({ error: "Storage uploads disabled." }, { status: 404 });
  }

  const user = await getAuthenticatedUser();
  if (!user && isSupabaseConfigured()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file field." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File exceeds 5 MB limit." }, { status: 400 });
  }

  // Strictly reject empty or disallowed MIME types
  if (!file.type || !ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Unsupported file type. Allowed: PNG, JPG, WebP, PDF, TXT, MD." },
      { status: 400 },
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const admin = createAdminSupabaseClient();

  if (admin && user) {
    const [{ data: profile }, { count: existingCount }] = await Promise.all([
      admin.from("profiles").select("plan").eq("id", user.id).maybeSingle(),
      admin.from("user_files").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    ]);
    const maxFiles = profile?.plan === "free" ? 5 : 100;
    if ((existingCount ?? 0) >= maxFiles) {
      return NextResponse.json(
        {
          error: `File limit reached (${maxFiles} files on your current plan). Upgrade to Pro for up to 100 files.`,
        },
        { status: 403 },
      );
    }
    const storagePath = `${user.id}/${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await admin.storage.from("uploads").upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const { data: row } = await admin
      .from("user_files")
      .insert({
        user_id: user.id,
        bucket: "uploads",
        storage_path: storagePath,
        file_name: safeName,
        mime_type: file.type || "application/octet-stream",
        size_bytes: file.size,
      })
      .select("id, file_name, mime_type, size_bytes, created_at")
      .single();

    return NextResponse.json(
      {
        mode: "live",
        file: row
          ? {
              id: row.id,
              fileName: row.file_name,
              mimeType: row.mime_type,
              sizeBytes: row.size_bytes,
              createdAt: row.created_at,
            }
          : null,
      },
      { status: 201 },
    );
  }

  const demoRecord: DemoFile = {
    id: `file-${Date.now()}`,
    fileName: safeName,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    createdAt: new Date().toISOString(),
  };
  demoFiles.unshift(demoRecord);

  return NextResponse.json({ mode: "demo", file: demoRecord }, { status: 201 });
}
