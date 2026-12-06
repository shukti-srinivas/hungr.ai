import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed, Minus, Plus, Search, X } from "lucide-react";
import {
  NEIGHBORHOOD_VIEWPORTS,
  RESTAURANT_MAP_COORDS,
} from "../data/kingstonMap.ts";
import {
  NEIGHBORHOOD_CHIPS,
  type NeighborhoodChip,
  type Restaurant,
} from "../types/restaurant.ts";
import { BrandLogo } from "./BrandLogo.tsx";
import { RestaurantProfileTile } from "./RestaurantProfileTile.tsx";

interface KingstonMapProps {
  restaurants: Restaurant[];
  selectedRestaurantId: string | null;
  onSelectRestaurant: (id: string | null) => void;
}

const SVG_WIDTH = 1000;
const SVG_HEIGHT = 720;

export function KingstonMap({
  restaurants,
  selectedRestaurantId,
  onSelectRestaurant,
}: KingstonMapProps) {
  const [activeNeighborhood, setActiveNeighborhood] =
    useState<NeighborhoodChip>("All Kingston");
  const [searchQuery, setSearchQuery] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const movedDuringDragRef = useRef(false);
  const mapCanvasRef = useRef<HTMLDivElement | null>(null);

  const filteredRestaurants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return restaurants.filter((r) => {
      const matchesNeighborhood =
        activeNeighborhood === "All Kingston" ||
        r.neighborhood === activeNeighborhood;
      if (!matchesNeighborhood) return false;
      if (!query) return true;
      const haystack = [
        r.name,
        r.primaryCuisine,
        r.neighborhood,
        r.streetAddress,
        r.menuHighlightsRaw,
        r.dietaryAndChatterRaw,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [restaurants, activeNeighborhood, searchQuery]);

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedRestaurantId) ?? null,
    [restaurants, selectedRestaurantId]
  );

  // Center map smoothly when neighborhood chip changes
  const handleSelectNeighborhood = (chip: NeighborhoodChip) => {
    setActiveNeighborhood(chip);
    const vp = NEIGHBORHOOD_VIEWPORTS[chip];
    const targetZoom = vp.zoom;
    const offsetX = (SVG_WIDTH / 2 - vp.centerX) * targetZoom;
    const offsetY = (SVG_HEIGHT / 2 - vp.centerY) * targetZoom;
    setZoom(targetZoom);
    setPan({ x: offsetX, y: offsetY });
  };

  // Focus pin when a restaurant is selected externally (e.g. from chatbot "Show on map")
  useEffect(() => {
    if (!selectedRestaurantId) return;
    const coord = RESTAURANT_MAP_COORDS[selectedRestaurantId];
    if (!coord) return;
    const targetZoom = Math.max(zoom, 1.55);
    setZoom(targetZoom);
    setPan({
      x: (SVG_WIDTH / 2 - coord.x) * targetZoom,
      y: (SVG_HEIGHT / 2 - coord.y) * targetZoom,
    });
    const match = restaurants.find((r) => r.id === selectedRestaurantId);
    if (
      match &&
      activeNeighborhood !== "All Kingston" &&
      match.neighborhood !== activeNeighborhood
    ) {
      setActiveNeighborhood("All Kingston");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRestaurantId]);

  const handleZoomIn = () => {
    setZoom((z) => Math.min(2.8, Number((z + 0.3).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(0.85, Number((z - 0.3).toFixed(2))));
  };

  const handleResetView = () => {
    setActiveNeighborhood("All Kingston");
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    setIsDragging(true);
    movedDuringDragRef.current = false;
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedDuringDragRef.current = true;
    }
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handlePinClick = (id: string) => {
    if (movedDuringDragRef.current) return;
    onSelectRestaurant(id);
  };

  const handleTitleClick = (id: string) => {
    onSelectRestaurant(id);
    const coord = RESTAURANT_MAP_COORDS[id];
    if (coord) {
      const targetZoom = Math.max(zoom, 1.65);
      setZoom(targetZoom);
      setPan({
        x: (SVG_WIDTH / 2 - coord.x) * targetZoom,
        y: (SVG_HEIGHT / 2 - coord.y) * targetZoom,
      });
    }
    mapCanvasRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search & Neighborhood Filter Bar */}
      <div className="bg-white border-b border-zinc-200 px-4 sm:px-6 py-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Kingston spots, cuisine, dish, or dietary..."
              aria-label="Search Kingston restaurants"
              className="w-full pl-9 pr-8 py-2 text-sm bg-[#F7F7F6] border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-[#B84A00] focus:ring-2 focus:ring-[#B84A00]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="text-xs text-zinc-500 tabular-nums whitespace-nowrap">
            Showing {filteredRestaurants.length} of {restaurants.length} Kingston
            restaurants
          </p>
        </div>

        {/* Exact 5 Quick-Filter Neighborhood Chips */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="Filter by Kingston neighborhood"
        >
          {NEIGHBORHOOD_CHIPS.map((chip) => {
            const active = activeNeighborhood === chip;
            return (
              <button
                key={chip}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectNeighborhood(chip)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] ${
                  active
                    ? "bg-[#B84A00] text-white"
                    : "bg-[#EEF6FA] text-zinc-700 hover:bg-[#DFEEF6] hover:text-zinc-900"
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Map + Restaurant Profile Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
        {/* Interactive Map Canvas */}
        <div
          ref={mapCanvasRef}
          className="lg:col-span-7 xl:col-span-8 relative bg-[#ECECE9] h-[68dvh] min-h-[420px] lg:h-auto lg:min-h-0 overflow-hidden select-none border-b lg:border-b-0 lg:border-r border-zinc-200"
        >
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`w-full h-full ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              className="w-full h-full"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
                transition: isDragging
                  ? "none"
                  : "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
              }}
              role="img"
              aria-label="Interactive street map of Kingston, Ontario"
            >
              {/* Landmass Background matching logo studio warmth */}
              <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="#F3F3F1" />

              {/* Lake Ontario & Kingston Harbour in Logo Powder Sky Blue */}
              <path
                d="M 885 0 L 1000 0 L 1000 720 L 240 720 C 310 680, 410 665, 515 638 C 625 608, 725 572, 815 512 C 860 480, 882 435, 900 355 C 915 280, 895 135, 885 0 Z"
                fill="#B5D9EC"
              />
              {/* Confederation Basin Marina indentation */}
              <path
                d="M 795 524 C 825 515, 845 535, 830 562 C 815 582, 775 568, 780 540 Z"
                fill="#9BC8E0"
              />

              {/* Parks & Queen's University Campus Grounds */}
              <rect
                x="185"
                y="475"
                width="215"
                height="135"
                rx="12"
                fill="#DFE9D7"
              />
              <polygon
                points="460,555 570,515 595,575 485,610"
                fill="#DFE9D7"
              />
              <rect
                x="418"
                y="432"
                width="54"
                height="48"
                rx="4"
                fill="#DFE9D7"
              />
              <rect
                x="560"
                y="240"
                width="74"
                height="60"
                rx="6"
                fill="#DFE9D7"
              />

              {/* Subtle Urban Grid Blocks */}
              <g stroke="#E3E4E0" strokeWidth="6" fill="none">
                <line x1="450" y1="290" x2="365" y2="480" />
                <line x1="530" y1="325" x2="445" y2="515" />
                <line x1="605" y1="360" x2="520" y2="550" />
                <line x1="675" y1="392" x2="590" y2="582" />
                <line x1="740" y1="422" x2="655" y2="612" />
                <line x1="250" y1="150" x2="650" y2="150" />
                <line x1="250" y1="220" x2="680" y2="220" />
                <line x1="290" y1="60" x2="290" y2="460" />
              </g>

              {/* Major Arterial Roads */}
              <g fill="none" strokeLinecap="round">
                <line
                  x1="120"
                  y1="72"
                  x2="780"
                  y2="72"
                  stroke="#D4D6D1"
                  strokeWidth="12"
                />
                <line
                  x1="120"
                  y1="72"
                  x2="780"
                  y2="72"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                />

                <line
                  x1="408"
                  y1="104"
                  x2="565"
                  y2="104"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                />

                <line
                  x1="410"
                  y1="52"
                  x2="410"
                  y2="625"
                  stroke="#D4D6D1"
                  strokeWidth="12"
                />
                <line
                  x1="410"
                  y1="52"
                  x2="410"
                  y2="625"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                />

                <line
                  x1="312"
                  y1="320"
                  x2="312"
                  y2="645"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                />

                <line
                  x1="115"
                  y1="558"
                  x2="495"
                  y2="558"
                  stroke="#D4D6D1"
                  strokeWidth="10"
                />
                <line
                  x1="115"
                  y1="558"
                  x2="495"
                  y2="558"
                  stroke="#FFFFFF"
                  strokeWidth="6.5"
                />

                <line
                  x1="210"
                  y1="222"
                  x2="825"
                  y2="496"
                  stroke="#D1D3CE"
                  strokeWidth="14"
                />
                <line
                  x1="210"
                  y1="222"
                  x2="825"
                  y2="496"
                  stroke="#FFFFFF"
                  strokeWidth="9.5"
                />

                <line
                  x1="395"
                  y1="358"
                  x2="800"
                  y2="538"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                />

                <line
                  x1="480"
                  y1="628"
                  x2="875"
                  y2="452"
                  stroke="#D1D3CE"
                  strokeWidth="11"
                />
                <line
                  x1="480"
                  y1="628"
                  x2="875"
                  y2="452"
                  stroke="#FFFFFF"
                  strokeWidth="7.5"
                />

                <line
                  x1="540"
                  y1="636"
                  x2="886"
                  y2="478"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                />
              </g>

              {/* Map Area & Street Labels */}
              <g className="pointer-events-none select-none font-display">
                <text
                  x="760"
                  y="655"
                  fill="#2C6B8E"
                  fontSize="16"
                  fontWeight="600"
                  letterSpacing="0.06em"
                >
                  LAKE ONTARIO
                </text>
                <text
                  x="816"
                  y="584"
                  fill="#2C6B8E"
                  fontSize="10"
                  fontWeight="500"
                >
                  Confederation Basin
                </text>
                <text
                  x="292"
                  y="524"
                  textAnchor="middle"
                  fill="#436341"
                  fontSize="12"
                  fontWeight="600"
                >
                  Queen&apos;s University
                </text>
                <text
                  x="292"
                  y="540"
                  textAnchor="middle"
                  fill="#5A7A57"
                  fontSize="10"
                >
                  Main Campus
                </text>
                <text
                  x="530"
                  y="568"
                  textAnchor="middle"
                  fill="#5A7A57"
                  fontSize="10"
                >
                  City Park
                </text>

                <text
                  x="592"
                  y="386"
                  transform="rotate(24 592 386)"
                  fill="#52525B"
                  fontSize="11"
                  fontWeight="600"
                >
                  PRINCESS ST
                </text>
                <text
                  x="615"
                  y="451"
                  transform="rotate(24 615 451)"
                  fill="#71717A"
                  fontSize="9.5"
                  fontWeight="500"
                >
                  BROCK ST
                </text>
                <text
                  x="660"
                  y="543"
                  transform="rotate(-24 660 543)"
                  fill="#52525B"
                  fontSize="10"
                  fontWeight="600"
                >
                  KING ST E
                </text>
                <text
                  x="728"
                  y="547"
                  transform="rotate(-24 728 547)"
                  fill="#71717A"
                  fontSize="9.5"
                  fontWeight="500"
                >
                  ONTARIO ST
                </text>
                <text
                  x="210"
                  y="552"
                  fill="#52525B"
                  fontSize="10"
                  fontWeight="600"
                >
                  UNION ST
                </text>
                <text
                  x="402"
                  y="218"
                  transform="rotate(-90 402 218)"
                  fill="#52525B"
                  fontSize="10"
                  fontWeight="600"
                >
                  DIVISION ST
                </text>
                <text
                  x="490"
                  y="97"
                  fill="#52525B"
                  fontSize="10"
                  fontWeight="600"
                >
                  DALTON AVE · MIDTOWN
                </text>
                <text
                  x="205"
                  y="65"
                  fill="#71717A"
                  fontSize="9.5"
                  fontWeight="500"
                >
                  HWY 401 CORRIDOR
                </text>
              </g>

              {/* Clickable Restaurant Markers in Logo Burnt Orange & Sky Slate */}
              {filteredRestaurants.map((restaurant) => {
                const coord = RESTAURANT_MAP_COORDS[restaurant.id];
                if (!coord) return null;
                const isSelected = selectedRestaurantId === restaurant.id;
                const isHovered = hoveredId === restaurant.id;
                const pinScale = isSelected ? 1.2 : isHovered ? 1.12 : 1;

                return (
                  <g
                    key={restaurant.id}
                    transform={`translate(${coord.x}, ${coord.y})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredId(restaurant.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePinClick(restaurant.id);
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${restaurant.name}, ${restaurant.neighborhood}, Avg ${restaurant.avgMealText}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handlePinClick(restaurant.id);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle r="22" fill="#B84A00" fillOpacity="0.2" />
                    )}

                    <g
                      transform={`scale(${pinScale})`}
                      style={{
                        transition:
                          "transform 150ms cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    >
                      <path
                        d="M 0 0 C -8 -10, -13 -17, -13 -24 C -13 -31.2, -7.2 -37, 0 -37 C 7.2 -37, 13 -31.2, 13 -24 C 13 -17, 8 -10, 0 0 Z"
                        fill={isSelected ? "#B84A00" : "#2C6B8E"}
                        stroke="#FFFFFF"
                        strokeWidth="2.2"
                      />
                      <circle cx="0" cy="-24" r="4.5" fill="#FFFFFF" />
                    </g>

                    <g transform="translate(0, 12)">
                      <rect
                        x={-(coord.shortLabel.length * 3.4 + 8)}
                        y="-9"
                        width={coord.shortLabel.length * 6.8 + 16}
                        height="18"
                        rx="4"
                        fill={isSelected ? "#B84A00" : "#FFFFFF"}
                        fillOpacity="0.97"
                        stroke={isSelected ? "#963C00" : "#A5CFE3"}
                        strokeWidth="1"
                      />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill={isSelected ? "#FFFFFF" : "#18181B"}
                        fontSize="10.5"
                        fontWeight={isSelected ? "600" : "500"}
                      >
                        {coord.shortLabel}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Map Zoom Controls */}
          <div className="absolute top-3 right-3 flex flex-col bg-white border border-zinc-200 rounded-lg shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in map"
              className="p-2.5 text-zinc-700 hover:bg-[#EEF6FA] hover:text-zinc-900 border-b border-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B84A00]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out map"
              className="p-2.5 text-zinc-700 hover:bg-[#EEF6FA] hover:text-zinc-900 border-b border-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B84A00]"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset Kingston map view"
              title="Reset view"
              className="p-2.5 text-zinc-700 hover:bg-[#EEF6FA] hover:text-zinc-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B84A00]"
            >
              <LocateFixed className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Map Hint Footer */}
          <div className="absolute bottom-3 left-3 bg-white/95 border border-zinc-200 rounded-lg px-3 py-1.5 text-xs text-zinc-600 pointer-events-none">
            Drag to pan · Click any pin to open profile
          </div>

          {/* Mobile/Phone Only: Staggered 75% Restaurant Profile Pop-up Over Map */}
          {selectedRestaurant && (
            <div className="lg:hidden absolute inset-0 z-20 flex flex-col justify-end">
              {/* Top 25% tap-anywhere-above-tile backdrop to return to map */}
              <button
                type="button"
                aria-label="Close restaurant profile and return to map"
                onClick={() => onSelectRestaurant(null)}
                className="h-[25%] w-full bg-zinc-950/20 backdrop-blur-[1px] cursor-pointer focus-visible:outline-none"
              />

              {/* Bottom 75% staggered tile pop-up */}
              <div
                className="h-[75%] w-full px-2.5 pb-2.5 flex flex-col min-h-0"
                role="dialog"
                aria-modal="true"
                aria-label={`${selectedRestaurant.name} profile`}
              >
                <div className="flex-1 min-h-0 overflow-y-auto rounded-xl shadow-xl">
                  <RestaurantProfileTile
                    restaurant={selectedRestaurant}
                    defaultExpanded={true}
                    variant="map"
                    onClose={() => onSelectRestaurant(null)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right/Bottom Panel: Selected Restaurant Profile (desktop) & Clickable Restaurant List */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-[#F7F7F6] lg:overflow-y-auto p-4 sm:p-5">
          {selectedRestaurant && (
            <div className="hidden lg:block space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectRestaurant(null)}
                  className="text-xs font-medium text-[#B84A00] hover:text-[#963C00] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] rounded"
                >
                  Back to all {filteredRestaurants.length} matching restaurants
                </button>
              </div>
              <RestaurantProfileTile
                restaurant={selectedRestaurant}
                defaultExpanded={true}
                variant="map"
                onClose={() => onSelectRestaurant(null)}
              />
            </div>
          )}

          <div
            className={`space-y-3 ${selectedRestaurant ? "lg:hidden" : ""}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <BrandLogo size="sm" />
                <h2 className="font-display text-base font-semibold text-zinc-900 truncate">
                  · {activeNeighborhood}
                </h2>
              </div>
              <span className="text-xs text-zinc-500 tabular-nums shrink-0">
                {filteredRestaurants.length} spots
              </span>
            </div>

              {filteredRestaurants.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-xl p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-zinc-900">
                    No restaurants match &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-xs text-zinc-600">
                    Try clearing the search query or switching to All Kingston.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      handleSelectNeighborhood("All Kingston");
                    }}
                    className="mt-2 px-3 py-1.5 text-xs font-medium text-white bg-[#B84A00] hover:bg-[#963C00] rounded-lg transition-colors"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-100 overflow-hidden">
                  {filteredRestaurants.map((restaurant) => (
                    <div
                      key={restaurant.id}
                      className="p-3.5 hover:bg-[#F7FAFC] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => handleTitleClick(restaurant.id)}
                            className="text-left font-display text-sm font-semibold text-[#B84A00] hover:text-[#963C00] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] rounded"
                          >
                            {restaurant.name}
                          </button>
                          <p className="text-xs text-zinc-600 mt-0.5 truncate">
                            {restaurant.primaryCuisine} ·{" "}
                            {restaurant.neighborhood}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5 truncate">
                            {restaurant.streetAddress}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-mono font-medium text-zinc-900 tabular-nums">
                            {restaurant.avgMeal !== null
                              ? `$${restaurant.avgMeal.toFixed(0)} avg`
                              : restaurant.priceTier}
                          </p>
                          <p className="text-xs font-mono text-[#2C6B8E] tabular-nums mt-0.5">
                            {restaurant.googleRating} ★
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </aside>
      </div>
    </div>
  );
}
