import Link from "next/link";
import { FlameMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-ink px-5 py-16 text-ivory">
      <div className="max-w-lg text-center">
        <FlameMark className="mx-auto text-ivory" />
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.24em] text-gold">404 · Off the menu</p>
        <h1 className="mt-3 display text-display-sm">This page is not on the grill.</h1>
        <p className="mt-4 text-[14px] leading-relaxed text-ivory/70">
          The link may be old, or the item may have been renamed. Everything still on offer is a tap away.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="btn btn-primary">
            Browse the menu
          </Link>
          <Link href="/" className="btn border-2 border-ivory/40 text-ivory hover:bg-ivory hover:text-ink">
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
