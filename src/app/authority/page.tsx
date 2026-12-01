"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  CheckCircle2,
  Columns2,
  Database,
  Loader2,
  Map as MapIcon,
  RefreshCw,
  Table2,
  X,
} from "lucide-react";
import { AnalyticsOverview } from "@/components/authority/AnalyticsOverview";
import { TicketDetailDrawer } from "@/components/authority/TicketDetailDrawer";
import {
  DEFAULT_TICKET_FILTERS,
  TicketQueueTable,
  type TicketQueueFilters,
} from "@/components/authority/TicketQueueTable";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiError,
  getAnalyticsSummary,
  listTickets,
  seedDemoData,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import type {
  AnalyticsSummary,
  DamageTicketResponse,
  TicketListParams,
  TicketListResponse,
} from "@/types/api";

const CityDefectMap = dynamic(
  () =>
    import("@/components/authority/CityDefectMap").then(
      (mod) => mod.CityDefectMap,
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-[460px] w-full rounded-xl lg:h-[580px]" />
    ),
  },
);

type WorkspaceViewMode = "split" | "map" | "table";

type SeedNotice =
  | { type: "success"; message: string }
  | { type: "error"; message: string };

const PAGE_SIZE = 10;

function formatSeedMessage(response: Record<string, unknown>): string {
  if (
    typeof response.message === "string" &&
    response.message.trim().length > 0
  ) {
    return response.message;
  }
  if (
    typeof response.detail === "string" &&
    response.detail.trim().length > 0
  ) {
    return response.detail;
  }
  return `Demo seed completed (${JSON.stringify(response)}).`;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.detail;
  if (err instanceof Error) return err.message;
  return fallback;
}

