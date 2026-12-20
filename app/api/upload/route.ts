import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { UploadValidationError, uploadImageToSupabase } from "@/lib/supabase-storage";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Görsel yüklemek için giriş yapmalısın." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Geçersiz form verisi." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Yüklenecek bir görsel seçilmedi." }, { status: 400 });
  }

  const rawFolder = formData.get("folder");
  const folder = typeof rawFolder === "string" && rawFolder.trim() ? rawFolder.trim() : "uploads";

  try {
    const url = await uploadImageToSupabase(file, folder);
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Görsel yüklenirken beklenmeyen bir hata oluştu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
