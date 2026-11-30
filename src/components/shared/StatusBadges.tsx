import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  RepairPriority,
  SeverityLevel,
  TicketStatus,
} from "@/types/api";

interface StatusBadgeProps {
  status: TicketStatus | string;
  className?: string;
}

const STATUS_CONFIG: Record<
  TicketStatus,
  {
    label: string;
    classes: string;
    Icon: typeof Clock;
  }
> = {
  PENDING: {
    label: "Pending",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
    Icon: Clock,
  },
  IN_PROGRESS: {
    label: "In Progress",
    classes: "border-blue-200 bg-blue-50 text-blue-800",
    Icon: Wrench,
  },
  NEEDS_REVIEW: {
    label: "Needs Review",
    classes: "border-purple-200 bg-purple-50 text-purple-800",
    Icon: AlertCircle,
  },
  RESOLVED: {
    label: "Resolved",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status?.toUpperCase() as TicketStatus;
  const config = STATUS_CONFIG[normalized];

  if (!config) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "gap-1.5 border-slate-200 bg-slate-100 text-slate-700",
          className,
        )}
      >
        <HelpCircle className="size-3" />
        <span>{status || "Unknown"}</span>
      </Badge>
    );
  }

  const { label, classes, Icon } = config;
  return (
    <Badge variant="outline" className={cn("gap-1.5", classes, className)}>
      <Icon className="size-3" />
      <span>{label}</span>
    </Badge>
  );
}

interface SeverityBadgeProps {
  severity: SeverityLevel | string;
  className?: string;
}

const SEVERITY_CONFIG: Record<
  Lowercase<SeverityLevel>,
  {
    label: SeverityLevel;
    classes: string;
  }
> = {
  low: {
    label: "Low",
    classes: "border-slate-200 bg-slate-100 text-slate-700",
  },
  medium: {
    label: "Medium",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
  },
  high: {
    label: "High",
    classes: "border-orange-200 bg-orange-50 text-orange-800",
  },
  critical: {
    label: "Critical",
    classes: "border-red-200 bg-red-50 text-red-800",
  },
};

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const normalized = severity?.toLowerCase() as Lowercase<SeverityLevel>;
  const config = SEVERITY_CONFIG[normalized];

  if (!config) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "border-slate-200 bg-slate-100 text-slate-700",
          className,
        )}
      >
        {severity || "Unknown"}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn(config.classes, className)}>
      {config.label}
    </Badge>
  );
}

interface PriorityBadgeProps {
  priority: RepairPriority | string;
  className?: string;
}

const PRIORITY_CONFIG: Record<
  RepairPriority,
  {
    label: string;
    classes: string;
  }
> = {
  LOW: {
    label: "LOW",
    classes: "border-slate-200 bg-slate-100 text-slate-700",
  },
  MEDIUM: {
    label: "MEDIUM",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
  },
  HIGH: {
    label: "HIGH",
    classes: "border-orange-200 bg-orange-50 text-orange-800",
  },
  CRITICAL: {
    label: "CRITICAL",
    classes: "border-red-200 bg-red-50 text-red-800",
  },
};

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const normalized = priority?.toUpperCase() as RepairPriority;
  const config = PRIORITY_CONFIG[normalized];

  if (!config) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "border-slate-200 bg-slate-100 text-slate-700",
          className,
        )}
      >
        {priority || "Unknown"}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className={cn("font-mono text-[11px]", config.classes, className)}
    >
      {config.label}
    </Badge>
  );
}
