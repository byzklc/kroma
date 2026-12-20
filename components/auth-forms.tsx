"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, LogIn, Sparkles } from "lucide-react";
import { login, register, type AuthFormState } from "@/app/actions/auth";

const initial: AuthFormState = {};

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  errors,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  errors?: string[];
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="text-sm font-medium text-foreground/90">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required
        aria-invalid={!!errors?.length}
        className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 aria-[invalid=true]:border-orange"
      />
      {errors?.map((e) => (
        <p key={e} className="text-xs text-orange">
          {e}
        </p>
      ))}
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-60"
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-orange/40 bg-orange/10 px-3.5 py-2.5 text-sm text-orange">
      {message}
    </p>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);
  return (
    <form action={action} className="space-y-4">
      <ErrorBox message={state.error} />
      <Field
        label="E-posta veya kullanıcı adı"
        name="identifier"
        autoComplete="username"
        defaultValue={state.values?.identifier}
        errors={state.fieldErrors?.identifier}
      />
      <Field
        label="Şifre"
        name="password"
        type="password"
        autoComplete="current-password"
        errors={state.fieldErrors?.password}
      />
      <Submit pending={pending}>Giriş Yap</Submit>
      <p className="text-center text-sm text-muted">
        Hesabın yok mu?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Kayıt ol
        </Link>
      </p>
    </form>
  );
}

const DEMO_ACCOUNTS = [
  {
    id: "elif",
    name: "Elif",
    role: "Çizer & Müşteri",
    email: "elif@kroma.app",
    password: "kroma123",
    buttonLabel: "Elif olarak giriş yap",
    badge: "E",
    badgeCls: "bg-primary/15 text-primary border-primary/30",
  },
  {
    id: "deniz",
    name: "Deniz",
    role: "Çizer & Müşteri",
    email: "deniz@kroma.app",
    password: "kroma123",
    buttonLabel: "Deniz olarak giriş yap",
    badge: "D",
    badgeCls: "bg-lilac/15 text-lilac border-lilac/30",
  },
] as const;

export function DemoAccountsWidget() {
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleDemoLogin(account: (typeof DEMO_ACCOUNTS)[number]) {
    setError(null);
    setActiveId(account.id);
    const fd = new FormData();
    fd.append("identifier", account.email);
    fd.append("password", account.password);
    fd.append("redirectTo", "/studio");

    startTransition(async () => {
      const res = await login({}, fd);
      if (res?.error) {
        setError(res.error);
        setActiveId(null);
      }
    });
  }

  return (
    <section
      aria-label="Hızlı Test / Demo Hesapları"
      className="mt-6 rounded-2xl border border-border bg-background/50 p-4"
    >
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">Hızlı Test / Demo Hesapları</h2>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-xl border border-orange/40 bg-orange/10 px-3 py-2 text-xs text-orange">
          {error}
        </p>
      )}

      <div className="space-y-2.5">
        {DEMO_ACCOUNTS.map((acc) => {
          const isLoading = pending && activeId === acc.id;
          return (
            <div
              key={acc.id}
              className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-surface/80 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${acc.badgeCls}`}
                >
                  {acc.badge}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {acc.name} <span className="font-normal text-muted">({acc.role})</span>
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    {acc.email} · {acc.password}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={pending}
                onClick={() => handleDemoLogin(acc)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Giriş yapılıyor...
                  </>
                ) : (
                  <>
                    <LogIn className="size-3.5" />
                    {acc.buttonLabel}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, initial);
  const fe = state.fieldErrors;
  return (
    <form action={action} className="space-y-4">
      <ErrorBox message={state.error} />
      <Field label="Ad Soyad" name="name" autoComplete="name" defaultValue={state.values?.name} errors={fe?.name} />
      <Field
        label="Kullanıcı adı"
        name="username"
        autoComplete="username"
        placeholder="ornek_cizer"
        defaultValue={state.values?.username}
        errors={fe?.username}
      />
      <Field label="E-posta" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} errors={fe?.email} />
      <Field label="Şifre" name="password" type="password" autoComplete="new-password" errors={fe?.password} />
      <Field
        label="Şifre (tekrar)"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        errors={fe?.confirmPassword}
      />
      <Submit pending={pending}>Hesap Oluştur</Submit>
      <p className="text-center text-sm text-muted">
        Zaten hesabın var mı?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Giriş yap
        </Link>
      </p>
    </form>
  );
}
