import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Kayıt Ol · Kroma" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Kroma&apos;ya katıl</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Portfolyonu paylaş, komisyonlarını yönet.</p>
      <RegisterForm />
    </>
  );
}
