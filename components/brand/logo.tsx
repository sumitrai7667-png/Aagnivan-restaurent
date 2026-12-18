import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Agnivaan Grill House — TEMPORARY brand mark.
 * Designed in-house from the name + fire/grill concept because no official logo
 * was supplied. Replace it in Admin → Settings → Brand (logo upload); the
 * component switches to the uploaded image automatically.
 */
export function FlameMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Agnivaan Grill House mark"
      className={cn("h-9 w-9", className)}
    >
      <rect x="1" y="1" width="46" height="46" fill="currentColor" />
      <path
        d="M24 8c4.6 5.2 9.2 9.2 9.2 15.4 0 5.6-4.1 9.8-9.2 9.8s-9.2-4.2-9.2-9.8C14.8 17.2 19.4 13.2 24 8Z"
        fill="#F5F0E8"
      />
      <path d="M24 17c2.4 3 4.4 4.9 4.4 8.1 0 2.9-2 5.1-4.4 5.1s-4.4-2.2-4.4-5.1c0-3.2 2-5.1 4.4-8.1Z" fill="#D65A2F" />
      <g stroke="#F5F0E8" strokeWidth="1.6" strokeLinecap="square">
        <path d="M12 38h24" />
        <path d="M14 41h20" />
      </g>
    </svg>
  );
}

export function Wordmark({
  brand,
  logoUrl,
  tone = "dark",
  className,
}: {
  brand: string;
  logoUrl?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const [first, ...rest] = brand.split(" ");
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={brand} className="h-9 w-9 object-contain" />
      ) : (
        <FlameMark className={tone === "light" ? "text-ink" : "text-ivory"} />
      )}
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[17px] font-extrabold uppercase leading-none tracking-[-0.02em]",
            tone === "light" ? "text-ink" : "text-ivory"
          )}
        >
          {first}
        </span>
        <span
          className={cn(
            "mt-1 text-[9px] font-semibold uppercase tracking-[0.34em]",
            tone === "light" ? "text-ink/60" : "text-gold"
          )}
        >
          {rest.join(" ") || "Grill House"}
        </span>
      </span>
    </span>
  );
}

export function LogoLink({ brand, logoUrl, tone = "light" }: { brand: string; logoUrl?: string; tone?: "dark" | "light" }) {
  return (
    <Link href="/" aria-label={`${brand} — home`} className="shrink-0">
      <Wordmark brand={brand} logoUrl={logoUrl} tone={tone} />
    </Link>
  );
}
