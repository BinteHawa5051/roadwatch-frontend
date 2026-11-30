"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Loader2,
  MapPin,
  ShieldCheck,
  Users,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ApiError, getHealth } from "@/lib/api";
import { cn } from "@/lib/utils";

type HealthState =
  | { status: "loading" }
  | { status: "online"; details: string }
  | { status: "error"; detail: string };

const NAV_LINKS = [
  {
    href: "/citizen",
    label: "Citizen Portal",
    Icon: Users,
  },
  {
    href: "/authority",
    label: "Authority Dashboard",
    Icon: ShieldCheck,
  },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      try {
        const data = await getHealth();
        if (cancelled) return;

        const details = Object.entries(data)
          .map(([key, value]) => {
            const formatted =
              typeof value === "object" && value !== null
                ? JSON.stringify(value)
                : String(value);
            return `${key}: ${formatted}`;
          })
          .join(" | ");

        setHealth({
          status: "online",
          details: details || "Backend health check passed",
        });
      } catch (err) {
        if (cancelled) return;

        const detail =
          err instanceof ApiError
            ? err.detail
            : err instanceof Error
              ? err.message
              : "Unable to reach backend API";

        setHealth({
          status: "error",
          detail,
        });
      }
    }

    void checkHealth();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:px-6 md:h-16 md:flex-row md:items-center md:justify-between md:py-0">
        {/* Top Row (Mobile) / Left (Desktop): Brand + Status */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
              <MapPin className="size-4" />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight leading-none">
                RoadWatch
              </span>
              <span className="text-[11px] text-slate-500 leading-tight">
                Road Damage Intelligence
              </span>
            </div>
          </Link>

          {/* Compact indicators visible on mobile */}
          <div className="flex items-center gap-1.5 md:hidden">
            <HealthIndicator health={health} compact />
            <Badge
              variant="outline"
              className="border-slate-200 bg-slate-100 text-[11px] text-slate-600"
            >
              Demo Mode
            </Badge>
          </div>
        </div>

        {/* Center: Portal Switcher */}
        <nav
          aria-label="Portal navigation"
          className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 md:flex md:items-center md:gap-1"
        >
          {NAV_LINKS.map(({ href, label, Icon }) => {
            const isActive = pathname?.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                  isActive
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right (Desktop): Live Health Indicator + Provisional Auth Slot */}
        <div className="hidden items-center gap-2.5 md:flex">
          <HealthIndicator health={health} />
          <Badge
            variant="outline"
            className="border-slate-200 bg-slate-100 text-slate-600"
          >
            Demo Mode
          </Badge>
        </div>
      </div>

      {/* Inline error detail bar if API health check fails */}
      {health.status === "error" && (
        <div className="border-t border-red-200 bg-red-50 px-4 py-1 text-center text-xs text-red-700 sm:px-6">
          Backend health check failed: {health.detail}
        </div>
      )}
    </header>
  );
}

function HealthIndicator({
  health,
  compact = false,
}: {
  health: HealthState;
  compact?: boolean;
}) {
  if (health.status === "loading") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-slate-200 bg-slate-50 text-slate-600"
        title="Checking backend API health..."
      >
        <Loader2 className="size-3 animate-spin" />
        <span>{compact ? "API..." : "Checking API"}</span>
      </Badge>
    );
  }

  if (health.status === "online") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-800"
        title={health.details}
      >
        <Activity className="size-3" />
        <span>API Online</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="gap-1.5 border-red-200 bg-red-50 text-red-800"
      title={health.detail}
    >
      <WifiOff className="size-3" />
      <span>API Error</span>
    </Badge>
  );
}
