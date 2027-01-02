"use client";

import { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { motion } from "framer-motion";
import { Navigation, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { PlacePicker } from "@/components/PlacePicker";
import { findPlace, placeLabel, placeNear, type CampusPlace } from "@/data/campusPlaces";
import { cn } from "@/lib/utils";
import { grayCanvasBaseUrl, grayCanvasReferenceUrl, GRAY_CANVAS_MAX_ZOOM } from "@/lib/mapTiles";

// York University campus center coordinates
const YORK_CENTER: [number, number] = [43.7735, -79.5019];
const DEFAULT_ZOOM = GRAY_CANVAS_MAX_ZOOM;

// Custom pin marker with gradient
const pinIcon = L.divIcon({
  className: "custom-pin-marker",
  html: `
    <div class="pin-container">
      <div class="pin-pulse"></div>
      <div class="pin-inner">
        <div class="pin-dot"></div>
      </div>
    </div>
  `,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

interface ClickHandlerProps {
  onLocationSelect: (lat: number, lng: number) => void;
}

function ClickHandler({ onLocationSelect }: ClickHandlerProps) {
  useMapEvents({
    click: (e) => {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function RecenterControl({ position }: { position: [number, number] | null }) {
  const map = useMap();

  const handleRecenter = useCallback(() => {
    if (position) {
      map.flyTo(position, DEFAULT_ZOOM, { duration: 0.5 });
    } else {
      map.flyTo(YORK_CENTER, DEFAULT_ZOOM, { duration: 0.5 });
    }
  }, [map, position]);

  return (
    <div className="leaflet-top leaflet-right" style={{ marginTop: 10, marginRight: 10 }}>
      <div className="leaflet-control">
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={handleRecenter}
          className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-md border border-white/20"
          title="Recenter map"
        >
          <Navigation className="w-4 h-4 text-white" />
        </motion.button>
      </div>
    </div>
  );
}

// Moves the map when a building picked from the list would be off it or near the edge
function FollowPin({ lat, lng }: { lat: number | null; lng: number | null }) {
  const map = useMap();

  useEffect(() => {
    if (lat === null || lng === null) return;
    if (!map.getBounds().pad(-0.2).contains([lat, lng])) map.panTo([lat, lng], { animate: false });
  }, [map, lat, lng]);

  return null;
}

interface LocationPickerProps {
  value: { lat: number | null; lng: number | null; name: string };
  onChange: (location: { lat: number | null; lng: number | null; name: string }) => void;
  className?: string;
}

export function LocationPicker({ value, onChange, className }: LocationPickerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLocationSelect = (lat: number, lng: number) => {
    // Name the pin after the building it is on, so the name always matches the position
    const place = placeNear(lat, lng);
    onChange({ lat, lng, name: place ? placeLabel(place) : "Custom Location" });
  };

  const handlePlacePick = (place: CampusPlace) => {
    onChange({ lat: place.lat, lng: place.lng, name: placeLabel(place) });
  };

  const handleClearLocation = () => {
    onChange({ lat: null, lng: null, name: "" });
  };

  if (!mounted) {
    return (
      <div className={cn("w-full h-64 bg-gray-50 rounded-2xl flex items-center justify-center border border-gray-200", className)}>
        <div className="text-gray-400">Loading map...</div>
      </div>
    );
  }

  const position: [number, number] | null =
    value.lat && value.lng ? [value.lat, value.lng] : null;

  return (
    <div className={cn("space-y-3", className)}>
      {/* Location name input */}
      <div className="relative">
        <Input
          placeholder="Location name (or tap map to select)"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          className="pr-10 bg-white border-gray-200 focus:border-gray-200"
        />
        {(value.lat || value.name) && (
          <button
            type="button"
            onClick={handleClearLocation}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        )}
      </div>

      {/* Every building on campus, by name or code */}
      <PlacePicker selected={findPlace(value.name)} onPick={handlePlacePick} />

      {/* Map */}
      <div className="relative isolate h-64 rounded-xl overflow-hidden border border-gray-200">
        <MapContainer
          center={position || YORK_CENTER}
          zoom={DEFAULT_ZOOM}
          className="w-full h-full"
          style={{ background: "#ffffff" }}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            url={grayCanvasBaseUrl("light")}
            maxZoom={GRAY_CANVAS_MAX_ZOOM}
          />
          <TileLayer url={grayCanvasReferenceUrl("light")} maxZoom={GRAY_CANVAS_MAX_ZOOM} />

          <ClickHandler onLocationSelect={handleLocationSelect} />
          <RecenterControl position={position} />
          <FollowPin lat={value.lat} lng={value.lng} />

          {position && <Marker position={position} icon={pinIcon} />}
        </MapContainer>

        {/* Instruction overlay */}
        {!position && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-3 right-3 z-[500] bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-center"
          >
            <p className="text-sm text-gray-700">
              Tap the map to drop a pin
            </p>
          </motion.div>
        )}

        {/* Selected coordinates badge */}
        {position && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute bottom-3 left-3 z-[500] bg-white border border-gray-200 rounded-lg px-3 py-1.5"
          >
            <p className="text-xs text-gray-700 tabular-nums">
              {position[0].toFixed(4)}, {position[1].toFixed(4)}
            </p>
          </motion.div>
        )}
      </div>

      {/* Custom pin marker styles */}
      <style jsx global>{`
        .custom-pin-marker {
          background: transparent !important;
          border: none !important;
        }

        .pin-container {
          position: relative;
          width: 40px;
          height: 40px;
        }

        .pin-pulse {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(227, 24, 55, 0.25);
          animation: pin-pulse 2s ease-out infinite;
        }

        .pin-inner {
          position: absolute;
          top: 0;
          left: 5px;
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          background: #E31837;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .pin-dot {
          width: 8px;
          height: 8px;
          background: white;
          border-radius: 50%;
          transform: rotate(45deg);
        }

        @keyframes pin-pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 0.5;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.5);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

export default LocationPicker;
