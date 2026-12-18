import { inr } from "@/lib/utils";

export function RevenueChart({ data }: { data: Array<{ date: string; revenue: number; orders: number }> }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const total = data.reduce((sum, d) => sum + d.revenue, 0);
  const peak = Math.max(0, ...data.map((d) => d.orders));

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ash">Revenue · last {data.length} days</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">{inr(total)}</p>
        </div>
        <p className="text-[10px] text-ash">Peak day: {peak} orders</p>
      </div>

      <div className="mt-4 flex h-36 items-end gap-1" role="img" aria-label={`Revenue for the last ${data.length} days`}>
        {data.map((d) => {
          const height = Math.max(2, Math.round((d.revenue / max) * 100));
          return (
            <div key={d.date} className="group relative flex flex-1 flex-col items-center justify-end">
              <div
                className="w-full bg-ink/80 transition-colors group-hover:bg-ember"
                style={{ height: `${height}%` }}
                title={`${d.date}: ${inr(d.revenue)} · ${d.orders} orders`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[9px] uppercase tracking-[0.1em] text-ash">
        <span>{data[0]?.date.slice(5)}</span>
        <span>{data[data.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}

export function MiniBars({ rows }: { rows: Array<{ label: string; value: number; hint?: string }> }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (!rows.length) return <p className="text-[12px] text-ash">No data yet.</p>;
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="truncate text-charcoal/80">{row.label}</span>
            <span className="shrink-0 tabular-nums font-semibold text-ink">{row.hint ?? row.value}</span>
          </div>
          <div className="mt-1 h-1.5 w-full bg-ink/10">
            <div className="h-full bg-ember" style={{ width: `${Math.max(3, (row.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
