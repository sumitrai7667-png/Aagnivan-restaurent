import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser, isStaff } from "@/lib/auth/session";
import { AccountNav } from "@/components/account/account-nav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  return (
    <section className="bg-ivory">
      <div className="shell grid gap-8 py-8 sm:py-12 lg:grid-cols-[260px_1fr] lg:gap-10">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <AccountNav name={user.full_name} email={user.email} isStaff={isStaff(user)} />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