export default function AuthorityDashboardPage() {
  // Analytics state
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  // Seed notice state
  const [seeding, setSeeding] = useState(false);
  const [seedNotice, setSeedNotice] = useState<SeedNotice | null>(null);

  // Map tickets state (top 100 by priority)
  const [mapTickets, setMapTickets] = useState<DamageTicketResponse[]>([]);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  // Paginated table queue state
  const [filters, setFilters] = useState<TicketQueueFilters>(
    DEFAULT_TICKET_FILTERS,
  );
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [tableData, setTableData] = useState<TicketListResponse | null>(null);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);

  // Workspace view mode + selected ticket (drawer comes in Task 2.3)
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>("split");
  const [selectedTicket, setSelectedTicket] =
    useState<DamageTicketResponse | null>(null);

  // Track component mount status to prevent state updates after rapid route switches
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const data = await getAnalyticsSummary();
      if (!isMountedRef.current) return;
      setSummary(data);
    } catch (err) {
      if (!isMountedRef.current) return;
      setAnalyticsError(
        getErrorMessage(err, "Failed to fetch analytics summary."),
      );
    } finally {
      if (isMountedRef.current) {
        setAnalyticsLoading(false);
      }
    }
  }, []);

  const fetchMapTickets = useCallback(async () => {
    setMapLoading(true);
    setMapError(null);
    try {
      const data = await listTickets({
        size: 100,
        sort_by: "priority_score",
        sort_order: "desc",
      });
      if (!isMountedRef.current) return;
      setMapTickets(data.items);
    } catch (err) {
      if (!isMountedRef.current) return;
      setMapError(getErrorMessage(err, "Failed to load GIS map tickets."));
    } finally {
      if (isMountedRef.current) {
        setMapLoading(false);
      }
    }
  }, []);

  const fetchTableTickets = useCallback(async () => {
    setTableLoading(true);
    setTableError(null);

    const params: TicketListParams = {
      search: debouncedSearch.trim() || null,
      status: filters.status === "ALL" ? null : filters.status,
      severity_level:
        filters.severity_level === "ALL" ? null : filters.severity_level,
      class_code: filters.class_code === "ALL" ? null : filters.class_code,
      sort_by: filters.sort_by,
      sort_order: filters.sort_order,
      page,
      size: PAGE_SIZE,
    };

    try {
      const data = await listTickets(params);
      if (!isMountedRef.current) return;
      setTableData(data);
    } catch (err) {
      if (!isMountedRef.current) return;
      setTableError(
        getErrorMessage(err, "Failed to load prioritized repair queue."),
      );
    } finally {
      if (isMountedRef.current) {
        setTableLoading(false);
      }
    }
  }, [
    debouncedSearch,
    filters.status,
    filters.severity_level,
    filters.class_code,
    filters.sort_by,
    filters.sort_order,
    page,
  ]);

  useEffect(() => {
    void fetchAnalytics();
    void fetchMapTickets();
  }, [fetchAnalytics, fetchMapTickets]);

  useEffect(() => {
    void fetchTableTickets();
  }, [fetchTableTickets]);

  async function handleRefreshAll() {
    await Promise.all([
      fetchAnalytics(),
      fetchMapTickets(),
      fetchTableTickets(),
    ]);
  }

  async function handleSeedDemoData() {
    setSeeding(true);
    setSeedNotice(null);

    try {
      const response = await seedDemoData(false);
      setSeedNotice({
        type: "success",
        message: formatSeedMessage(response),
      });
      await handleRefreshAll();
    } catch (err) {
      setSeedNotice({
        type: "error",
        message: getErrorMessage(err, "Failed to seed demo data."),
      });
    } finally {
      setSeeding(false);
    }
  }

  function handleFiltersChange(nextFilters: TicketQueueFilters) {
    setFilters(nextFilters);
    setPage(1);
  }

  const isRefreshing = analyticsLoading || mapLoading || tableLoading;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Dashboard Toolbar */}
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Authority Command Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Municipal Road Maintenance &amp; Prioritization Operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => void handleRefreshAll()}
            disabled={isRefreshing || seeding}
            className="h-9 gap-1.5 bg-white"
          >
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            variant="default"
            size="default"
            onClick={() => void handleSeedDemoData()}
            disabled={seeding}
            className="h-9 gap-1.5"
          >
            {seeding ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Seeding...</span>
              </>
            ) : (
              <>
                <Database className="size-3.5" />
                <span>Seed Demo Data</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Dismissible Seed Status / Error Alert */}
      {seedNotice && (
        <Alert
          variant={seedNotice.type === "error" ? "destructive" : "default"}
          className={
            seedNotice.type === "error"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-950"
          }
        >
          {seedNotice.type === "error" ? (
            <AlertCircle className="size-4 text-red-700" />
          ) : (
            <CheckCircle2 className="size-4 text-emerald-700" />
          )}
          <div className="flex items-start justify-between gap-3">
            <div>
              <AlertTitle>
                {seedNotice.type === "error"
                  ? "Demo Seed Failed"
                  : "Demo Seed Status"}
              </AlertTitle>
              <AlertDescription
                className={
                  seedNotice.type === "error"
                    ? "text-red-800"
                    : "text-emerald-900"
                }
              >
                {seedNotice.message}
              </AlertDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSeedNotice(null)}
              aria-label="Dismiss notice"
              className="shrink-0"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </Alert>
      )}

      {/* Executive Analytics KPIs + Recharts Distribution Charts */}
      <AnalyticsOverview
        summary={summary}
        loading={analyticsLoading}
        error={analyticsError}
        onRetry={() => void fetchAnalytics()}
      />

      {/* Operations Workspace: GIS Defect Map & Prioritized Repair Queue */}
      <section aria-label="Operations workspace" className="space-y-4 pt-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Operations Workspace
            </h2>
            <p className="text-xs text-slate-600">
              Explore spatial defect density on the GIS map and triage tickets
              in the prioritized repair queue.
            </p>
          </div>

          {/* Responsive Workspace View Mode Toggle */}
          <div
            role="group"
            aria-label="Workspace layout mode"
            className="inline-flex w-full items-center rounded-lg border border-slate-200 bg-white p-1 shadow-xs sm:w-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:flex-none",
                viewMode === "split"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <Columns2 className="size-3.5" />
              <span>Split View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:flex-none",
                viewMode === "map"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <MapIcon className="size-3.5" />
              <span>Map Only</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:flex-none",
                viewMode === "table"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <Table2 className="size-3.5" />
              <span>Table Only</span>
            </button>
          </div>
        </div>

        {/* Map Error Banner (if map fetch fails) */}
        {mapError && viewMode !== "table" && (
          <Alert
            variant="destructive"
            className="border-red-200 bg-red-50 text-red-900"
          >
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to load GIS defect markers</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-red-800">
              <span>{mapError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchMapTickets()}
                className="border-red-300 bg-white text-red-800 hover:bg-red-100"
              >
                Retry Map
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Split / Map Only / Table Only Grid */}
        <div
          className={cn(
            "grid gap-5",
            viewMode === "split" ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1",
          )}
        >
          {viewMode !== "table" && (
            <div className={cn(viewMode === "split" && "lg:col-span-5")}>
              {mapLoading && mapTickets.length === 0 ? (
                <Skeleton className="h-[460px] w-full rounded-xl lg:h-[580px]" />
              ) : (
                <CityDefectMap
                  tickets={mapTickets}
                  selectedTicketId={selectedTicket?.id ?? null}
                  onSelectTicket={(ticket) => setSelectedTicket(ticket)}
                />
              )}
            </div>
          )}

          {viewMode !== "map" && (
            <div className={cn(viewMode === "split" && "lg:col-span-7")}>
              <TicketQueueTable
                tickets={tableData?.items ?? []}
                total={tableData?.total ?? 0}
                page={tableData?.page ?? page}
                size={tableData?.size ?? PAGE_SIZE}
                totalPages={tableData?.total_pages ?? 1}
                loading={tableLoading}
                error={tableError}
                filters={filters}
                selectedTicketId={selectedTicket?.id ?? null}
                onFiltersChange={handleFiltersChange}
                onPageChange={(nextPage) => setPage(nextPage)}
                onSelectTicket={(ticket) => setSelectedTicket(ticket)}
                onRetry={() => void fetchTableTickets()}
              />
            </div>
          )}
        </div>
      </section>

      {/* Slide-Over Ticket Detail & Operational Update Drawer */}
      <TicketDetailDrawer
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onSelectTicket={(nextTicket) => setSelectedTicket(nextTicket)}
        onTicketUpdated={(updated) => {
          setSelectedTicket(updated);
          void handleRefreshAll();
        }}
        onTicketDeleted={() => {
          setSelectedTicket(null);
          void handleRefreshAll();
        }}
      />
    </div>
  );
}
