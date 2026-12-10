"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { useEffect } from "react";

export type MapPoint = { id: string; lat: number; lng: number; title: string; subtitle?: string; href?: string };

const pin = L.divIcon({
  className: "",
  html: `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg"><path d="M15 39s13-12.2 13-23A13 13 0 0 0 2 16c0 10.8 13 23 13 23Z" fill="#118743" stroke="#fff" stroke-width="2"/><circle cx="15" cy="15.5" r="5" fill="#CF2028"/></svg>`,
  iconSize: [30, 40],
  iconAnchor: [15, 39],
  popupAnchor: [0, -34],
});

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 11);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 11 });
  }, [map, points]);
  return null;
}

export default function MapInner({ points, height = 520 }: { points: MapPoint[]; height?: number }) {
  return (
    <MapContainer center={[-0.6, 37.5]} zoom={6} scrollWheelZoom={false} style={{ height, width: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={pin}>
          <Popup>
            <strong>{p.title}</strong>
            {p.subtitle && <div>{p.subtitle}</div>}
            {p.href && (
              <a href={p.href} style={{ color: "#118743", fontWeight: 700 }}>
                View profile →
              </a>
            )}
          </Popup>
        </Marker>
      ))}
      <FitBounds points={points} />
    </MapContainer>
  );
}
