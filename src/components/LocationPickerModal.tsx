"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react";
import { CITIES, type City } from "@/lib/types";

interface LocationPickerModalProps {
  currentCity: string;
  currentAddress: string;
  onClose: () => void;
  onConfirm: (selection: { city: City; address: string; label: string }) => Promise<void> | void;
}

interface HubCoord {
  city: City;
  lat: number;
  lng: number;
  live: boolean;
}

const HUBS: HubCoord[] = [
  { city: "Bengaluru", lat: 12.9716, lng: 77.5946, live: true },
  { city: "Mumbai", lat: 19.076, lng: 72.8777, live: true },
  { city: "Delhi", lat: 28.6139, lng: 77.209, live: true },
  { city: "Hyderabad", lat: 17.385, lng: 78.4867, live: true },
  { city: "Pune", lat: 18.5204, lng: 73.8567, live: true },
  { city: "Chennai", lat: 13.0827, lng: 80.2707, live: true },
];

const ALL_INDIA_CITIES = [
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Delhi", lat: 28.6139, lng: 77.209 },
  { name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
  { name: "Lucknow", lat: 26.8467, lng: 80.9462 },
  { name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
  { name: "Kochi", lat: 9.9312, lng: 76.2673 },
  { name: "Indore", lat: 22.7196, lng: 75.8577 },
  { name: "Goa", lat: 15.2993, lng: 74.124 },
  { name: "Surat", lat: 21.1702, lng: 72.8311 },
  { name: "Noida", lat: 28.5355, lng: 77.391 },
  { name: "Gurugram", lat: 28.4595, lng: 77.0266 },
  { name: "Bhopal", lat: 23.2599, lng: 77.4126 },
  { name: "Patna", lat: 25.5941, lng: 85.1376 },
  { name: "Nagpur", lat: 21.1458, lng: 79.0882 },
];

function findNearestHub(lat: number, lng: number): City {
  let best: City = "Bengaluru";
  let bestDist = Infinity;
  for (const h of HUBS) {
    const d = Math.hypot(h.lat - lat, h.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      best = h.city;
    }
  }
  return best;
}

// Slippy Web Mercator helpers (zero npm dependencies!)
function latLngToWorld(lat: number, lng: number, zoom: number) {
  const scale = 256 * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldToLatLng(x: number, y: number, zoom: number) {
  const scale = 256 * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

interface SearchHit {
  display_name: string;
  lat: string;
  lon: string;
}

export default function LocationPickerModal({
  currentCity,
  currentAddress,
  onClose,
  onConfirm,
}: LocationPickerModalProps) {
  const startHub = HUBS.find((h) => h.city === currentCity) ?? HUBS[0];
  const [center, setCenter] = useState({ lat: startHub.lat, lng: startHub.lng });
  const [zoom, setZoom] = useState(12);
  const [address, setAddress] = useState(currentAddress || `${currentCity}, India`);
  const [cityLabel, setCityLabel] = useState(currentCity);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const mapBoxRef = useRef<HTMLDivElement>(null);

  const nearestHub = useMemo(() => findNearestHub(center.lat, center.lng), [center]);
  const isExactHub = (CITIES as readonly string[]).includes(cityLabel);

  // Reverse geocode clicked coordinates
  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data?.display_name) {
        const clean = String(data.display_name).split(",").slice(0, 4).join(",").trim();
        setAddress(clean);
        const foundCity =
          data.address?.city ||
          data.address?.town ||
          data.address?.state_district ||
          data.address?.state ||
          findNearestHub(lat, lng);
        setCityLabel(String(foundCity));
      }
    } catch {
      // Fallback gracefully with coordinates
      setAddress(`Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
    }
  };

  // Search ANY location across India via OpenStreetMap Nominatim
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(
            q
          )}`
        );
        if (res.ok) {
          const json = (await res.json()) as SearchHit[];
          setHits(json);
        }
      } catch {
        setHits([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  // Build visible 3x3 OpenStreetMap tiles around `center`
  const tiles = useMemo(() => {
    const world = latLngToWorld(center.lat, center.lng, zoom);
    const tileX = Math.floor(world.x / 256);
    const tileY = Math.floor(world.y / 256);
    const offsetX = world.x - tileX * 256;
    const offsetY = world.y - tileY * 256;
    const maxTile = Math.pow(2, zoom);
    const out: { key: string; url: string; left: number; top: number }[] = [];
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const tx = ((tileX + dx) % maxTile + maxTile) % maxTile;
        const ty = tileY + dy;
        if (ty < 0 || ty >= maxTile) continue;
        out.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`,
          left: dx * 256 - offsetX,
          top: dy * 256 - offsetY,
        });
      }
    }
    return out;
  }, [center, zoom]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = mapBoxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const world = latLngToWorld(center.lat, center.lng, zoom);
    const next = worldToLatLng(world.x + dx, world.y + dy, zoom);
    setCenter(next);
    void reverseGeocode(next.lat, next.lng);
  };

  const handleDetectGPS = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(next);
        setZoom(14);
        void reverseGeocode(next.lat, next.lng);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onConfirm({
        city: nearestHub,
        address: address.trim() || `${cityLabel}, India`,
        label: cityLabel,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#11110F]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Choose delivery location on map"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] rounded-3xl bg-[#FFFAF0] comic-heavy comic-shadow-lg flex flex-col overflow-hidden text-[#11110F]"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#FF6500] border-b-[4px] border-[#11110F] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-xl sm:text-2xl uppercase text-[#11110F] leading-none">
              Select Delivery Location
            </h2>
            <p className="text-[11px] font-bold text-[#FFFAF0] mt-0.5">
              Search any street in India, use GPS, or tap directly on the map
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location picker"
            className="p-2 rounded-full bg-[#FFFAF0] hover:bg-[#11110F] hover:text-[#FFFAF0] border-2 border-[#11110F] cursor-pointer transition"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* Search + GPS */}
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#5A5344] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any area, city or pincode in India..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FFFFFF] border-2 border-[#11110F] text-sm font-semibold text-[#11110F]"
              />
              {searching && (
                <Loader2 className="w-4 h-4 animate-spin text-[#FF6500] absolute right-3 top-1/2 -translate-y-1/2" />
              )}
              {hits.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-40 rounded-2xl bg-[#FFFFFF] comic-border comic-shadow-sm overflow-hidden max-h-48 overflow-y-auto">
                  {hits.map((h, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const lat = parseFloat(h.lat);
                        const lng = parseFloat(h.lon);
                        const clean = h.display_name.split(",").slice(0, 4).join(",").trim();
                        setCenter({ lat, lng });
                        setZoom(14);
                        setAddress(clean);
                        setCityLabel(h.display_name.split(",")[0].trim());
                        setHits([]);
                        setQuery("");
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-bold hover:bg-[#FFC521]/40 border-b border-[#E5DAC2] last:border-b-0 flex items-start gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{h.display_name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleDetectGPS}
              disabled={locating}
              className="pal-btn px-4 py-2 rounded-full bg-[#FFC521] text-[#11110F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {locating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              Use GPS
            </button>
          </div>

          {/* Interactive Clickable OpenStreetMap Tile Map */}
          <div className="relative rounded-2xl overflow-hidden comic-heavy comic-shadow-sm h-56 sm:h-64 bg-[#E9E4D8] cursor-crosshair select-none">
            <div
              ref={mapBoxRef}
              onClick={handleMapClick}
              className="relative w-full h-full overflow-hidden"
            >
              <div className="absolute left-1/2 top-1/2 w-0 h-0">
                {tiles.map((t) => (
                  <img
                    key={t.key}
                    src={t.url}
                    alt=""
                    draggable={false}
                    className="absolute max-w-none w-[256px] h-[256px] pointer-events-none"
                    style={{ left: t.left, top: t.top }}
                  />
                ))}
              </div>

              {/* Center animated bouncing red Zomato-style pin */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full flex flex-col items-center">
                <div className="px-2.5 py-0.5 rounded-full bg-[#11110F] text-[#FFC521] text-[10px] font-extrabold whitespace-nowrap mb-1 shadow">
                  Deliver here
                </div>
                <MapPin className="w-9 h-9 text-[#E23744] fill-[#E23744] stroke-[#11110F] stroke-[2] drop-shadow-md animate-bounce" />
              </div>
            </div>

            {/* Zoom Controls */}
            <div className="absolute right-3 bottom-3 flex flex-col gap-1.5 z-20">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(17, z + 1))}
                className="w-8 h-8 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] flex items-center justify-center cursor-pointer shadow"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(4, z - 1))}
                className="w-8 h-8 rounded-full bg-[#FFFAF0] border-2 border-[#11110F] flex items-center justify-center cursor-pointer shadow"
              >
                <Minus className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            <div className="absolute left-3 bottom-3 px-2.5 py-1 rounded-full bg-[#FFFAF0]/95 border-2 border-[#11110F] text-[10px] font-extrabold z-20">
              Tap map to move pin
            </div>
          </div>

          {/* Selected Pin Summary */}
          <div className="p-3 rounded-2xl bg-[#FFFFFF] comic-border flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-extrabold uppercase text-[#FF6500]">
                Pinned Address
              </div>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                aria-label="Edit delivery address"
                className="w-full text-xs sm:text-sm font-extrabold text-[#11110F] bg-transparent focus:outline-none border-b border-dashed border-[#11110F]/30 pb-0.5"
              />
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#E7F9E0] border-2 border-[#0F8A3B] text-[10px] font-extrabold text-[#0F6E2A] whitespace-nowrap">
              {isExactHub
                ? `Live hub: ${nearestHub}`
                : `Nearest hub: ${nearestHub}`}
            </span>
          </div>

          {/* Quick-pick 20 Indian Cities */}
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A5344] mb-1.5">
              Popular Cities Across India (green = direct seeded kitchens)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_INDIA_CITIES.map((c) => {
                const isLive = (CITIES as readonly string[]).includes(c.name);
                const active = cityLabel.toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setCenter({ lat: c.lat, lng: c.lng });
                      setZoom(12);
                      setCityLabel(c.name);
                      setAddress(`${c.name}, India`);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border-2 border-[#11110F] cursor-pointer transition ${
                      active
                        ? "bg-[#11110F] text-[#FFC521]"
                        : isLive
                        ? "bg-[#E7F9E0] text-[#0F6E2A] hover:bg-[#5AC52F] hover:text-[#11110F]"
                        : "bg-[#FFFFFF] text-[#11110F] hover:bg-[#FFC521]"
                    }`}
                  >
                    {isLive ? "● " : ""}
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Confirm Footer */}
        <div className="px-5 py-3 bg-[#FFFFFF] border-t-[3px] border-[#11110F] flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] font-bold text-[#5A5344]">
            Kitchens served from <strong className="text-[#11110F]">{nearestHub}</strong> hub
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="pal-btn px-5 py-2 rounded-full bg-[#5AC52F] text-[#11110F] text-xs font-extrabold uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 stroke-[3]" />}
            Confirm Location
          </button>
        </div>
      </div>
    </div>
  );
}
