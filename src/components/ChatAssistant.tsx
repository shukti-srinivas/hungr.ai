import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUp, Map as MapIcon, RotateCcw } from "lucide-react";
import type {
  ActiveCriteria,
  ChatMessage,
  Restaurant,
} from "../types/restaurant.ts";
import { BrandLogo } from "./BrandLogo.tsx";
import { RestaurantProfileTile } from "./RestaurantProfileTile.tsx";

interface ChatAssistantProps {
  restaurants: Restaurant[];
  messages: ChatMessage[];
  activeCriteria: ActiveCriteria | null;
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  onOpenOnMap: (restaurantId: string) => void;
}

const STARTER_PROMPTS = [
  "Spicy dinner near Princess St under $30",
  "Vegan-friendly spot downtown, no budget limit",
  "Late-night food near Queen's campus under $25",
];

function renderTextWithRestaurantLinks(
  text: string,
  restaurants: Restaurant[],
  onOpenOnMap: (restaurantId: string) => void
) {
  if (!text || restaurants.length === 0) return text;

  const sorted = [...restaurants].sort((a, b) => b.name.length - a.name.length);
  const escapedNames = sorted.map((r) =>
    r.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escapedNames.join("|")})`, "g");
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const match = sorted.find((r) => r.name === part);
    if (!match) {
      return <Fragment key={idx}>{part}</Fragment>;
    }
    return (
      <button
        key={`${match.id}-${idx}`}
        type="button"
        onClick={() => onOpenOnMap(match.id)}
        className="font-medium text-[#B84A00] hover:text-[#963C00] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] rounded"
      >
        {part}
      </button>
    );
  });
}

export function ChatAssistant({
  restaurants,
  messages,
  activeCriteria,
  isLoading,
  onSendMessage,
  onResetChat,
  onOpenOnMap,
}: ChatAssistantProps) {
  const [input, setInput] = useState("");
  const [expandedTiles, setExpandedTiles] = useState<Record<string, boolean>>(
    {}
  );
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const restaurantMap = new Map(restaurants.map((r) => [r.id, r]));

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleTile = (key: string) => {
    setExpandedTiles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasCriteria =
    activeCriteria &&
    (activeCriteria.cravingOrCuisine ||
      activeCriteria.budget ||
      activeCriteria.location ||
      activeCriteria.dietary);

  const isInitialState = messages.length === 1;

  return (
    <div className="flex flex-col h-full bg-[#F7F7F6]">
      {/* Context Criteria Bar (only shown once criteria exist or conversation started) */}
      {(hasCriteria || messages.length > 1) && (
        <div className="bg-[#EEF6FA] border-b border-[#D4E7F2] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-zinc-700 flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="font-semibold text-[#2C6B8E]">
              Active criteria:
            </span>
            {hasCriteria ? (
              <>
                {activeCriteria.cravingOrCuisine && (
                  <span>Craving: {activeCriteria.cravingOrCuisine}</span>
                )}
                {activeCriteria.budget && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Budget: {activeCriteria.budget}</span>
                  </>
                )}
                {activeCriteria.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Area: {activeCriteria.location}</span>
                  </>
                )}
                {activeCriteria.dietary && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Dietary: {activeCriteria.dietary}</span>
                  </>
                )}
              </>
            ) : (
              <span>Tell us your craving, budget, and Kingston area</span>
            )}
          </div>

          <button
            type="button"
            onClick={onResetChat}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B84A00] hover:text-[#963C00] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] rounded"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New conversation</span>
          </button>
        </div>
      )}

      {/* Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        {isInitialState ? (
          <div className="min-h-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center py-6 space-y-7">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2">
                <BrandLogo size="sm" />
                <span className="text-xs font-medium text-zinc-500">
                  · Kingston, Ontario
                </span>
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl font-bold text-zinc-900 tracking-tight"
                style={{ textWrap: "balance" }}
              >
                {messages[0].content}
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 max-w-md mx-auto">
                Tell us what you are craving, your budget, and your area in
                Kingston.
              </p>
            </div>

            <div className="w-full space-y-3">
              <p className="text-xs text-zinc-500">
                Try an example to get started:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="text-left px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-700 bg-white border border-zinc-200 hover:border-[#B84A00] hover:text-[#B84A00] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenOnMap("")}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B84A00] hover:text-[#963C00] hover:underline whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Already know what you want? Browse the map</span>
            </button>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => {
              if (msg.id === "welcome-msg") {
                return (
                  <div key={msg.id} className="pt-2 pb-1 text-center">
                    <p className="font-display text-xl sm:text-2xl font-semibold text-zinc-800 tracking-tight">
                      {msg.content}
                    </p>
                  </div>
                );
              }

              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-xl bg-[#1E242B] text-white px-4 py-3 rounded-xl text-sm leading-relaxed">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const recs = msg.recommendations ?? [];

              return (
                <div key={msg.id} className="space-y-4">
                  <div
                    className={`max-w-2xl rounded-xl px-4 sm:px-5 py-3.5 text-sm sm:text-[15px] leading-relaxed ${
                      msg.isError
                        ? "bg-red-50 border border-red-200 text-red-900"
                        : "bg-white border border-[#D4E7F2] text-zinc-800"
                    }`}
                  >
                    <p className="whitespace-pre-line">
                      {renderTextWithRestaurantLinks(
                        msg.content,
                        restaurants,
                        onOpenOnMap
                      )}
                    </p>
                  </div>

                  {/* Staggered Recommendation Tiles (up to 3) */}
                  {recs.length > 0 && (
                    <div
                      className="space-y-3"
                      aria-label="Recommended Kingston restaurants"
                    >
                      {recs.map((rec, idx) => {
                        const restaurant = restaurantMap.get(rec.restaurantId);
                        if (!restaurant) return null;
                        const tileKey = `${msg.id}-${rec.restaurantId}`;
                        const staggerClasses =
                          idx === 0
                            ? "md:mr-10"
                            : idx === 1
                              ? "md:ml-5 md:mr-5"
                              : "md:ml-10";

                        return (
                          <div key={tileKey} className={staggerClasses}>
                            <RestaurantProfileTile
                              restaurant={restaurant}
                              whyItFits={rec.whyItFits}
                              rank={rec.rank}
                              variant="chatbot"
                              isExpanded={!!expandedTiles[tileKey]}
                              onToggleExpand={() => toggleTile(tileKey)}
                              onViewOnMap={(id) => onOpenOnMap(id)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {msg.closingNote && (
                    <p className="max-w-2xl text-xs text-zinc-600 pl-1 leading-relaxed">
                      {renderTextWithRestaurantLinks(
                        msg.closingNote,
                        restaurants,
                        onOpenOnMap
                      )}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Loading Skeleton */}
            {isLoading && (
              <div
                className="max-w-md bg-white border border-[#D4E7F2] rounded-xl px-4 py-3.5 space-y-2"
                aria-live="polite"
              >
                <div className="h-3 w-36 bg-[#D4E7F2] rounded animate-pulse" />
                <div className="h-3 w-64 bg-[#EEF6FA] rounded animate-pulse" />
              </div>
            )}

            <div ref={scrollAnchorRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="bg-white border-t border-zinc-200 px-4 sm:px-6 py-3">
        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto flex items-end gap-2.5"
        >
          <div className="flex-1">
            <label htmlFor="hungr-chat-input" className="sr-only">
              Ask hungr.ai for Kingston restaurant recommendations
            </label>
            <textarea
              id="hungr-chat-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Comfort food under $25 near Queen's campus, vegetarian options..."
              disabled={isLoading}
              className="w-full resize-none px-3.5 py-2.5 text-sm bg-[#F7F7F6] border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-[#B84A00] focus:ring-2 focus:ring-[#B84A00]/15 disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#B84A00] hover:bg-[#963C00] disabled:bg-zinc-300 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00]"
          >
            <span>Send</span>
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
