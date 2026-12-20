import type { Metadata } from "next";
import { DemoAccountsWidget, LoginForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Giriş Yap · Kroma" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Tekrar hoş geldin</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Hesabına giriş yap ve çizmeye devam et.</p>
      <LoginForm />
      <DemoAccountsWidget />
    </>
  );
}
