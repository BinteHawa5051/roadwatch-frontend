"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DetectionItem } from "@/types/api";

export interface AnnotatedImageViewerProps {
  imageUrl: string;
  fallbackImageUrl?: string | null;
  detections?: DetectionItem[];
  alt?: string;
  className?: string;
}

export function AnnotatedImageViewer({
  imageUrl,
  fallbackImageUrl,
  detections = [],
  alt = "Road damage inspection image",
  className,
}: AnnotatedImageViewerProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [dimensions, setDimensions] = useState<{
    url: string;
    width: number;
    height: number;
  } | null>(null);
  const [failedPrimaryUrl, setFailedPrimaryUrl] = useState<string | null>(null);
  const [failedFallbackUrl, setFailedFallbackUrl] = useState<string | null>(
    null,
  );
  const [showBoxes, setShowBoxes] = useState(true);

  const primaryFailed = !imageUrl || failedPrimaryUrl === imageUrl;
  const canUseFallback =
    primaryFailed &&
    Boolean(fallbackImageUrl) &&
    failedFallbackUrl !== fallbackImageUrl;
  const activeSrc = !primaryFailed
    ? imageUrl
    : canUseFallback
      ? fallbackImageUrl!
      : "";
  const imageFailed = !activeSrc;
  const activeDims =
    dimensions && dimensions.url === activeSrc ? dimensions : null;

  useEffect(() => {
    const img = imgRef.current;
    if (
      img &&
      img.complete &&
      img.naturalWidth > 0 &&
      img.naturalHeight > 0 &&
      activeSrc
    ) {
      setDimensions({
        url: activeSrc,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    }
  }, [activeSrc]);

  const validDetections = detections.filter(
    (det) => Array.isArray(det.bbox) && det.bbox.length >= 4,
  );

  return (
    <div className={cn("space-y-2.5", className)}>
      {validDetections.length > 0 && !imageFailed && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600">
            {validDetections.length}{" "}
            {validDetections.length === 1 ? "defect" : "defects"} highlighted
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowBoxes((prev) => !prev)}
            className="h-8 gap-1.5 bg-white text-xs"
          >
            {showBoxes ? (
              <>
                <EyeOff className="size-3.5" />
                <span>Hide AI Boxes</span>
              </>
            ) : (
              <>
                <Eye className="size-3.5" />
                <span>Show AI Boxes</span>
              </>
            )}
          </Button>
        </div>
      )}

      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        {imageFailed ? (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-slate-500">
            <ImageOff className="size-6 text-slate-400" />
            <span className="text-xs font-medium">Image unavailable</span>
            <span className="text-[11px] text-slate-400">
              Media file could not be loaded from storage.
            </span>
          </div>
        ) : (
          <div className="relative w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={activeSrc}
              alt={alt}
              onLoad={(event) => {
                const target = event.currentTarget;
                if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                  setDimensions({
                    url: activeSrc,
                    width: target.naturalWidth,
                    height: target.naturalHeight,
                  });
                }
              }}
              onError={() => {
                if (!primaryFailed) {
                  setFailedPrimaryUrl(imageUrl);
                } else if (fallbackImageUrl) {
                  setFailedFallbackUrl(fallbackImageUrl);
                }
              }}
              className="block h-auto w-full"
            />

            {activeDims && showBoxes && validDetections.length > 0 && (
              <svg
                viewBox={`0 0 ${activeDims.width} ${activeDims.height}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-label="AI damage detection bounding boxes"
              >
                {validDetections.map((detection, index) => {
                  const [x1, y1, x2, y2] = detection.bbox;
                  const boxWidth = Math.max(0, x2 - x1);
                  const boxHeight = Math.max(0, y2 - y1);
                  const color = detection.severity_hex || "#EF4444";
                  const strokeWidth = Math.max(2, activeDims.width * 0.004);

                  const label = `${detection.code} ${detection.class_name} (${Math.round(
                    detection.confidence * 100,
                  )}%)`;
                  const fontSize = Math.max(
                    12,
                    Math.round(activeDims.width * 0.018),
                  );
                  const padX = fontSize * 0.45;
                  const pillHeight = fontSize * 1.55;
                  const pillWidth = Math.min(
                    activeDims.width,
                    label.length * fontSize * 0.58 + padX * 2,
                  );

                  const placeInside = y1 < Math.max(28, pillHeight + 4);
                  const pillY = placeInside ? y1 + 4 : y1 - pillHeight - 2;
                  const pillX = Math.max(
                    0,
                    Math.min(x1, activeDims.width - pillWidth),
                  );

                  return (
                    <g key={`${detection.code}-${index}`}>
                      <rect
                        x={x1}
                        y={y1}
                        width={boxWidth}
                        height={boxHeight}
                        fill={color}
                        fillOpacity={0.12}
                        stroke={color}
                        strokeWidth={strokeWidth}
                      />
                      <rect
                        x={pillX}
                        y={pillY}
                        width={pillWidth}
                        height={pillHeight}
                        rx={Math.max(3, fontSize * 0.25)}
                        fill={color}
                      />
                      <text
                        x={pillX + padX}
                        y={pillY + pillHeight * 0.72}
                        fill="#FFFFFF"
                        fontSize={fontSize}
                        fontWeight="600"
                        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
