"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarClock,
  Camera,
  CheckCircle2,
  ImageOff,
  Loader2,
  MapPin,
  Save,
  ShieldAlert,
  Trash2,
  User,
  Users,
  Zap,
} from "lucide-react";
import { AnnotatedImageViewer } from "@/components/shared/AnnotatedImageViewer";
import {
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/shared/StatusBadges";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ApiError,
  deleteTicket,
  getTicket,
  resolveMediaUrl,
  updateTicket,
  updateTicketPriority,
} from "@/lib/api";
import type {
  DamageTicketResponse,
  RepairPriority,
  TicketStatus,
  TicketUpdate,
} from "@/types/api";

export interface TicketDetailDrawerProps {
  ticket: DamageTicketResponse | null;
  onClose: () => void;
  onTicketUpdated: (updated: DamageTicketResponse) => void;
  onTicketDeleted: (deletedId: number) => void;
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  NEEDS_REVIEW: "Needs Review",
  RESOLVED: "Resolved",
};

const PRIORITY_LABELS: Record<RepairPriority, string> = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
};

function normalizeStatus(value: string): TicketStatus {
  const upper = value.toUpperCase();
  if (
    upper === "PENDING" ||
    upper === "IN_PROGRESS" ||
    upper === "NEEDS_REVIEW" ||
    upper === "RESOLVED"
  ) {
    return upper;
  }
  return "PENDING";
}

function normalizePriority(value: string): RepairPriority {
  const upper = value.toUpperCase();
  if (
    upper === "LOW" ||
    upper === "MEDIUM" ||
    upper === "HIGH" ||
    upper === "CRITICAL"
  ) {
    return upper;
  }
  return "MEDIUM";
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.detail;
  if (err instanceof Error) return err.message;
  return fallback;
}

