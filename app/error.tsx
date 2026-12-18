"use client";

import * as React from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error("[app] unhandled error", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ivory px-5 py-16">
      <div className="max-w-lg border-2 border-ink bg-white/70 p-6 shadow-brutal">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember">Something burned</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-tight">We could not finish that request.</h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-charcoal/75">
          Nothing was charged and no order was placed by this error. Try again — if it keeps happening, call the restaurant and we will
          take the order by phone.
        </p>
        {error.digest ? <p className="mt-2 font-mono text-[10px] text-ash">Reference: {error.digest}</p> : null}
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={reset} className="btn btn-primary">
            Try again
          </button>
          <Link href="/" className="btn btn-outline">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
