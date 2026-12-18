import type { Metadata } from "next";
import { PolicyPage, policyMetadata } from "@/components/legal/policy-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return policyMetadata("privacy");
}

export default function Page() {
  return <PolicyPage slug="privacy" />;
}
