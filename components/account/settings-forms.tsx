"use client";

import * as React from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";

export function SettingsForms({ fullName, email, phone }: { fullName: string; email: string | null; phone: string | null }) {
  const [profilePending, setProfilePending] = React.useState(false);
  const [profileDone, setProfileDone] = React.useState(false);
  const [profileError, setProfileError] = React.useState<string | null>(null);
  const [profileFields, setProfileFields] = React.useState<Record<string, string>>({});

  const [pwPending, setPwPending] = React.useState(false);
  const [pwDone, setPwDone] = React.useState(false);
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [pwFields, setPwFields] = React.useState<Record<string, string>>({});

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);
    setProfileFields({});
    setProfileDone(false);
    const form = new FormData(event.currentTarget);
    setProfilePending(true);
    try {
      await api("/api/account/profile?action=profile", {
        method: "POST",
        body: {
          fullName: String(form.get("fullName") ?? ""),
          email: String(form.get("email") ?? ""),
          phone: String(form.get("phone") ?? "").replace(/\D/g, "").slice(0, 10),
        },
      });
      setProfileDone(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setProfileError(err.message);
        setProfileFields(err.fields ?? {});
      } else setProfileError("Could not save your details.");
    } finally {
      setProfilePending(false);
    }
  };

  const changePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPwError(null);
    setPwFields({});
    setPwDone(false);
    const form = new FormData(event.currentTarget);
    setPwPending(true);
    try {
      await api("/api/account/profile?action=password", {
        method: "POST",
        body: {
          currentPassword: String(form.get("currentPassword") ?? ""),
          newPassword: String(form.get("newPassword") ?? ""),
        },
      });
      setPwDone(true);
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setPwError(err.message);
        setPwFields(err.fields ?? {});
      } else setPwError("Could not change the password.");
    } finally {
      setPwPending(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveProfile} className="border-2 border-ink bg-white/60 p-5" noValidate>
        <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Profile</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="s-name" required>Full name</Label>
            <Input id="s-name" name="fullName" defaultValue={fullName} required invalid={Boolean(profileFields.fullName)} />
            <FieldError>{profileFields.fullName}</FieldError>
          </div>
          <div>
            <Label htmlFor="s-email">E-mail</Label>
            <Input id="s-email" name="email" type="email" defaultValue={email ?? ""} invalid={Boolean(profileFields.email)} />
            <FieldError>{profileFields.email}</FieldError>
          </div>
          <div>
            <Label htmlFor="s-phone">Mobile number</Label>
            <Input id="s-phone" name="phone" inputMode="numeric" defaultValue={phone ?? ""} invalid={Boolean(profileFields.phone)} />
            <FieldError>{profileFields.phone}</FieldError>
          </div>
        </div>
        {profileError ? (
          <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-red-700" role="alert">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden /> {profileError}
          </p>
        ) : null}
        {profileDone ? (
          <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Saved.
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="sm" className="mt-4" disabled={profilePending}>
          {profilePending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null} Save changes
        </Button>
        <p className="mt-3 text-[11px] text-ash">
          Orders you placed as a guest with a different mobile number stay attached to that number.
        </p>
      </form>

      <form onSubmit={changePassword} className="border-2 border-ink bg-white/60 p-5" noValidate>
        <h2 className="font-display text-[13px] font-extrabold uppercase tracking-[0.12em]">Password</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="cur-pw" required>Current password</Label>
            <Input id="cur-pw" name="currentPassword" type="password" autoComplete="current-password" required invalid={Boolean(pwFields.currentPassword)} />
            <FieldError>{pwFields.currentPassword}</FieldError>
          </div>
          <div>
            <Label htmlFor="new-pw" required>New password</Label>
            <Input id="new-pw" name="newPassword" type="password" autoComplete="new-password" required invalid={Boolean(pwFields.newPassword)} />
            <FieldError>{pwFields.newPassword}</FieldError>
          </div>
        </div>
        {pwError ? (
          <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-red-700" role="alert">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden /> {pwError}
          </p>
        ) : null}
        {pwDone ? (
          <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Password changed. Other devices were signed out.
          </p>
        ) : null}
        <Button type="submit" variant="outline" size="sm" className="mt-4" disabled={pwPending}>
          {pwPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null} Update password
        </Button>
        <p className="mt-3 text-[11px] text-ash">At least 10 characters with a letter and a number.</p>
      </form>
    </div>
  );
}