function AfterRepairImagePreview({
  url,
  alt,
}: {
  url: string | null;
  alt: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !url || failedUrl === url;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700">
        After-Repair Image
      </div>
      <div className="relative flex aspect-video w-full items-center justify-center bg-slate-100">
        {!failed && url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={alt}
            onError={() => setFailedUrl(url)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 text-center text-slate-500">
            <ImageOff className="size-5 text-slate-400" />
            <span className="text-xs font-medium">After-repair image unavailable</span>
            <span className="text-[11px] text-slate-400">
              Media file could not be loaded from storage.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function TicketDetailDrawer({
  ticket,
  onClose,
  onTicketUpdated,
  onTicketDeleted,
}: TicketDetailDrawerProps) {
  const [detailTicket, setDetailTicket] =
    useState<DamageTicketResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Operational update form state
  const [status, setStatus] = useState<TicketStatus>("PENDING");
  const [priority, setPriority] = useState<RepairPriority>("MEDIUM");
  const [assignedTo, setAssignedTo] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [repairNotes, setRepairNotes] = useState("");

  // Save / Priority override / Delete state
  const [saving, setSaving] = useState(false);
  const [applyingPriority, setApplyingPriority] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeTicket =
    detailTicket && ticket && detailTicket.id === ticket.id
      ? detailTicket
      : ticket;

  // Fetch full ticket details on open so detections_json and reports[] are loaded
  useEffect(() => {
    if (!ticket) {
      setDetailTicket(null);
      setSaveSuccess(null);
      setSaveError(null);
      setDeleteError(null);
      setDeleteDialogOpen(false);
      return;
    }

    let cancelled = false;
    setLoadingDetail(true);
    setSaveSuccess(null);
    setSaveError(null);
    setDeleteError(null);

    async function fetchFullTicket(ticketId: number) {
      try {
        const full = await getTicket(ticketId);
        if (!cancelled) {
          setDetailTicket(full);
        }
      } catch {
        // Keep the passed summary ticket visible if background refresh fails
      } finally {
        if (!cancelled) {
          setLoadingDetail(false);
        }
      }
    }

    void fetchFullTicket(ticket.id);

    return () => {
      cancelled = true;
    };
  }, [ticket]);

  // Sync operational form fields whenever activeTicket changes
  useEffect(() => {
    if (!activeTicket) return;
    setStatus(normalizeStatus(activeTicket.status));
    setPriority(normalizePriority(activeTicket.priority));
    setAssignedTo(activeTicket.assigned_to ?? "");
    setEstimatedCost(
      activeTicket.estimated_cost !== null &&
        activeTicket.estimated_cost !== undefined
        ? String(activeTicket.estimated_cost)
        : "",
    );
    setRepairNotes(activeTicket.repair_notes ?? "");
  }, [activeTicket]);

  async function handleSaveUpdates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeTicket) return;

    setSaving(true);
    setSaveSuccess(null);
    setSaveError(null);

    const trimmedCost = estimatedCost.trim();
    let parsedCost: number | null = null;
    if (trimmedCost.length > 0) {
      const num = Number(trimmedCost);
      if (Number.isNaN(num) || num < 0) {
        setSaving(false);
        setSaveError("Estimated cost must be a valid non-negative number.");
        return;
      }
      parsedCost = num;
    }

    const payload: TicketUpdate = {
      status,
      priority,
      assigned_to: assignedTo.trim() || null,
      estimated_cost: parsedCost,
      repair_notes: repairNotes.trim() || null,
    };

    try {
      const updated = await updateTicket(activeTicket.id, payload);
      setDetailTicket(updated);
      setSaveSuccess("Ticket updated successfully");
      onTicketUpdated(updated);
    } catch (err) {
      setSaveError(getErrorMessage(err, "Failed to save operational updates."));
    } finally {
      setSaving(false);
    }
  }

  async function handlePriorityOverride() {
    if (!activeTicket) return;

    setApplyingPriority(true);
    setSaveSuccess(null);
    setSaveError(null);

    try {
      const updated = await updateTicketPriority(activeTicket.id, {
        priority,
        repair_notes: repairNotes.trim() || null,
      });
      setDetailTicket(updated);
      setSaveSuccess("Priority override applied successfully");
      onTicketUpdated(updated);
    } catch (err) {
      setSaveError(getErrorMessage(err, "Failed to apply priority override."));
    } finally {
      setApplyingPriority(false);
    }
  }

  async function handleConfirmDelete() {
    if (!activeTicket) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      const deletedId = activeTicket.id;
      await deleteTicket(deletedId);
      setDeleteDialogOpen(false);
      onClose();
      onTicketDeleted(deletedId);
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Failed to delete ticket."));
    } finally {
      setDeleting(false);
    }
  }

  const beforeUrl = activeTicket
    ? resolveMediaUrl(activeTicket.before_image_url) || ""
    : "";
  const afterUrl = activeTicket?.after_image_url
    ? resolveMediaUrl(activeTicket.after_image_url)
    : null;

  return (
    <>
      <Sheet
        open={Boolean(ticket)}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto bg-slate-50 p-0 sm:max-w-xl md:max-w-2xl"
        >
          {activeTicket && (
            <div className="flex flex-col">
              {/* 1. Drawer Header */}
              <SheetHeader className="sticky top-0 z-10 border-b border-slate-200 bg-white px-5 py-4 pr-12">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="font-mono text-lg font-bold text-slate-900">
                    {activeTicket.ticket_code}
                  </SheetTitle>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                    #{activeTicket.id}
                  </span>
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    Score {activeTicket.priority_score.toFixed(1)}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={activeTicket.status} />
                  <SeverityBadge severity={activeTicket.severity_level} />
                  <PriorityBadge priority={activeTicket.priority} />
                </div>

                <SheetDescription className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                  <span>
                    {activeTicket.road_name ? (
                      <>
                        <span className="font-medium text-slate-800">
                          {activeTicket.road_name}
                        </span>{" "}
                        <span className="font-mono text-[11px] text-slate-500">
                          ({activeTicket.latitude.toFixed(5)},{" "}
                          {activeTicket.longitude.toFixed(5)})
                        </span>
                      </>
                    ) : (
                      <span className="font-mono">
                        {activeTicket.latitude.toFixed(6)},{" "}
                        {activeTicket.longitude.toFixed(6)}
                      </span>
                    )}
                  </span>
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-6 p-5">
                {/* 2. AI Detection Visuals & Before/After Media */}
                <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      AI Detection Visuals &amp; Inspection Media
                    </h3>
                    <span className="font-mono text-xs text-slate-500">
                      {activeTicket.primary_class_code} —{" "}
                      {activeTicket.primary_class_name}
                    </span>
                  </div>

                  <AnnotatedImageViewer
                    imageUrl={beforeUrl}
                    detections={activeTicket.detections_json}
                    alt={`AI annotated inspection image for ${activeTicket.ticket_code}`}
                  />

                  {afterUrl && (
                    <AfterRepairImagePreview
                      url={afterUrl}
                      alt={`After-repair image for ${activeTicket.ticket_code}`}
                    />
                  )}
                </section>

                {/* 3. Linked Community & CCTV Reports */}
                <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="size-4 text-slate-600" />
                      <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        Linked Reports
                      </h3>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-slate-200 bg-slate-100 font-mono text-[11px] text-slate-700"
                    >
                      {activeTicket.report_count}{" "}
                      {activeTicket.report_count === 1 ? "report" : "reports"}
                    </Badge>
                  </div>

                  {loadingDetail && !activeTicket.reports ? (
                    <div className="flex items-center gap-2 py-3 text-xs text-slate-500">
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Loading linked reports...</span>
                    </div>
                  ) : activeTicket.reports &&
                    activeTicket.reports.length > 0 ? (
                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {activeTicket.reports.map((report) => {
                        const isCctv =
                          report.source_type.toUpperCase() === "CCTV";
                        return (
                          <li
                            key={report.id}
                            className="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className={
                                  isCctv
                                    ? "gap-1 border-indigo-200 bg-indigo-50 text-[10px] text-indigo-800"
                                    : "gap-1 border-blue-200 bg-blue-50 text-[10px] text-blue-800"
                                }
                              >
                                {isCctv ? (
                                  <Camera className="size-3" />
                                ) : (
                                  <User className="size-3" />
                                )}
                                <span>{report.source_type}</span>
                              </Badge>
                              <span className="text-xs font-medium text-slate-900">
                                {report.reporter_name || "Anonymous"}
                              </span>
                            </div>
                            <span className="flex items-center gap-1 text-[11px] text-slate-500">
                              <CalendarClock className="size-3" />
                              {formatTimestamp(report.created_at)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No individual report records returned for this ticket.
                    </p>
                  )}
                </section>

                {/* 4. Operational Update Form */}
                <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div>
                    <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      Operational Updates
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Update repair workflow status, override priority, assign
                      crews, and log cost estimates.
                    </p>
                  </div>

                  {saveSuccess && (
                    <Alert className="border-emerald-200 bg-emerald-50 text-emerald-950">
                      <CheckCircle2 className="size-4 text-emerald-700" />
                      <AlertTitle>Saved</AlertTitle>
                      <AlertDescription className="text-emerald-900">
                        {saveSuccess}
                      </AlertDescription>
                    </Alert>
                  )}

                  {saveError && (
                    <Alert
                      variant="destructive"
                      className="border-red-200 bg-red-50 text-red-900"
                    >
                      <AlertCircle className="size-4" />
                      <AlertTitle>Update failed</AlertTitle>
                      <AlertDescription className="text-red-800">
                        {saveError}
                      </AlertDescription>
                    </Alert>
                  )}

                  <form onSubmit={handleSaveUpdates} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="drawer-status">Status</Label>
                        <Select
                          value={status}
                          onValueChange={(value) => {
                            if (
                              value === "PENDING" ||
                              value === "IN_PROGRESS" ||
                              value === "NEEDS_REVIEW" ||
                              value === "RESOLVED"
                            ) {
                              setStatus(value);
                            }
                          }}
                        >
                          <SelectTrigger
                            id="drawer-status"
                            className="h-9 w-full bg-white text-sm"
                          >
                            <SelectValue>{STATUS_LABELS[status]}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="IN_PROGRESS">
                              In Progress
                            </SelectItem>
                            <SelectItem value="NEEDS_REVIEW">
                              Needs Review
                            </SelectItem>
                            <SelectItem value="RESOLVED">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="drawer-priority">Priority</Label>
                        <Select
                          value={priority}
                          onValueChange={(value) => {
                            if (
                              value === "LOW" ||
                              value === "MEDIUM" ||
                              value === "HIGH" ||
                              value === "CRITICAL"
                            ) {
                              setPriority(value);
                            }
                          }}
                        >
                          <SelectTrigger
                            id="drawer-priority"
                            className="h-9 w-full bg-white text-sm"
                          >
                            <SelectValue>
                              {PRIORITY_LABELS[priority]}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="LOW">LOW</SelectItem>
                            <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                            <SelectItem value="HIGH">HIGH</SelectItem>
                            <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="drawer-assigned">Assigned Crew</Label>
                        <Input
                          id="drawer-assigned"
                          type="text"
                          value={assignedTo}
                          onChange={(e) => setAssignedTo(e.target.value)}
                          placeholder="e.g. Zone-2 Pothole Crew"
                          className="h-9 bg-white text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="drawer-cost">Estimated Cost</Label>
                        <Input
                          id="drawer-cost"
                          type="number"
                          step="any"
                          min="0"
                          value={estimatedCost}
                          onChange={(e) => setEstimatedCost(e.target.value)}
                          placeholder="e.g. 25000"
                          className="h-9 bg-white font-mono text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="drawer-notes">Repair Notes</Label>
                      <textarea
                        id="drawer-notes"
                        rows={3}
                        value={repairNotes}
                        onChange={(e) => setRepairNotes(e.target.value)}
                        placeholder="Add field inspection findings, crew instructions, or repair remarks..."
                        className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      />
                    </div>

                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                      <Button
                        type="submit"
                        disabled={saving || applyingPriority}
                        className="h-9 gap-1.5"
                      >
                        {saving ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <Save className="size-3.5" />
                            <span>Save Operational Updates</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        disabled={saving || applyingPriority}
                        onClick={() => void handlePriorityOverride()}
                        className="h-9 gap-1.5 bg-white"
                      >
                        {applyingPriority ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Applying...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="size-3.5" />
                            <span>Apply Priority Override</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </section>

                {/* 5. Danger Zone — Delete Ticket */}
                <section className="space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-4">
                  <div className="flex items-center gap-2 text-red-900">
                    <ShieldAlert className="size-4 text-red-600" />
                    <h3 className="text-xs font-semibold tracking-wider uppercase">
                      Danger Zone
                    </h3>
                  </div>
                  <p className="text-xs text-red-800">
                    Permanently delete ticket{" "}
                    <span className="font-mono font-semibold">
                      {activeTicket.ticket_code}
                    </span>{" "}
                    and its linked records from the database. This action cannot
                    be undone.
                  </p>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteDialogOpen(true);
                    }}
                    className="gap-1.5 border border-red-200 bg-red-600 text-white hover:bg-red-700"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Delete Ticket</span>
                  </Button>
                </section>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Permanent Delete Confirmation Modal */}
      <Dialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!deleting) setDeleteDialogOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              Delete Ticket{" "}
              <span className="font-mono">{activeTicket?.ticket_code}</span>?
            </DialogTitle>
            <DialogDescription>
              This action is permanent and will remove ticket{" "}
              <span className="font-mono font-semibold text-slate-700">
                #{activeTicket?.id}
              </span>{" "}
              from the repair queue, GIS map, and analytics summary.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <Alert
              variant="destructive"
              className="border-red-200 bg-red-50 text-red-900"
            >
              <AlertCircle className="size-4" />
              <AlertTitle>Delete failed</AlertTitle>
              <AlertDescription className="text-red-800">
                {deleteError}
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteDialogOpen(false)}
              className="bg-white"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="gap-1.5 bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>Confirm Permanent Delete</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
