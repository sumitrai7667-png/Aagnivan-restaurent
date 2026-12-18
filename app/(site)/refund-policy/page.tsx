import type { Metadata } from "next";
import { PolicyPage, policyMetadata } from "@/components/legal/policy-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return policyMetadata("refund");
}

export default function Page() {
  return <PolicyPage slug="refund" />;
}
