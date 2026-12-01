"use client";

export type TicketMediaKind = "before" | "after";

const MAX_WIDTH = 960;
const JPEG_QUALITY = 0.82;

function getStorageKey(ticketCode: string, kind: TicketMediaKind): string {
  return `rw_media_${ticketCode}_${kind}`;
}

function compressFileToJpegDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      resolve(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;
        if (naturalWidth <= 0 || naturalHeight <= 0) {
          cleanup();
          resolve(null);
          return;
        }

        const scale = naturalWidth > MAX_WIDTH ? MAX_WIDTH / naturalWidth : 1;
        const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          cleanup();
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        cleanup();
        resolve(dataUrl);
      } catch {
        cleanup();
        resolve(null);
      }
    };

    img.onerror = () => {
      cleanup();
      resolve(null);
    };

    img.src = objectUrl;
  });
}

export async function cacheTicketMedia(
  ticketCode: string,
  kind: TicketMediaKind,
  file: File,
): Promise<void> {
  if (typeof window === "undefined" || !ticketCode) {
    return;
  }

  try {
    const dataUrl = await compressFileToJpegDataUrl(file);
    if (!dataUrl) {
      return;
    }
    window.sessionStorage.setItem(getStorageKey(ticketCode, kind), dataUrl);
  } catch {
    // Ignore sessionStorage quota or privacy-mode errors gracefully
  }
}

export function getCachedTicketMedia(
  ticketCode: string,
  kind: TicketMediaKind,
): string | null {
  if (typeof window === "undefined" || !ticketCode) {
    return null;
  }

  try {
    return window.sessionStorage.getItem(getStorageKey(ticketCode, kind));
  } catch {
    return null;
  }
}
