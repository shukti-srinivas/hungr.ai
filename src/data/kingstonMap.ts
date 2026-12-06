import type { NeighborhoodChip } from "../types/restaurant.ts";

export interface MapCoordinate {
  x: number;
  y: number;
  shortLabel: string;
}

export const RESTAURANT_MAP_COORDS: Record<string, MapCoordinate> = {
  "KGN-001": { x: 716, y: 558, shortLabel: "Tango Nuevo" },
  "KGN-002": { x: 560, y: 382, shortLabel: "Miss Bao" },
  "KGN-003": { x: 690, y: 492, shortLabel: "Dosa House" },
  "KGN-004": { x: 708, y: 446, shortLabel: "Hakka Himalaya" },
  "KGN-005": { x: 766, y: 472, shortLabel: "Chez Piggy" },
  "KGN-006": { x: 804, y: 500, shortLabel: "Wooden Heads" },
  "KGN-007": { x: 744, y: 512, shortLabel: "Atomica" },
  "KGN-008": { x: 476, y: 344, shortLabel: "Tommy's" },
  "KGN-009": { x: 325, y: 560, shortLabel: "Queen's Pub" },
  "KGN-010": { x: 416, y: 316, shortLabel: "Bubba's" },
  "KGN-011": { x: 468, y: 102, shortLabel: "Shawarma Damascus" },
  "KGN-012": { x: 746, y: 544, shortLabel: "The Keg" },
};

export interface NeighborhoodViewport {
  centerX: number;
  centerY: number;
  zoom: number;
}

export const NEIGHBORHOOD_VIEWPORTS: Record<
  NeighborhoodChip,
  NeighborhoodViewport
> = {
  "All Kingston": { centerX: 540, centerY: 365, zoom: 1 },
  "Near Campus / Union St": { centerX: 365, centerY: 455, zoom: 1.55 },
  "Downtown / Princess St": { centerX: 620, centerY: 428, zoom: 1.5 },
  "Downtown / Waterfront & King St": {
    centerX: 752,
    centerY: 525,
    zoom: 1.85,
  },
  "Midtown / Centre St": { centerX: 468, centerY: 165, zoom: 1.65 },
};
