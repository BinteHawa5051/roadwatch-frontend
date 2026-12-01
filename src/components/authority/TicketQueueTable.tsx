"use client";

import {
  AlertCircle,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  ListFilter,
  RotateCw,
  Search,
  Users,
} from "lucide-react";
import {
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/shared/StatusBadges";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  DamageTicketResponse,
  SeverityLevel,
  TicketStatus,
} from "@/types/api";

export interface TicketQueueFilters {
  search: string;
  status: TicketStatus | "ALL";
  severity_level: SeverityLevel | "ALL";
  class_code: string;
  sort_by: "priority_score" | "created_at" | "updated_at";
  sort_order: "asc" | "desc";
}

export const DEFAULT_TICKET_FILTERS: TicketQueueFilters = {
  search: "",
  status: "ALL",
  severity_level: "ALL",
  class_code: "ALL",
  sort_by: "priority_score",
  sort_order: "desc",
};

export interface TicketQueueTableProps {
  tickets: DamageTicketResponse[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  filters: TicketQueueFilters;
  selectedTicketId?: number | null;
  onFiltersChange: (nextFilters: TicketQueueFilters) => void;
  onPageChange: (newPage: number) => void;
  onSelectTicket: (ticket: DamageTicketResponse) => void;
  onRetry: () => void;
}

const STATUS_LABELS: Record<TicketStatus | "ALL", string> = {
  ALL: "All Statuses",
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  NEEDS_REVIEW: "Needs Review",
  RESOLVED: "Resolved",
};

const SEVERITY_LABELS: Record<SeverityLevel | "ALL", string> = {
  ALL: "All Severities",
  Critical: "Critical",
  High: "High",
  Medium: "Medium",
  Low: "Low",
};

const CLASS_CODE_LABELS: Record<string, string> = {
  ALL: "All Classes",
  D40: "D40 - Pothole",
  D20: "D20 - Alligator Crack",
  D10: "D10 - Transverse Crack",
  D00: "D00 - Longitudinal Crack",
};

const SORT_LABELS: Record<TicketQueueFilters["sort_by"], string> = {
  priority_score: "Priority Score",
  created_at: "Newest Reported",
  updated_at: "Recently Updated",
};

export function TicketQueueTable({
  tickets,
  total,
  page,
  totalPages,
  loading,
  error,
  filters,
  selectedTicketId,
  onFiltersChange,
  onPageChange,
  onSelectTicket,
  onRetry,
}: TicketQueueTableProps) {
  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.status !== "ALL" ||
    filters.severity_level !== "ALL" ||
    filters.class_code !== "ALL" ||
    filters.sort_by !== "priority_score" ||
    filters.sort_order !== "desc";

  function handleResetFilters() {
    onFiltersChange({ ...DEFAULT_TICKET_FILTERS });
  }

  const safeTotalPages = Math.max(1, totalPages);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Header + Filter & Sort Toolbar */}
      <div className="space-y-3 border-b border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListFilter className="size-4 text-slate-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              Prioritized Repair Queue
            </h3>
            <Badge
              variant="outline"
              className="border-slate-200 bg-slate-100 font-mono text-[11px] text-slate-700"
            >
              {total}
            </Badge>
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-7 gap-1 px-2 text-xs text-slate-600 hover:text-slate-900"
            >
              <FilterX className="size-3.5" />
              <span>Clear</span>
            </Button>
          )}
        </div>

        {/* Search + Filter Controls */}
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-12">
          {/* Search Input */}
          <div className="relative sm:col-span-2 xl:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={filters.search}
              onChange={(e) =>
                onFiltersChange({ ...filters, search: e.target.value })
              }
              placeholder="Search code, road, or reporter..."
              aria-label="Search tickets"
              className="h-8 bg-white pl-8 text-xs"
            />
          </div>

          {/* Status Select */}
          <div className="xl:col-span-2">
            <Select
              value={filters.status}
              onValueChange={(value) => {
                if (
                  value === "ALL" ||
                  value === "PENDING" ||
                  value === "IN_PROGRESS" ||
                  value === "NEEDS_REVIEW" ||
                  value === "RESOLVED"
                ) {
                  onFiltersChange({ ...filters, status: value });
                }
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="h-8 w-full bg-white text-xs"
              >
                <SelectValue>{STATUS_LABELS[filters.status]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="NEEDS_REVIEW">Needs Review</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Severity Select */}
          <div className="xl:col-span-2">
            <Select
              value={filters.severity_level}
              onValueChange={(value) => {
                if (
                  value === "ALL" ||
                  value === "Critical" ||
                  value === "High" ||
                  value === "Medium" ||
                  value === "Low"
                ) {
                  onFiltersChange({ ...filters, severity_level: value });
                }
              }}
            >
              <SelectTrigger
                aria-label="Filter by severity"
                className="h-8 w-full bg-white text-xs"
              >
                <SelectValue>
                  {SEVERITY_LABELS[filters.severity_level]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Severities</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Class Code Select */}
          <div className="xl:col-span-2">
            <Select
              value={filters.class_code}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  onFiltersChange({ ...filters, class_code: value });
                }
              }}
            >
              <SelectTrigger
                aria-label="Filter by damage class"
                className="h-8 w-full bg-white text-xs"
              >
                <SelectValue>
                  {CLASS_CODE_LABELS[filters.class_code] ?? filters.class_code}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Classes</SelectItem>
                <SelectItem value="D40">D40 - Pothole</SelectItem>
                <SelectItem value="D20">D20 - Alligator Crack</SelectItem>
                <SelectItem value="D10">D10 - Transverse Crack</SelectItem>
                <SelectItem value="D00">D00 - Longitudinal Crack</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sort Select + Order Toggle */}
          <div className="flex items-center gap-1 sm:col-span-2 xl:col-span-2">
            <Select
              value={filters.sort_by}
              onValueChange={(value) => {
                if (
                  value === "priority_score" ||
                  value === "created_at" ||
                  value === "updated_at"
                ) {
                  onFiltersChange({ ...filters, sort_by: value });
                }
              }}
            >
              <SelectTrigger
                aria-label="Sort tickets"
                className="h-8 w-full bg-white text-xs"
              >
                <SelectValue>{SORT_LABELS[filters.sort_by]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="priority_score">Priority Score</SelectItem>
                <SelectItem value="created_at">Newest Reported</SelectItem>
                <SelectItem value="updated_at">Recently Updated</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  sort_order: filters.sort_order === "desc" ? "asc" : "desc",
                })
              }
              title={`Sort order: ${filters.sort_order.toUpperCase()} (click to toggle)`}
              aria-label="Toggle sort direction"
              className="h-8 w-8 shrink-0 bg-white"
            >
              <ArrowDownUp className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Body Area: Loading / Error / Empty / Table */}
      <div className="flex-1">
        {loading ? (
          <div className="space-y-2.5 p-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-2.5"
              >
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="hidden h-4 w-40 sm:block" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-7 w-16 rounded-md" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-4">
            <Alert
              variant="destructive"
              className="border-red-200 bg-red-50 text-red-900"
            >
              <AlertCircle className="size-4" />
              <AlertTitle>Unable to load repair queue</AlertTitle>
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
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-14 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Search className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                No tickets match the current filters
              </p>
              <p className="text-xs text-slate-500">
                Try broadening your search query or clearing active filter
                selections.
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="gap-1.5 bg-white"
              >
                <FilterX className="size-3.5" />
                <span>Reset Filters</span>
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-slate-50/80">
              <TableRow className="hover:bg-slate-50/80">
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Ticket Code
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Damage Class
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Location
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Severity
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Priority
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Reports
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold text-slate-600">
                  Status
                </TableHead>
                <TableHead className="px-3 text-right text-xs font-semibold text-slate-600">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((ticket) => {
                const isSelected = ticket.id === selectedTicketId;
                return (
                  <TableRow
                    key={ticket.id}
                    data-state={isSelected ? "selected" : undefined}
                    onClick={() => onSelectTicket(ticket)}
                    className={cn(
                      "cursor-pointer",
                      isSelected && "bg-slate-100/90 hover:bg-slate-100",
                    )}
                  >
                    <TableCell className="px-3 font-mono text-xs font-semibold text-slate-900">
                      {ticket.ticket_code}
                    </TableCell>

                    <TableCell className="px-3">
                      <div className="flex flex-col">
                        <span className="font-mono text-[11px] font-semibold text-slate-600">
                          {ticket.primary_class_code}
                        </span>
                        <span className="text-xs font-medium text-slate-900">
                          {ticket.primary_class_name}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="max-w-[200px] px-3">
                      <span
                        className="block truncate text-xs text-slate-700"
                        title={
                          ticket.road_name ||
                          `${ticket.latitude.toFixed(5)}, ${ticket.longitude.toFixed(5)}`
                        }
                      >
                        {ticket.road_name ||
                          `${ticket.latitude.toFixed(5)}, ${ticket.longitude.toFixed(5)}`}
                      </span>
                    </TableCell>

                    <TableCell className="px-3">
                      <SeverityBadge severity={ticket.severity_level} />
                    </TableCell>

                    <TableCell className="px-3">
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={ticket.priority} />
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {ticket.priority_score.toFixed(1)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-3">
                      {ticket.report_count > 1 ? (
                        <Badge
                          variant="outline"
                          className="gap-1 border-blue-200 bg-blue-50 font-mono text-[11px] text-blue-800"
                        >
                          <Users className="size-3" />
                          <span>{ticket.report_count}</span>
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-600"
                        >
                          {ticket.report_count}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-3">
                      <StatusBadge status={ticket.status} />
                    </TableCell>

                    <TableCell className="px-3 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTicket(ticket);
                        }}
                        className="h-7 gap-1 bg-white px-2.5 text-xs"
                      >
                        <Eye className="size-3" />
                        <span>Inspect</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 sm:flex-row">
        <span>
          Showing page{" "}
          <span className="font-mono font-semibold text-slate-900">{page}</span>{" "}
          of{" "}
          <span className="font-mono font-semibold text-slate-900">
            {safeTotalPages}
          </span>{" "}
          (
          <span className="font-mono font-semibold text-slate-900">
            {total}
          </span>{" "}
          total {total === 1 ? "ticket" : "tickets"})
        </span>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-8 gap-1 bg-white text-xs"
          >
            <ChevronLeft className="size-3.5" />
            <span>Previous</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || page >= safeTotalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-8 gap-1 bg-white text-xs"
          >
            <span>Next</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
