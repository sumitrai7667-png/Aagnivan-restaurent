import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { listAddresses } from "@/lib/account";
import { AddressBook } from "@/components/account/address-book";

export const dynamic = "force-dynamic";

export default async function AccountAddressesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account/addresses");
  const addresses = listAddresses(user.id);
  return <AddressBook initial={addresses} />;
}
