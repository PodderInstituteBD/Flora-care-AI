import { useEffect, useRef, useState } from "react";
import type { GeoCoords } from "@/hooks/use-geolocation";
import { Skeleton } from "@/components/ui/skeleton";

interface LocationMapProps {
  coords: GeoCoords;
  onLocationChange: (lat: number, lon: number) => void;
  height?: number;
}

// Load Leaflet CSS + JS from CDN once
function loadLeaflet(): Promise<any> {
  return new Promise((resolve, reject) => {
    if ((window as any).L) {
      resolve((window as any).L);
      return;
    }

    // CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // JS
    if (!document.getElementById("leaflet-js")) {
      const script = document.createElement("script");
      script.id = "leaflet-js";
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = () => resolve((window as any).L);
      script.onerror = reject;
      document.head.appendChild(script);
    } else {
      // Script tag exists but L might not be ready yet — poll
      const poll = setInterval(() => {
        if ((window as any).L) {
          clearInterval(poll);
          resolve((window as any).L);
        }
      }, 50);
    }
  });
}

export function LocationMap({ coords, onLocationChange, height = 300 }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [ready, setReady] = useState(false);

  // Initialise map after Leaflet CDN loads
  useEffect(() => {
    let cancelled = false;

    loadLeaflet().then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;

      // Fix default marker icon paths
      (L.Icon.Default.prototype as any)._getIconUrl = undefined;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current, {
        center: [coords.lat, coords.lon],
        zoom: 10,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // Custom green plant marker
      const plantIcon = L.divIcon({
        html: `<div style="background:linear-gradient(135deg,#22c55e,#15803d);width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 4px 14px rgba(34,197,94,0.55);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);font-size:15px;line-height:1">🌿</span></div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        className: "",
      });

      const marker = L.marker([coords.lat, coords.lon], { icon: plantIcon, draggable: true })
        .addTo(map)
        .bindPopup(`<strong>📍 Your Location</strong><br/><small>${coords.lat.toFixed(4)}°, ${coords.lon.toFixed(4)}°</small>`);

      // Click map → move marker + fire callback
      map.on("click", (e: any) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng])
          .getPopup()?.setContent(`<strong>📍 Selected</strong><br/><small>${lat.toFixed(4)}°, ${lng.toFixed(4)}°</small>`);
        onLocationChange(lat, lng);
      });

      // Drag marker → fire callback
      marker.on("dragend", () => {
        const { lat, lng } = marker.getLatLng();
        onLocationChange(lat, lng);
      });

      mapRef.current = map;
      markerRef.current = marker;
      setReady(true);
    }).catch((err) => {
      console.error("Leaflet failed to load from CDN:", err);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pan + move marker when coords prop changes externally
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([coords.lat, coords.lon]);
    mapRef.current.setView([coords.lat, coords.lon], 10, { animate: true });
  }, [coords.lat, coords.lon]);

  return (
    <div style={{ position: "relative", height, borderRadius: "1rem", overflow: "hidden" }}>
      {!ready && <Skeleton className="absolute inset-0 rounded-2xl" />}
      <div
        ref={containerRef}
        style={{ height: "100%", width: "100%", zIndex: 0 }}
        data-testid="map-container"
      />
    </div>
  );
}
