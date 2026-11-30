export interface ParsedLocation {
  link: string;
  lat: number | null;
  lng: number | null;
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export function buildMapsLinkFromCoords(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function buildMapsEmbedUrl(lat: number, lng: number): string {
  return `https://maps.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}&z=17&output=embed`;
}

/**
 * Menerima koordinat ("-8.0954, 112.1609") atau link Google Maps.
 * Link pendek (maps.app.goo.gl) tidak bisa dibaca koordinatnya di browser,
 * jadi disimpan apa adanya agar kurir tetap bisa membukanya.
 */
export function parseMapsInput(raw: string): ParsedLocation | null {
  const value = raw.trim();
  if (!value) return null;

  const plainCoords = value.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (plainCoords) {
    const lat = Number(plainCoords[1]);
    const lng = Number(plainCoords[2]);
    if (!isValidLatLng(lat, lng)) return null;
    return { link: buildMapsLinkFromCoords(lat, lng), lat, lng };
  }

  if (!/^https?:\/\//i.test(value)) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const isGoogleMaps =
    host.includes("google.") || host === "goo.gl" || host.endsWith(".goo.gl");
  if (!isGoogleMaps) return null;

  const decoded = decodeURIComponent(value);
  const patterns = [
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/,
  ];

  for (const pattern of patterns) {
    const match = decoded.match(pattern);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (isValidLatLng(lat, lng)) {
        return { link: buildMapsLinkFromCoords(lat, lng), lat, lng };
      }
    }
  }

  return { link: value, lat: null, lng: null };
}
