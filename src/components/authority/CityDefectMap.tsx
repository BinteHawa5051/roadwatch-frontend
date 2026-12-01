"use client";

import { useEffect, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { MapPin } from "lucide-react";
import type { DamageTicketResponse } from "@/types/api";

let cityMapInstanceSeq = 0;

export interface CityDefectMapProps {
  tickets: DamageTicketResponse[];
  selectedTicketId?: number | null;
  onSelectTicket: (ticket: DamageTicketResponse) => void;
}

const DEFAULT_CENTER: [number, number] = [33.635, 73.06];
const DEFAULT_ZOOM = 12;

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#EF4444",
  high: "#F97316",
  medium: "#F59E0B",
  low: "#64748B",
};

const LEGEND_ITEMS = [
  { label: "Critical", color: "#EF4444" },
  { label: "High", color: "#F97316" },
  { label: "Medium", color: "#F59E0B" },
  { label: "Low", color: "#64748B" },
] as const;

function getSeverityColor(severity: string): string {
  return SEVERITY_COLORS[severity.toLowerCase()] ?? "#64748B";
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function MapFocusSelected({
  tickets,
  selectedTicketId,
}: {
  tickets: DamageTicketResponse[];
  selectedTicketId?: number | null;
}) {
  const map = useMap();

  useEffect(() => {
    let active = true;
    let rafId: number | null = null;
    let observer: ResizeObserver | null = null;

    const safeInvalidate = () => {
      if (!active) return;
      try {
        const container = map.getContainer();
        if (container && container.isConnected) {
          map.invalidateSize({ animate: false });
        }
      } catch {
        // Ignore if map was disposed during rapid route navigation
      }
    };

    const scheduleInvalidate = () => {
      if (!active) return;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(() => {
        rafId = null;
        safeInvalidate();
      });
    };

    const timer = setTimeout(safeInvalidate, 150);

    try {
      const container = map.getContainer();
      if (container && typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => {
          scheduleInvalidate();
        });
        observer.observe(container);
      }
    } catch {
      // Ignore ResizeObserver setup failure if container is unavailable
    }

    window.addEventListener("resize", scheduleInvalidate);

    return () => {
      active = false;
      clearTimeout(timer);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      if (observer) {
        observer.disconnect();
      }
      window.removeEventListener("resize", scheduleInvalidate);
    };
  }, [map]);

  useEffect(() => {
    let cancelled = false;

    if (!selectedTicketId) return;
    const target = tickets.find((t) => t.id === selectedTicketId);
    if (!target || !isValidLatLng(target.latitude, target.longitude)) return;

    try {
      const container = map.getContainer();
      if (cancelled || !container || !container.isConnected) return;

      map.flyTo(
        [target.latitude, target.longitude],
        Math.max(map.getZoom(), 13),
        { duration: 0.45 },
      );
    } catch {
      // Ignore transient Leaflet errors if map is unmounting
    }

    return () => {
      cancelled = true;
      try {
        map.stop();
      } catch {
        // Map already disposed
      }
    };
  }, [selectedTicketId, tickets, map]);

  return null;
}

export function CityDefectMap({
  tickets,
  selectedTicketId,
  onSelectTicket,
}: CityDefectMapProps) {
  const [mountId, setMountId] = useState<number | null>(null);

  useEffect(() => {
    setMountId(++cityMapInstanceSeq);
    return () => {
      setMountId(null);
    };
  }, []);

  const validTickets = tickets.filter((ticket) =>
    isValidLatLng(ticket.latitude, ticket.longitude),
  );

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 text-slate-700" />
          <h3 className="text-sm font-semibold text-slate-900">
            City-Wide GIS Defect Map
          </h3>
        </div>
        <span className="font-mono text-xs text-slate-500">
          {validTickets.length} {validTickets.length === 1 ? "pin" : "pins"}
        </span>
      </div>

      <div className="relative z-0 min-h-[380px] flex-1 lg:min-h-[520px]">
        {mountId === null ? (
          <div className="h-full min-h-[380px] w-full bg-slate-100 lg:min-h-[520px]" />
        ) : (
          <MapContainer
            key={`city-defect-map-${mountId}`}
            center={DEFAULT_CENTER}
            zoom={DEFAULT_ZOOM}
            scrollWheelZoom
            className="h-full min-h-[380px] w-full lg:min-h-[520px]"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapFocusSelected
              tickets={validTickets}
              selectedTicketId={selectedTicketId}
            />

            {validTickets.map((ticket) => {
              const color = getSeverityColor(ticket.severity_level);
              const isSelected = ticket.id === selectedTicketId;

              return (
                <CircleMarker
                  key={ticket.id}
                  center={[ticket.latitude, ticket.longitude]}
                  radius={isSelected ? 12 : 8}
                  pathOptions={{
                    color: isSelected ? "#0F172A" : "#FFFFFF",
                    weight: isSelected ? 3 : 2,
                    fillColor: color,
                    fillOpacity: isSelected ? 0.95 : 0.85,
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-2 text-slate-900">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {ticket.ticket_code}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: color }}
                        >
                          {ticket.severity_level}
                        </span>
                      </div>

                      <div className="space-y-0.5 text-xs">
                        <p className="font-semibold text-slate-800">
                          {ticket.primary_class_code} —{" "}
                          {ticket.primary_class_name}
                        </p>
                        <p className="text-slate-600">
                          Status:{" "}
                          <span className="font-medium text-slate-800">
                            {ticket.status}
                          </span>
                        </p>
                        <p className="line-clamp-2 text-slate-600">
                          {ticket.road_name ||
                            `${ticket.latitude.toFixed(5)}, ${ticket.longitude.toFixed(5)}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectTicket(ticket)}
                        className="w-full rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800"
                      >
                        View Ticket Details
                      </button>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        )}
      </div>

      {/* Compact Severity Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Severity Legend</span>
        <div className="flex flex-wrap items-center gap-3">
          {LEGEND_ITEMS.map(({ label, color }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: color }}
              />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
