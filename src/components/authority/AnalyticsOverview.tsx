"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Gauge,
  Layers,
  RotateCw,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsSummary } from "@/types/api";

export interface AnalyticsOverviewProps {
  summary: AnalyticsSummary | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const DAMAGE_CLASS_LABELS: Record<string, string> = {
  D00: "D00 Longitudinal",
  D10: "D10 Transverse",
  D20: "D20 Alligator",
  D40: "D40 Pothole",
};

const SEVERITY_ORDER: { key: string; label: string; color: string }[] = [
  { key: "Low", label: "Low", color: "#64748B" },
  { key: "Medium", label: "Medium", color: "#F59E0B" },
  { key: "High", label: "High", color: "#F97316" },
  { key: "Critical", label: "Critical", color: "#EF4444" },
];

const STATUS_ORDER: { key: string; label: string; color: string }[] = [
  { key: "PENDING", label: "Pending", color: "#F59E0B" },
  { key: "IN_PROGRESS", label: "In Progress", color: "#2563EB" },
  { key: "NEEDS_REVIEW", label: "Needs Review", color: "#7C3AED" },
  { key: "RESOLVED", label: "Resolved", color: "#16A34A" },
];

function buildClassChartData(byClass?: Record<string, number>) {
  const source = byClass ?? {};
  const standardCodes = ["D00", "D10", "D20", "D40"];
  const extraCodes = Object.keys(source).filter(
    (code) => !standardCodes.includes(code),
  );
  const allCodes = [...standardCodes, ...extraCodes];

  return allCodes.map((code) => ({
    code,
    name: DAMAGE_CLASS_LABELS[code] ?? code,
    shortLabel: code,
    count: source[code] ?? 0,
  }));
}

function buildSeverityChartData(bySeverity?: Record<string, number>) {
  const source = bySeverity ?? {};
  return SEVERITY_ORDER.map(({ key, label, color }) => ({
    name: label,
    count: source[key] ?? source[key.toLowerCase()] ?? 0,
    color,
  }));
}

function buildStatusChartData(byStatus?: Record<string, number>) {
  const source = byStatus ?? {};
  return STATUS_ORDER.map(({ key, label, color }) => ({
    name: label,
    count: source[key] ?? 0,
    color,
  }));
}

export function AnalyticsOverview({
  summary,
  loading,
  error,
  onRetry,
}: AnalyticsOverviewProps) {
  const [chartsExpanded, setChartsExpanded] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 1. Loading State
  if (loading && !summary) {
    return (
      <section aria-label="Analytics loading" className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx} className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-2">
                <Skeleton className="h-3.5 w-24" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx} className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[240px] w-full rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  // 2. Error State
  if (error && !summary) {
    return (
      <Alert
        variant="destructive"
        className="border-red-200 bg-red-50 text-red-900"
      >
        <AlertCircle className="size-4" />
        <AlertTitle>Failed to load analytics summary</AlertTitle>
        <AlertDescription className="mt-1 flex flex-col gap-3 text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="w-fit gap-1.5 border-red-300 bg-white text-red-800 hover:bg-red-100"
          >
            <RotateCw className="size-3.5" />
            <span>Retry</span>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  // 3. Empty Database State
  if (summary && summary.total_tickets === 0) {
    return (
      <Card className="border-dashed border-slate-300 bg-white shadow-xs">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Database className="size-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              No road damage tickets in the database yet
            </h2>
            <p className="mx-auto max-w-md text-sm text-slate-600">
              Submit a new photo via the{" "}
              <Link
                href="/citizen"
                className="font-medium text-slate-900 underline underline-offset-4 hover:text-slate-700"
              >
                Citizen Reporting Portal
              </Link>{" "}
              or click <span className="font-semibold">Seed Demo Data</span> in
              the toolbar above to populate sample municipal tickets.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!summary) {
    return null;
  }

  // 4. Success State
  const openTickets = summary.open_tickets ?? summary.by_status?.PENDING ?? 0;
  const inProgressTickets =
    summary.in_progress_tickets ?? summary.by_status?.IN_PROGRESS ?? 0;
  const resolvedTickets =
    summary.repaired_tickets ?? summary.by_status?.RESOLVED ?? 0;
  const criticalPriorityTickets =
    summary.critical_priority_tickets ?? summary.by_priority?.CRITICAL ?? 0;
  const avgPriorityScore =
    summary.average_priority_score !== undefined
      ? summary.average_priority_score.toFixed(1)
      : "—";

  const kpiCards = [
    {
      label: "Total Tickets",
      value: String(summary.total_tickets),
      subtext: "All recorded defects",
      Icon: Layers,
      accent: "text-slate-700 bg-slate-100",
    },
    {
      label: "Open / Pending",
      value: String(openTickets),
      subtext: "Awaiting crew dispatch",
      Icon: Clock,
      accent: "text-amber-700 bg-amber-50",
    },
    {
      label: "In Progress",
      value: String(inProgressTickets),
      subtext: "Active repair crews",
      Icon: Wrench,
      accent: "text-blue-700 bg-blue-50",
    },
    {
      label: "Resolved",
      value: String(resolvedTickets),
      subtext: "Verified completed",
      Icon: CheckCircle2,
      accent: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Critical Priority",
      value: String(criticalPriorityTickets),
      subtext: "Immediate attention",
      Icon: AlertTriangle,
      accent: "text-red-700 bg-red-50",
    },
    {
      label: "Avg Priority Score",
      value: avgPriorityScore,
      subtext: "Composite risk index",
      Icon: Gauge,
      accent: "text-indigo-700 bg-indigo-50",
    },
  ];

  const classData = buildClassChartData(summary.by_class);
  const severityData = buildSeverityChartData(summary.by_severity);
  const statusData = buildStatusChartData(summary.by_status);

  return (
    <section aria-label="Executive analytics overview" className="space-y-5">
      {/* Inline refresh error if stale summary is shown */}
      {error && (
        <Alert
          variant="destructive"
          className="border-red-200 bg-red-50 text-red-900"
        >
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to refresh analytics</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-red-800">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="gap-1.5 border-red-300 bg-white text-red-800 hover:bg-red-100"
            >
              <RotateCw className="size-3.5" />
              <span>Retry</span>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* KPI Stat Row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map(({ label, value, subtext, Icon, accent }) => (
          <Card
            key={label}
            className="border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-slate-600">
                {label}
              </CardTitle>
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
              >
                <Icon className="size-3.5" />
              </span>
            </CardHeader>
            <CardContent className="space-y-0.5">
              <p className="font-mono text-2xl font-bold tracking-tight text-slate-900">
                {value}
              </p>
              <p className="truncate text-[11px] text-slate-500">{subtext}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Collapsible Distribution Charts Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Defect Distribution Charts
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setChartsExpanded((prev) => !prev)}
            className="gap-1.5 text-xs text-slate-600 hover:text-slate-900"
          >
            {chartsExpanded ? (
              <>
                <span>Hide Charts</span>
                <ChevronUp className="size-3.5" />
              </>
            ) : (
              <>
                <span>Show Charts</span>
                <ChevronDown className="size-3.5" />
              </>
            )}
          </Button>
        </div>

        {chartsExpanded && (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Chart 1: Damage by Class */}
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Damage by Class
                </CardTitle>
                <CardDescription className="text-xs">
                  D00 Longitudinal · D10 Transverse · D20 Alligator · D40
                  Pothole
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-[240px] w-full min-w-0">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart
                        data={classData}
                        margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#E2E8F0"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="shortLabel"
                          tick={{ fontSize: 11, fill: "#475569" }}
                          axisLine={{ stroke: "#CBD5E1" }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#475569" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "#F1F5F9" }}
                          labelFormatter={(_, payload) => {
                            const item = payload?.[0]?.payload as
                              | { name?: string }
                              | undefined;
                            return item?.name ?? "";
                          }}
                          contentStyle={{
                            borderRadius: "8px",
                            borderColor: "#E2E8F0",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="count"
                          name="Tickets"
                          fill="#1E293B"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={44}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-[240px] w-full rounded-lg" />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Chart 2: Tickets by Severity */}
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Tickets by Severity
                </CardTitle>
                <CardDescription className="text-xs">
                  AI severity breakdown across Low, Medium, High, and Critical
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-[240px] w-full min-w-0">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart
                        data={severityData}
                        margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#E2E8F0"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: "#475569" }}
                          axisLine={{ stroke: "#CBD5E1" }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#475569" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "#F1F5F9" }}
                          contentStyle={{
                            borderRadius: "8px",
                            borderColor: "#E2E8F0",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="count"
                          name="Tickets"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={44}
                        >
                          {severityData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-[240px] w-full rounded-lg" />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Chart 3: Tickets by Status */}
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Tickets by Status
                </CardTitle>
                <CardDescription className="text-xs">
                  Workflow distribution across municipal repair stages
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="h-[240px] w-full min-w-0">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart
                        data={statusData}
                        margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#E2E8F0"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10, fill: "#475569" }}
                          axisLine={{ stroke: "#CBD5E1" }}
                          tickLine={false}
                          interval={0}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#475569" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "#F1F5F9" }}
                          contentStyle={{
                            borderRadius: "8px",
                            borderColor: "#E2E8F0",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="count"
                          name="Tickets"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={44}
                        >
                          {statusData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-[240px] w-full rounded-lg" />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </section>
  );
}
