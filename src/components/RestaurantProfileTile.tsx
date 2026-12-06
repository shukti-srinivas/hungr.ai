import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MapPin,
  Star,
  Utensils,
  X,
} from "lucide-react";
import type { Restaurant } from "../types/restaurant.ts";

interface RestaurantProfileTileProps {
  restaurant: Restaurant;
  /** Only provided when opened from chatbot recommendations */
  whyItFits?: string;
  /** Optional rank badge when displayed in chatbot staggered list */
  rank?: number;
  /** Controls whether the tile starts expanded or collapsed (chatbot tiles start compact, expand on click) */
  defaultExpanded?: boolean;
  /** Controlled expansion override if parent manages it */
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  /** Optional close handler (used in Map drawer) */
  onClose?: () => void;
  /** Optional action to jump to restaurant on the Kingston map */
  onViewOnMap?: (restaurantId: string) => void;
  /** Visual variant for chatbot staggered tile vs map detail panel */
  variant?: "chatbot" | "map";
}

function formatMoney(val: number | null, fallbackText: string): string {
  if (val === null) return fallbackText;
  return `$${val.toFixed(2)}`;
}

export function RestaurantProfileTile({
  restaurant,
  whyItFits,
  rank,
  defaultExpanded = false,
  isExpanded: controlledExpanded,
  onToggleExpand,
  onClose,
  onViewOnMap,
  variant = "map",
}: RestaurantProfileTileProps) {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const [socialDropdownOpen, setSocialDropdownOpen] = useState(false);

  const expanded =
    controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

  const handleToggle = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };

  const priceRangeDisplay =
    restaurant.mealMin !== null && restaurant.mealMax !== null
      ? `${formatMoney(restaurant.mealMin, restaurant.mealMinText)} – ${formatMoney(restaurant.mealMax, restaurant.mealMaxText)}`
      : "Not available – check with the restaurant";

  const avgMealDisplay =
    restaurant.avgMeal !== null
      ? formatMoney(restaurant.avgMeal, restaurant.avgMealText)
      : "Not available – check with the restaurant";

  const isChatbot = variant === "chatbot";

  return (
    <article
      className={`bg-white border border-zinc-200 rounded-xl transition-shadow duration-150 ${
        expanded ? "shadow-sm" : "hover:border-[#A5CFE3]"
      }`}
    >
      {/* Header / Clickable Summary Bar */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-1 flex-wrap">
              {typeof rank === "number" && (
                <span className="font-mono font-semibold text-[#B84A00] tabular-nums">
                  {String(rank).padStart(2, "0")}
                </span>
              )}
              {typeof rank === "number" && <span aria-hidden="true">·</span>}
              <span className="font-medium text-[#2C6B8E]">
                {restaurant.neighborhood}
              </span>
              <span aria-hidden="true">·</span>
              <span>{restaurant.primaryCuisine}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {restaurant.priceTier}
              </span>
            </div>

            {isChatbot ? (
              <button
                type="button"
                onClick={handleToggle}
                aria-expanded={expanded}
                className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] rounded"
              >
                <h3 className="font-display text-lg font-semibold text-zinc-900 group-hover:text-[#B84A00] transition-colors leading-snug">
                  {restaurant.name}
                </h3>
              </button>
            ) : (
              <h3 className="font-display text-xl font-semibold text-zinc-900 leading-snug">
                {restaurant.name}
              </h3>
            )}

            <p className="mt-1 text-sm text-zinc-600 flex items-center gap-1.5">
              <MapPin
                className="w-3.5 h-3.5 text-[#2C6B8E] shrink-0"
                aria-hidden="true"
              />
              <span>{restaurant.streetAddress}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isChatbot && (
              <button
                type="button"
                onClick={handleToggle}
                aria-expanded={expanded}
                aria-label={
                  expanded
                    ? `Collapse ${restaurant.name} details`
                    : `Expand ${restaurant.name} details`
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 bg-[#EEF6FA] hover:bg-[#DFEEF6] border border-[#CFE3EE] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00]"
              >
                <span>{expanded ? "Hide details" : "Full profile"}</span>
                {expanded ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${restaurant.name} profile`}
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* "Why it fits" — ONLY shown when opened from chatbot recommendations */}
        {whyItFits && (
          <div className="mt-3 pt-3 border-t border-zinc-100">
            <p className="text-xs font-semibold text-[#B84A00] mb-0.5">
              Why it fits
            </p>
            <p className="text-sm text-zinc-700 leading-relaxed">{whyItFits}</p>
          </div>
        )}

        {/* Quick compact summary row when chatbot tile is collapsed */}
        {isChatbot && !expanded && (
          <div className="mt-3 pt-2.5 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span>{priceRangeDisplay}</span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <span className="text-zinc-900 font-medium">
                Avg {avgMealDisplay}
              </span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <span>{restaurant.googleRating} ★</span>
            </div>
            {onViewOnMap && (
              <button
                type="button"
                onClick={() => onViewOnMap(restaurant.id)}
                className="text-xs font-medium text-[#B84A00] hover:text-[#963C00] hover:underline whitespace-nowrap shrink-0"
              >
                Show on map
              </button>
            )}
          </div>
        )}
      </div>

      {/* Expanded Full Structured Profile */}
      {expanded && (
        <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-zinc-100 space-y-4">
          {/* Opening Hours & Approximate Meal Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 mb-1">
                <Clock
                  className="w-3.5 h-3.5 text-[#2C6B8E]"
                  aria-hidden="true"
                />
                <span>Opening hours</span>
              </div>
              <p className="text-sm text-zinc-800 leading-relaxed tabular-nums">
                {restaurant.openingHours ||
                  "Not available – check with the restaurant"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-zinc-500 mb-1">
                Approximate meal price (before tax &amp; tip)
              </p>
              <div className="text-sm text-zinc-900 font-mono tabular-nums">
                <span className="font-semibold">{priceRangeDisplay}</span>
                <span className="text-zinc-400 mx-1.5">·</span>
                <span className="text-zinc-700">Avg {avgMealDisplay}</span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Estimate for entree, side, and drink
              </p>
            </div>
          </div>

          {/* Menu Highlights & Prices (CAD) */}
          <div className="pt-3 border-t border-zinc-100">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 mb-2">
              <Utensils
                className="w-3.5 h-3.5 text-[#B84A00]"
                aria-hidden="true"
              />
              <span>Menu highlights &amp; prices (CAD)</span>
            </div>
            {restaurant.menuHighlights.length > 0 ? (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-zinc-800">
                {restaurant.menuHighlights.map((item, index) => (
                  <li key={index} className="leading-snug">
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-600">
                Not available – check with the restaurant
              </p>
            )}
          </div>

          {/* Collapsible Dropdown: Google Rating, Reviews & Verified Social Links */}
          <div className="pt-3 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setSocialDropdownOpen((prev) => !prev)}
              aria-expanded={socialDropdownOpen}
              className="w-full flex items-center justify-between gap-3 py-2 px-3 bg-[#EEF6FA] hover:bg-[#E1EFF6] border border-[#D4E7F2] rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00]"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-zinc-900 min-w-0">
                <Star
                  className="w-4 h-4 text-[#B84A00] fill-[#B84A00] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-mono tabular-nums">
                  {restaurant.googleRating}
                </span>
                <span className="text-zinc-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-zinc-700 truncate">
                  {restaurant.reviewsCount} reviews &amp; TikTok / Instagram links
                </span>
              </div>
              {socialDropdownOpen ? (
                <ChevronUp
                  className="w-4 h-4 text-[#2C6B8E] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <ChevronDown
                  className="w-4 h-4 text-[#2C6B8E] shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>

            {socialDropdownOpen && (
              <div className="mt-3 px-1 space-y-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-800">
                  <span>
                    <strong className="font-semibold">Google rating:</strong>{" "}
                    <span className="font-mono tabular-nums">
                      {restaurant.googleRating} / 5.0
                    </span>
                  </span>
                  <span className="text-zinc-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-zinc-600 tabular-nums">
                    {restaurant.reviewsCount} reviews
                  </span>
                </div>

                {restaurant.dietaryTags.length > 0 && (
                  <p className="text-xs text-zinc-600">
                    <span className="font-medium text-zinc-900">
                      Dietary support:{" "}
                    </span>
                    {restaurant.dietaryTags.join(" · ")}
                  </p>
                )}

                <p className="text-sm text-zinc-700 leading-relaxed">
                  {restaurant.chatterNotes}
                </p>

                <div>
                  <p className="text-xs font-medium text-zinc-500 mb-1.5">
                    Verified TikTok &amp; Instagram links
                  </p>
                  {restaurant.socialLinks.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                      {restaurant.socialLinks.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B84A00] hover:text-[#963C00] hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>{link.label}</span>
                          <ExternalLink
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-600">
                      Not available – check with the restaurant
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Optional footer action when viewed inside Chatbot */}
          {isChatbot && onViewOnMap && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onViewOnMap(restaurant.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B84A00] hover:text-[#963C00] hover:underline whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inspect pin on Kingston map</span>
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
