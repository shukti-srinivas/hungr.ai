import { useCallback, useEffect, useState } from "react";
import { Columns2, MapPin, MessageSquare } from "lucide-react";
import { BrandLogo } from "./components/BrandLogo.tsx";
import { ChatAssistant } from "./components/ChatAssistant.tsx";
import { KingstonMap } from "./components/KingstonMap.tsx";
import type {
  ActiveCriteria,
  ChatApiResponse,
  ChatMessage,
  Restaurant,
} from "./types/restaurant.ts";

type WorkspaceView = "chat" | "map" | "split";

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: "welcome-msg",
  role: "assistant",
  content: "What would you like to eat today?",
};

export default function App() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Default screen on launch is the AI chatbot
  const [activeView, setActiveView] = useState<WorkspaceView>("chat");
  const [selectedMapRestaurantId, setSelectedMapRestaurantId] = useState<
    string | null
  >(null);

  // Preserved chat state across view switches
  const [messages, setMessages] = useState<ChatMessage[]>([
    INITIAL_WELCOME_MESSAGE,
  ]);
  const [activeCriteria, setActiveCriteria] = useState<ActiveCriteria | null>(
    null
  );
  const [shownRestaurantIds, setShownRestaurantIds] = useState<string[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const loadRestaurants = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const res = await fetch("/api/restaurants");
      if (!res.ok) {
        throw new Error(`Failed to load restaurants (${res.status})`);
      }
      const data = (await res.json()) as { restaurants: Restaurant[] };
      setRestaurants(data.restaurants ?? []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load Kingston data.";
      setDataError(msg);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatLoading(true);

    try {
      const payloadMessages = nextHistory
        .filter((m) => !m.isError)
        .map((m) => {
          const recNames = (m.recommendations ?? [])
            .map((r) => {
              const found = restaurants.find(
                (rest) => rest.id === r.restaurantId
              );
              return found
                ? `${r.restaurantId} (${found.name})`
                : r.restaurantId;
            })
            .join(", ");
          const serializedContent =
            m.role === "assistant" && recNames
              ? `${m.content}\n[Recommended: ${recNames}]`
              : m.content;
          return {
            role: m.role,
            content: serializedContent,
          };
        });

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: payloadMessages,
          shownRestaurantIds,
        }),
      });

      const data = (await res.json()) as ChatApiResponse & { error?: string };

      if (!res.ok) {
        throw new Error(
          data?.error || `Assistant request failed (${res.status})`
        );
      }

      const newlyShown = (data.recommendations ?? []).map(
        (r) => r.restaurantId
      );
      if (newlyShown.length > 0) {
        setShownRestaurantIds((prev) =>
          Array.from(new Set([...prev, ...newlyShown]))
        );
      }

      if (data.activeCriteria) {
        setActiveCriteria(data.activeCriteria);
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.introMessage,
        recommendations: data.recommendations ?? [],
        closingNote: data.closingNote ?? "",
        activeCriteria: data.activeCriteria,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : "Unable to reach the assistant right now.";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: errMsg,
          isError: true,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setActiveCriteria(null);
    setShownRestaurantIds([]);
  };

  const handleOpenOnMap = (restaurantId: string) => {
    if (restaurantId) {
      setSelectedMapRestaurantId(restaurantId);
    }
    setActiveView((prev) => (prev === "split" ? "split" : "map"));
  };

  return (
    <div className="h-dvh flex flex-col bg-[#F7F7F6] text-zinc-900 overflow-hidden">
      {/* Top Bar Contract: Logo wordmark — Nav links — 1 primary action */}
      <header className="bg-white border-b border-zinc-200 px-4 sm:px-6 h-12 sm:h-14 flex items-center justify-between gap-8 shrink-0">
        <a
          href="#assistant"
          aria-label="hungr.ai home"
          onClick={(e) => {
            e.preventDefault();
            setActiveView("chat");
          }}
          className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] rounded"
        >
          <BrandLogo />
        </a>

        <p className="hidden sm:block font-display text-sm font-medium text-zinc-600 tracking-tight whitespace-nowrap">
          Less deciding, more eating.
        </p>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              setActiveView((prev) => (prev === "map" ? "chat" : "map"))
            }
            className="px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-medium text-white bg-[#B84A00] hover:bg-[#963C00] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00]"
          >
            {activeView === "map" ? "Ask Assistant" : "Explore Map"}
          </button>
        </div>
      </header>

      {/* Workspace Mode Bar (View Switcher preserving conversation state) */}
      <div className="bg-white border-b border-zinc-200 px-4 sm:px-6 py-1.5 flex items-center justify-between gap-4 shrink-0">
        <div
          className="inline-flex items-center gap-1 p-1 bg-[#EEF6FA] border border-[#D4E7F2] rounded-lg"
          role="group"
          aria-label="Workspace view mode"
        >
          <button
            type="button"
            onClick={() => setActiveView("chat")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] ${
              activeView === "chat"
                ? "bg-white text-[#B84A00] shadow-xs"
                : "text-zinc-700 hover:text-zinc-900"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AI Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("map")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] ${
              activeView === "map"
                ? "bg-white text-[#B84A00] shadow-xs"
                : "text-zinc-700 hover:text-zinc-900"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kingston Map</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("split")}
            className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A00] ${
              activeView === "split"
                ? "bg-white text-[#B84A00] shadow-xs"
                : "text-zinc-700 hover:text-zinc-900"
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Split View</span>
          </button>
        </div>

        <p className="hidden sm:block text-xs text-zinc-500 whitespace-nowrap truncate">
          Kingston, ON · {restaurants.length} local spots indexed
        </p>
      </div>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0">
        {dataLoading ? (
          <div className="h-full flex items-center justify-center p-6">
            <div className="space-y-3 w-full max-w-md bg-white border border-zinc-200 rounded-xl p-6">
              <div className="h-4 w-48 bg-zinc-200 rounded animate-pulse" />
              <div className="h-3 w-full bg-zinc-100 rounded animate-pulse" />
              <div className="h-3 w-5/6 bg-zinc-100 rounded animate-pulse" />
            </div>
          </div>
        ) : dataError ? (
          <div className="h-full flex items-center justify-center p-6">
            <div className="max-w-md bg-white border border-red-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-red-900">
                Could not load Kingston restaurant database
              </h2>
              <p className="text-sm text-red-700">{dataError}</p>
              <button
                type="button"
                onClick={loadRestaurants}
                className="px-4 py-2 text-xs font-medium text-white bg-[#B84A00] hover:bg-[#963C00] rounded-lg transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        ) : activeView === "split" ? (
          <div className="h-full grid grid-cols-12">
            <section
              className="col-span-5 h-full min-h-0 border-r border-zinc-200"
              aria-label="AI Restaurant Assistant"
            >
              <ChatAssistant
                restaurants={restaurants}
                messages={messages}
                activeCriteria={activeCriteria}
                isLoading={chatLoading}
                onSendMessage={handleSendMessage}
                onResetChat={handleResetChat}
                onOpenOnMap={handleOpenOnMap}
              />
            </section>
            <section
              className="col-span-7 h-full min-h-0"
              aria-label="Interactive Kingston Map"
            >
              <KingstonMap
                restaurants={restaurants}
                selectedRestaurantId={selectedMapRestaurantId}
                onSelectRestaurant={setSelectedMapRestaurantId}
              />
            </section>
          </div>
        ) : activeView === "map" ? (
          <KingstonMap
            restaurants={restaurants}
            selectedRestaurantId={selectedMapRestaurantId}
            onSelectRestaurant={setSelectedMapRestaurantId}
          />
        ) : (
          <ChatAssistant
            restaurants={restaurants}
            messages={messages}
            activeCriteria={activeCriteria}
            isLoading={chatLoading}
            onSendMessage={handleSendMessage}
            onResetChat={handleResetChat}
            onOpenOnMap={handleOpenOnMap}
          />
        )}
      </main>
    </div>
  );
}
