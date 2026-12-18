"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "login"
        ? { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") }
        : {
            fullName: String(form.get("fullName") ?? ""),
            email: String(form.get("email") ?? ""),
            phone: String(form.get("phone") ?? "").replace(/\D/g, "").slice(0, 10),
            password: String(form.get("password") ?? ""),
          };

    setPending(true);
    try {
      const result = await api<{ redirectTo?: string }>(`/api/auth?action=${mode}`, { method: "POST", body: payload });
      router.push(next || result.redirectTo || "/account");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not sign you in. Please try again.");
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {mode === "register" ? (
        <div>
          <Label htmlFor="fullName" required>Full name</Label>
          <Input id="fullName" name="fullName" autoComplete="name" required invalid={Boolean(fields.fullName)} />
          <FieldError>{fields.fullName}</FieldError>
        </div>
      ) : null}

      <div>
        <Label htmlFor="email" required>{mode === "login" ? "E-mail or mobile number" : "E-mail"}</Label>
        <Input
          id="email"
          name="email"
          type={mode === "login" ? "text" : "email"}
          autoComplete={mode === "login" ? "username" : "email"}
          required
          invalid={Boolean(fields.email)}
        />
        <FieldError>{fields.email}</FieldError>
      </div>

      {mode === "register" ? (
        <div>
          <Label htmlFor="phone" required>Mobile number</Label>
          <Input id="phone" name="phone" inputMode="numeric" autoComplete="tel" required invalid={Boolean(fields.phone)} placeholder="10-digit number" />
          <FieldError>{fields.phone}</FieldError>
        </div>
      ) : null}

      <div>
        <Label htmlFor="password" required>Password</Label>
        <Input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required invalid={Boolean(fields.password)} />
        <FieldError>{fields.password}</FieldError>
        {mode === "register" ? <p className="hint">At least 10 characters, including a letter and a number.</p> : null}
      </div>

      {error ? (
        <p className="flex items-start gap-1.5 border-2 border-red-700 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {mode === "login" ? "Sign in" : "Create account"}
      </Button>

      <p className="text-center text-[12px] text-ash">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="font-semibold text-ink underline underline-offset-2">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-ink underline underline-offset-2">
              Sign in
            </Link>
          </>
        )}
      </p>
      <p className="text-center text-[11px] leading-relaxed text-ash">
        You do not need an account to order — guest checkout is always available.
      </p>
    </form>
  );
}
