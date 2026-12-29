import Link from "next/link";
import { cn } from "@/lib/utils";

const tones = {
  blue: "from-blue-50 to-sky-200/90 border-blue-200 text-blue-600",
  amber: "from-amber-50 to-orange-100 border-orange-200/70 text-orange-600",
  green: "from-emerald-50 to-emerald-100 border-emerald-200/80 text-emerald-600",
  purple: "from-violet-50 to-violet-200/80 border-violet-200 text-violet-600",
  orange: "from-orange-50 to-orange-100 border-orange-200/70 text-orange-600",
};

export default function MetricCard({
  label, value, icon: Icon, tone, loading, href, compact = false, badge, index,
}) {
  const Container = href ? Link : "div";
  return (
    <Container
      href={href}
      style={{ "--delay": `${index * 65}ms` }}
      className={cn(
        "admin-metric relative flex min-w-0 flex-col justify-center gap-2 overflow-hidden rounded-2xl border bg-linear-to-br p-3 shadow-xs transition-shadow",
        tones[tone],
        compact ? "min-h-21 sm:px-4" : "min-h-27 sm:min-h-30 xl:px-5",
        href && "hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2",
        badge && "ring-2 ring-blue-500 shadow-lg shadow-blue-500/20"
      )}
    >
      <span className={cn("pr-8 text-xs font-medium leading-tight text-slate-700", !compact && "sm:text-sm xl:pr-12")}>
        {label}
      </span>
      <span className={cn(
        "absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-lg bg-white/90 shadow-sm xl:top-1/2 xl:right-4 xl:-translate-y-1/2",
        compact ? "xl:size-9 xl:rounded-xl" : "xl:size-12 xl:rounded-2xl",
        badge && "order-ripple"
      )}>
        <Icon className={cn("size-4", compact ? "xl:size-5" : "xl:size-6")} />
      </span>
      {loading ? (
        <div className="h-7 w-20 rounded-lg bg-white/70 motion-safe:animate-pulse" />
      ) : (
        <div className={cn("flex flex-wrap items-center gap-2 text-slate-950", compact ? "xl:pr-9" : "xl:pr-12")}>
          <span key={value} className={cn(
            "metric-value max-w-full wrap-anywhere font-bold leading-tight tabular-nums",
            compact ? "text-lg sm:text-xl xl:text-2xl" : "text-xl sm:text-2xl xl:text-3xl",
            value.length > 9 && "text-base sm:text-lg xl:text-xl"
          )}>
            {value}
          </span>
          {badge && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">{badge}</span>}
        </div>
      )}
    </Container>
  );
}
