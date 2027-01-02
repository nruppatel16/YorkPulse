import type { CampusPlace } from "@/data/campusPlaces";

/**
 * Where York U Sim, the 3D campus, is online. It is a separate app.
 * Leave NEXT_PUBLIC_CAMPUS_3D_URL empty while it isn't: every "See it in 3D" link then stays hidden.
 */
export const CAMPUS_3D_URL = process.env.NEXT_PUBLIC_CAMPUS_3D_URL?.trim() || null;

/** A link that opens the 3D campus in front of this place. It holds the building and nothing about the person. */
export function campus3dLink(place: CampusPlace | null): string | null {
  if (!CAMPUS_3D_URL || !place?.go) return null;
  return `${CAMPUS_3D_URL}${CAMPUS_3D_URL.includes("?") ? "&" : "?"}go=${encodeURIComponent(place.go)}`;
}
