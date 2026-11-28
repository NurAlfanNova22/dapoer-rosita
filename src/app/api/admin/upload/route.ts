import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getSupabaseAdmin, MENU_IMAGES_BUCKET } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format gambar harus JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 10 MB." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Pastikan bucket public menu-images sudah ada
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some((b) => b.id === MENU_IMAGES_BUCKET);
    if (!bucketExists) {
      await supabase.storage.createBucket(MENU_IMAGES_BUCKET, {
        public: true,
        fileSizeLimit: MAX_SIZE_BYTES,
        allowedMimeTypes: Object.keys(ALLOWED_TYPES),
      });
    }

    const filename = `menu-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase upload error:", uploadError);
      return NextResponse.json(
        { error: `Gagal mengunggah ke Supabase Storage: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .getPublicUrl(filename);

    return NextResponse.json({ imageUrl: urlData.publicUrl }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/upload failed:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah foto." },
      { status: 500 }
    );
  }
}
