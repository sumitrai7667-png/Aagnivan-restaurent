import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth/session";
import { SettingsForms } from "@/components/account/settings-forms";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account/settings");

  return (
    <div>
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold uppercase tracking-tight">Settings</h1>
      <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-charcoal/70">
        Update how we reach you and change your password. Read what we store in the{" "}
        <Link href="/privacy" className="underline">
          privacy policy
        </Link>
        .
      </p>
      <div className="mt-6">
        <SettingsForms fullName={user.full_name} email={user.email} phone={user.phone} />
      </div>
    </div>
  );
}
