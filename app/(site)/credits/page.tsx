import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";

type Credit = {
  file: string;
  usedFor: string;
  title: string;
  author: string;
  license: string;
  source: string;
};

export const metadata: Metadata = {
  title: "Photography credits",
  description:
    "Source, author and licence for every photograph used on the Agnivaan Grill House website.",
  alternates: { canonical: "/credits" },
};

function loadCredits(): { generatedAt: string; credits: Credit[] } {
  try {
    const file = path.join(process.cwd(), "public", "photo-credits.json");
    const data = JSON.parse(fs.readFileSync(file, "utf8")) as { generatedAt: string; credits: Credit[] };
    return { generatedAt: data.generatedAt, credits: data.credits ?? [] };
  } catch {
    return { generatedAt: "", credits: [] };
  }
}

export default function CreditsPage() {
  const settings = getSettings();
  const { generatedAt, credits } = loadCredits();

  const menu = credits.filter((c) => c.file.startsWith("/images/menu/"));
  const gallery = credits.filter((c) => c.file.startsWith("/images/gallery/"));

  return (
    <section className="bg-ivory">
      <div className="shell py-10 sm:py-14">
        <p className="eyebrow">Credits</p>
        <h1 className="mt-3 display text-display-md">Photography credits</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-charcoal/75">
          Every dish, price and description on this site comes from the restaurant&apos;s own published menu.
          The photographs below are either the restaurant&apos;s own or openly licensed pictures, credited here
          as their licences require.
        </p>
      <div className="brutal bg-white p-5 md:p-7">
        <h2 className="font-display text-2xl uppercase">Our own photographs</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink/70">
          Photographs of {settings.brand_name} itself are supplied by the restaurant and may not be reused
          without permission.
        </p>
        <ul className="mt-4 space-y-1 text-sm">
          <li>
            <code className="text-xs">/images/restaurant/agnivaan-1.jpg</code> — restaurant exterior and sign
          </li>
        </ul>
      </div>

      <div className="brutal mt-6 bg-white p-5 md:p-7">
        <h2 className="font-display text-2xl uppercase">Menu photography</h2>
        <p className="mt-2 max-w-3xl text-sm text-ink/70">
          All 31 dish photographs are supplied by the restaurant for its own menu. Gallery photographs sourced
          from Wikimedia Commons under the licence shown are listed below.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-ink/15 font-display text-xs uppercase tracking-wide">
                <th className="py-2 pr-3">Dish</th>
                <th className="py-2 pr-3">Photograph</th>
                <th className="py-2 pr-3">Author</th>
                <th className="py-2 pr-3">Licence</th>
                <th className="py-2">Source</th>
              </tr>
            </thead>
            <tbody>
              {[...menu, ...gallery].map((credit) => (
                <tr key={credit.file} className="border-b border-ink/10 align-top">
                  <td className="py-2 pr-3 font-medium">{credit.usedFor}</td>
                  <td className="py-2 pr-3 text-ink/70">{credit.title}</td>
                  <td className="py-2 pr-3 text-ink/70">{credit.author || "Unknown"}</td>
                  <td className="py-2 pr-3">
                    <span className="chip">{credit.license}</span>
                  </td>
                  <td className="py-2">
                    <a
                      href={credit.source}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="underline decoration-gold underline-offset-2"
                    >
                      Commons
                    </a>
                  </td>
                </tr>
              ))}
              {credits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-ink/60">
                    No credited photography is loaded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {generatedAt ? (
          <p className="mt-4 text-xs text-ink/50">
            Manifest generated {new Date(generatedAt).toLocaleDateString("en-IN", { dateStyle: "long" })}.
          </p>
        ) : null}
      </div>
      </div>
    </section>
  );
}
