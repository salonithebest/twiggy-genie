export interface LatLng {
  lat: number;
  lng: number;
}

export const CITY_COORDS: Record<string, LatLng> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
};

export const DEFAULT_CITY_ADDRESS: Record<string, string> = {
  Bengaluru: "100 Feet Road, Indiranagar, Bengaluru",
  Mumbai: "Linking Road, Bandra West, Mumbai",
  Delhi: "Inner Circle, Connaught Place, Delhi",
  Hyderabad: "Road No. 36, Jubilee Hills, Hyderabad",
  Pune: "Lane 6, Koregaon Park, Pune",
  Chennai: "Khader Nawaz Khan Road, Nungambakkam, Chennai",
};

export function normalizeCity(city?: string | null): string {
  if (!city) return "Bengaluru";
  const lower = city.trim().toLowerCase();
  const aliases: Record<string, string> = {
    bangalore: "Bengaluru",
    blr: "Bengaluru",
    bengaluru: "Bengaluru",
    mumbai: "Mumbai",
    bombay: "Mumbai",
    bom: "Mumbai",
    delhi: "Delhi",
    "new delhi": "Delhi",
    ncr: "Delhi",
    hyderabad: "Hyderabad",
    hyd: "Hyderabad",
    pune: "Pune",
    chennai: "Chennai",
    madras: "Chennai",
  };
  return aliases[lower] ?? city.trim();
}

export function getCityCoords(city?: string | null): LatLng {
  const norm = normalizeCity(city);
  return CITY_COORDS[norm] ?? CITY_COORDS.Bengaluru;
}

export function getDefaultAddressForCity(city?: string | null): string {
  const norm = normalizeCity(city);
  return DEFAULT_CITY_ADDRESS[norm] ?? `${norm}, India`;
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(R * c * 100) / 100;
}

/**
 * Travel time model for Indian metro urban delivery (~15 km/h avg + 4 min pickup/handoff buffer).
 * Capped for cross-city requests so coordinates stay meaningful.
 */
export function estimateTravelMinutes(distanceKm: number): number {
  const clamped = Math.min(Math.max(distanceKm, 0.3), 18);
  return Math.max(5, Math.ceil(clamped * 3.5 + 4));
}

/**
 * Required ETA formula: prep_minutes + distance-based travel time.
 */
export function calculateEtaMinutes(prepMinutes: number, distanceKm: number): number {
  return Math.ceil(prepMinutes + estimateTravelMinutes(distanceKm));
}
