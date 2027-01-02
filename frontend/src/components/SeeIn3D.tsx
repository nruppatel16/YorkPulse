import { Box } from "lucide-react";
import { Button } from "@/components/ui/button";
import { findPlace } from "@/data/campusPlaces";
import { campus3dLink } from "@/lib/campus3d";

/** A link to the building named in a post's location. Shows nothing when the text names no building we know. */
export function SeeIn3D({ location }: { location: string | null | undefined }) {
  const place = findPlace(location);
  const href = campus3dLink(place);
  if (!place || !href) return null;

  return (
    <Button variant="outline" size="sm" asChild>
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`See ${place.name} in 3D, in a new tab`}>
        <Box className="w-4 h-4" />
        See it in 3D
      </a>
    </Button>
  );
}
