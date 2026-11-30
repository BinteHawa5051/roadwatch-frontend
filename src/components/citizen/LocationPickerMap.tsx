"use client";

import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

export const DEFAULT_CENTER = {
  latitude: 33.6007,
  longitude: 73.0679,
  zoom: 13,
} as const;

const defaultMarkerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = defaultMarkerIcon;

export interface LocationPickerMapProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
}

function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function MapClickHandler({
  onChange,
}: {
  onChange: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(event) {
      const nextLat = Number(event.latlng.lat.toFixed(6));
      const nextLng = Number(event.latlng.lng.toFixed(6));
      onChange(nextLat, nextLng);
    },
  });
  return null;
}

function MapViewUpdater({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!isValidCoordinate(latitude, longitude)) {
      return;
    }

    const currentCenter = map.getCenter();
    const latDiff = Math.abs(currentCenter.lat - latitude);
    const lngDiff = Math.abs(currentCenter.lng - longitude);

    if (latDiff > 0.00001 || lngDiff > 0.00001) {
      map.flyTo([latitude, longitude], map.getZoom(), {
        duration: 0.45,
      });
    }
  }, [latitude, longitude, map]);

  return null;
}

export function LocationPickerMap({
  latitude,
  longitude,
  onChange,
}: LocationPickerMapProps) {
  const safeLat = isValidCoordinate(latitude, longitude)
    ? latitude
    : DEFAULT_CENTER.latitude;
  const safeLng = isValidCoordinate(latitude, longitude)
    ? longitude
    : DEFAULT_CENTER.longitude;

  return (
    <div className="relative z-0 overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={[safeLat, safeLng]}
        zoom={DEFAULT_CENTER.zoom}
        scrollWheelZoom
        className="h-64 w-full sm:h-72"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onChange={onChange} />
        <MapViewUpdater latitude={safeLat} longitude={safeLng} />
        <Marker position={[safeLat, safeLng]} icon={defaultMarkerIcon} />
      </MapContainer>
    </div>
  );
}
