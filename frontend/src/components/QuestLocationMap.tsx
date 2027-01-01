"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import { motion } from "framer-motion";
import { Navigation, ExternalLink, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { grayCanvasBaseUrl, grayCanvasReferenceUrl, GRAY_CANVAS_MAX_ZOOM } from "@/lib/mapTiles";
import { iconMarkup } from "@/lib/iconMarkup";
import { questCategoryIcons } from "@/lib/questIcons";
import type { QuestCategory } from "@/types";

// Category config
const categoryConfig: Record<QuestCategory, {
  icon: LucideIcon;
  gradient: string;
  color: string;
}> = {
  gym: { icon: questCategoryIcons.gym, gradient: "linear-gradient(135deg, #ef4444, #dc2626)", color: "#ef4444" },
  food: { icon: questCategoryIcons.food, gradient: "linear-gradient(135deg, #f97316, #ea580c)", color: "#f97316" },
  study: { icon: questCategoryIcons.study, gradient: "linear-gradient(135deg, #3b82f6, #2563eb)", color: "#3b82f6" },
  game: { icon: questCategoryIcons.game, gradient: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#22c55e" },
  commute: { icon: questCategoryIcons.commute, gradient: "linear-gradient(135deg, #a855f7, #9333ea)", color: "#a855f7" },
  custom: { icon: questCategoryIcons.custom, gradient: "linear-gradient(135deg, #6b7280, #4b5563)", color: "#6b7280" },
};

const createMarkerIcon = (category: QuestCategory) => {
  const config = categoryConfig[category];
  return L.divIcon({
    className: "custom-quest-marker",
    html: `
      <div class="detail-marker-container">
        <div class="detail-marker-pulse" style="background: ${config.color}"></div>
        <div class="detail-marker-inner" style="background: ${config.gradient}">
          <span class="detail-marker-icon">${iconMarkup(config.icon, 20)}</span>
        </div>
      </div>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 48],
  });
};

function SetViewOnMount({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 17);
  }, [map, center]);
  return null;
}

interface QuestLocationMapProps {
  latitude: number;
  longitude: number;
  locationName: string;
  category: QuestCategory;
}

export function QuestLocationMap({
  latitude,
  longitude,
  locationName,
  category,
}: QuestLocationMapProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleOpenDirections = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=${encodeURIComponent(locationName)}`;
    window.open(url, "_blank");
  };

  if (!mounted) {
    return (
      <div className="h-44 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-200">
        <div className="text-gray-400 text-sm">Loading map...</div>
      </div>
    );
  }

  const position: [number, number] = [latitude, longitude];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative isolate rounded-xl overflow-hidden border border-gray-200"
    >
      <div className="h-44">
        <MapContainer
          center={position}
          zoom={17}
          className="w-full h-full"
          style={{ background: "#ffffff" }}
          zoomControl={false}
          scrollWheelZoom={false}
          dragging={false}
          doubleClickZoom={false}
          touchZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            url={grayCanvasBaseUrl("light")}
            maxZoom={GRAY_CANVAS_MAX_ZOOM}
          />
          <TileLayer url={grayCanvasReferenceUrl("light")} maxZoom={GRAY_CANVAS_MAX_ZOOM} />
          <SetViewOnMount center={position} />
          <Marker position={position} icon={createMarkerIcon(category)} />
        </MapContainer>
      </div>

      {/* Location badge */}
      <div className="absolute top-3 left-3 z-[500] bg-white border border-gray-200 rounded-lg px-3 py-1.5 flex items-center gap-2">
        <span className="text-xs text-gray-700 font-medium">{locationName}</span>
      </div>

      {/* Directions button */}
      <motion.div
        whileTap={{ scale: 0.98 }}
        className="absolute bottom-6 right-3 z-[500]"
      >
        <Button
          size="sm"
          onClick={handleOpenDirections}
          className="bg-primary hover:bg-york-red-dark text-white shadow-md"
        >
          <Navigation className="w-4 h-4 mr-1.5" />
          Directions
          <ExternalLink className="w-3 h-3 ml-1.5 opacity-70" />
        </Button>
      </motion.div>

      {/* Marker styles */}
      <style jsx global>{`
        .detail-marker-container {
          position: relative;
          width: 48px;
          height: 48px;
        }

        .detail-marker-pulse {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 48px;
          height: 48px;
          border-radius: 50%;
          opacity: 0.3;
          animation: detail-pulse 2s ease-out infinite;
        }

        .detail-marker-inner {
          position: absolute;
          top: 0;
          left: 9px;
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
          border: 2px solid rgba(255, 255, 255, 0.4);
        }

        .detail-marker-icon {
          transform: rotate(45deg);
          display: flex;
        }

        @keyframes detail-pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 0.4;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.6);
            opacity: 0;
          }
        }
      `}</style>
    </motion.div>
  );
}

export default QuestLocationMap;
