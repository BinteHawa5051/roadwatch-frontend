"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Loader2,
  MapPin,
  ShieldCheck,
  Users,
  WifiOff,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, getHealth } from "@/lib/api";
import { cn } from "@/lib/utils";

type HealthState =
  | { status: "loading" }
  | { status: "online"; details: string }
  | { status: "error"; detail: string };

const HEALTH_TIMEOUT_MS = 15_000;
let inFlightHealthCheck: Promise<Record<string, unknown>> | null = null;

function fetchHealthDeduped(): Promise<Record<string, unknown>> {
  if (!inFlightHealthCheck) {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new ApiError(0, "Health check timed out"));
      }, HEALTH_TIMEOUT_MS);
    });

    inFlightHealthCheck = Promise.race([getHealth(), timeoutPromise]).finally(
      () => {
        inFlightHealthCheck = null;
      },
    );
  }
  return inFlightHealthCheck;
}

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
  const router = useRouter();
  const { status: authStatus, session, logout } = useAuth();
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

  function handleSignOut() {
    logout();
    router.replace("/login");
  }

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      try {
        const data = await fetchHealthDeduped();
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
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white shadow-xs">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-2 sm:px-6 md:h-13 md:flex-row md:items-center md:justify-between md:py-0">
        {/* Left: Brand Logo + Mobile Indicators */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-lg text-white transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-teal text-white shadow-xs transition-[transform,background-color,box-shadow] duration-200 ease-out group-hover:scale-110 group-hover:bg-teal-hover group-hover:shadow-teal-glow motion-reduce:group-hover:scale-100">
              <MapPin className="size-3.5 transition-transform duration-200 ease-out group-hover:-rotate-6 motion-reduce:group-hover:rotate-0" />
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold tracking-tight text-white transition-colors duration-200 group-hover:text-teal-soft">
                RoadWatch
              </span>
              <span className="hidden text-[11px] font-medium text-slate-300 lg:inline">
                GIS Operations
              </span>
            </div>
          </Link>

          {/* Compact indicators & auth controls visible on mobile */}
          <div className="flex items-center gap-1.5 md:hidden">
            <HealthIndicator health={health} compact />
            <AuthControls
              authStatus={authStatus}
              name={session?.name ?? null}
              role={session?.role ?? null}
              onLogout={handleSignOut}
              compact
            />
          </div>
        </div>

        {/* Center: Slim Portal Navigation */}
        <nav
          aria-label="Portal navigation"
          className="grid grid-cols-2 gap-1 rounded-full border border-white/12 bg-white/8 p-0.5 md:flex md:items-center"
        >
          {NAV_LINKS.map(({ href, label, Icon }) => {
            const isActive =
              pathname === href || (pathname?.startsWith(`${href}/`) ?? false);
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-[color,background-color,box-shadow,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 focus-visible:ring-offset-navy active:scale-[0.96] motion-reduce:active:scale-100",
                  isActive
                    ? "bg-teal text-teal-foreground shadow-button-hover ring-1 ring-white/25 hover:bg-teal-hover"
                    : "nav-link-slide bg-transparent text-slate-300 hover:bg-white/15 hover:text-white",
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:group-hover:scale-100",
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:text-teal-soft",
                  )}
                />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right (Desktop): Live Health Indicator + Auth Controls */}
        <div className="hidden items-center gap-2 md:flex">
          <HealthIndicator health={health} />
          <AuthControls
            authStatus={authStatus}
            name={session?.name ?? null}
            role={session?.role ?? null}
            onLogout={handleSignOut}
          />
        </div>
      </div>

      {/* Inline error detail bar if API health check fails */}
      {health.status === "error" && (
        <div className="border-t border-severity-critical-border bg-severity-critical-bg px-4 py-1 text-center text-xs text-severity-critical-fg sm:px-6">
          Backend health check failed: {health.detail}
        </div>
      )}
    </header>
  );
}

function AuthControls({
  authStatus,
  name,
  role,
  onLogout,
  compact = false,
}: {
  authStatus: "loading" | "authenticated" | "unauthenticated";
  name: string | null;
  role: string | null;
  onLogout: () => void;
  compact?: boolean;
}) {
  if (authStatus === "authenticated" && name && role) {
    const isOfficial = role.toUpperCase() === "OFFICIAL";

    if (compact) {
      return (
        <div className="flex items-center gap-1">
          <Badge
            variant="outline"
            title={`${name} (${role})`}
            className={cn(
              "max-w-[96px] truncate rounded-full px-2 py-0.5 text-[10px] font-medium",
              isOfficial
                ? "border-teal/60 bg-teal/25 text-teal-soft"
                : "border-white/20 bg-white/10 text-slate-200",
            )}
          >
            {role.toUpperCase()}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="h-6 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-medium text-slate-100 hover:-translate-y-0.5 hover:border-teal hover:bg-teal hover:text-white hover:shadow-button-hover focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 focus-visible:ring-offset-navy"
          >
            Sign out
          </Button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 border-l border-white/15 pl-2.5">
        <div className="flex items-center gap-1.5">
          <span className="max-w-[140px] truncate text-xs font-medium text-white">
            {name}
          </span>
          <Badge
            variant="outline"
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold",
              isOfficial
                ? "border-teal/60 bg-teal/25 text-teal-soft"
                : "border-white/20 bg-white/10 text-slate-200",
            )}
          >
            {role.toUpperCase()}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onLogout}
          className="h-7 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-medium text-slate-100 hover:-translate-y-0.5 hover:border-teal hover:bg-teal hover:text-white hover:shadow-button-hover focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 focus-visible:ring-offset-navy"
        >
          <span>Sign out</span>
        </Button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className={cn(
        "inline-flex items-center rounded-full border border-white/25 bg-white/12 font-medium text-white transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-teal hover:bg-teal hover:text-white hover:shadow-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 focus-visible:ring-offset-navy active:translate-y-0 active:scale-[0.96] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100",
        compact ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1 text-xs",
      )}
    >
      <span>Sign in</span>
    </Link>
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
        className="gap-1.5 rounded-full border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200"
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
        className="gap-1.5 rounded-full border-teal/60 bg-teal/25 px-2.5 py-0.5 text-[11px] font-medium text-teal-soft"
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
      className="gap-1.5 rounded-full border-red-400/50 bg-red-950/60 px-2.5 py-0.5 text-[11px] font-medium text-red-200"
      title={health.detail}
    >
      <WifiOff className="size-3" />
      <span>API Error</span>
    </Badge>
  );
}
