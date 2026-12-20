"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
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
