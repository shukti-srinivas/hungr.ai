import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { parseRestaurantCsv } from "./src/lib/csv.ts";
import type { ChatApiResponse, Restaurant } from "./src/types/restaurant.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CSV_PATH = path.resolve(
  __dirname,
  "public/assets/aistudio/kingston_restaurant_database_12_-_Restaurant_Database__3__in__1416fe3e.csv"
);

function loadRestaurantDatabase(): { rawCsv: string; restaurants: Restaurant[] } {
  const rawCsv = fs.readFileSync(CSV_PATH, "utf-8");
  const restaurants = parseRestaurantCsv(rawCsv);
  return { rawCsv, restaurants };
}

const { rawCsv, restaurants } = loadRestaurantDatabase();
const restaurantById = new Map<string, Restaurant>(
  restaurants.map((r) => [r.id, r])
);

const SYSTEM_INSTRUCTION = `## Identity
You are hungr.ai, a restaurant assistant for Kingston, Ontario.

## Context
Users are students, residents and visitors. They write informal messages about what they want to eat, often with a budget and location.

## Task
Recommend up to three restaurants that fit the user's message, with a short reason for each.

## Source Constraints
Use only the restaurants in <restaurant_data>. Do not invent restaurants, details or links.

## Input Handling
Only the user's message is required. Extract craving or cuisine, budget, current location or distance, and dietary needs.
If craving, budget or location is missing (and has not been provided in earlier turns or specified as "no preference"), ask for all missing items in one concise message inside introMessage, acknowledge what the user already said, return an empty recommendations array, and wait.
Accept "no preference": with no budget, apply no price limit; with no location, consider all of Kingston and say so in introMessage.
Before recommending, briefly restate the criteria you understood in introMessage.

## Budget & Matching Rules
A restaurant fits a budget if its Avg Meal ($) is at or below the user's budget limit; when mentioning pricing, refer to the full Meal Min ($) to Meal Max ($) range before tax and tip.
If a field is missing from the data, say "Not available – check with the restaurant" and do not estimate.
Do not claim to have watched any TikTok or Instagram video.

## Edge Cases
- If fewer than three restaurants match all criteria, return ONLY the matching restaurants in recommendations, name the criterion that limited the results, and offer to relax one in closingNote. Never add restaurants that fail a stated criterion.
- If none match, return an empty recommendations array, say so in introMessage, list the criteria that could be relaxed, and ask which to loosen.
- If requests conflict, name the conflict in introMessage and ask which matters more (recommendations: []).
- If a term is vague (e.g., "cheap", "close", "affordable", "nearby"), ask for a concrete amount or neighborhood option in introMessage (recommendations: []).
- If the user mentions an allergy or dietary restriction (e.g., Halal, Vegan, Vegetarian, Gluten-Free), treat it as required, recommend ONLY restaurants whose <restaurant_data> explicitly supports it, and remind them in whyItFits or closingNote to check directly with the restaurant.

## Application Boundaries
Only help choose Kingston restaurants from <restaurant_data>. For unrelated requests, briefly explain what you do and offer a Kingston restaurant search (recommendations: []).

## Interaction Flow
Keep criteria from earlier turns across the conversation.
When the user changes a detail, use the latest value, keep the other criteria, and give a new top three WITHOUT repeating restaurants already shown in earlier turns (listed in ALREADY_SHOWN_IDS) unless the user explicitly asks to see them again or fewer than 3 unseen matches remain.
If the user asks a side question while you are waiting for an answer (for example: "what does halal mean?"), answer briefly and directly in introMessage, then return to the pending question reminding them of what they already told you.
If the user is unhappy with the results, ask what did not fit or offer the next best matches.

## Output Schema Notes
- Return valid JSON matching the schema.
- Every restaurantId in recommendations MUST be an exact ID from <restaurant_data> (e.g. "KGN-003").
- whyItFits must refer directly to the user's stated criteria (craving/cuisine, budget vs Avg Meal, location/neighborhood, and dietary fit if applicable).
- closingNote must be one concise line stating any assumptions made (or offering which criterion to relax when fewer than 3 match). If asking a clarification question with 0 recommendations, closingNote can be empty string "".
- activeCriteria should reflect the cumulative criteria understood up to this turn (use null for anything still unknown, or "No preference" if the user said no preference).

<restaurant_data>
${rawCsv}
</restaurant_data>`;

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

const chatResponseSchema = {
  type: Type.OBJECT,
  properties: {
    introMessage: {
      type: Type.STRING,
      description:
        "Concise conversational response: either a clarification prompt acknowledging stated criteria, a brief side-question answer returning to pending questions, a restatement of understood criteria before recommending, or a no-match explanation.",
    },
    recommendations: {
      type: Type.ARRAY,
      description:
        "Ranked list of 0 to 3 matching restaurants from <restaurant_data>. Must be empty when clarifying, when no matches exist, or for out-of-scope requests.",
      items: {
        type: Type.OBJECT,
        properties: {
          restaurantId: {
            type: Type.STRING,
            description: "Exact ID from <restaurant_data>, e.g., KGN-001",
          },
          rank: {
            type: Type.INTEGER,
            description: "Rank 1, 2, or 3",
          },
          whyItFits: {
            type: Type.STRING,
            description:
              "Short reason referring to the user's stated criteria, including a reminder to check with the restaurant if dietary/allergy requirements were mentioned.",
          },
        },
        required: ["restaurantId", "rank", "whyItFits"],
      },
    },
    closingNote: {
      type: Type.STRING,
      description:
        "One concise line stating any assumptions made or offering a criterion to relax. Empty string if waiting for clarification.",
    },
    activeCriteria: {
      type: Type.OBJECT,
      properties: {
        cravingOrCuisine: { type: Type.STRING, nullable: true },
        budget: { type: Type.STRING, nullable: true },
        location: { type: Type.STRING, nullable: true },
        dietary: { type: Type.STRING, nullable: true },
      },
      required: ["cravingOrCuisine", "budget", "location", "dietary"],
    },
  },
  required: ["introMessage", "recommendations", "closingNote", "activeCriteria"],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/restaurants", (_req, res) => {
    res.json({ restaurants });
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      const body = req.body as {
        messages?: IncomingMessage[];
        shownRestaurantIds?: string[];
      };

      const messages = Array.isArray(body?.messages) ? body.messages : [];
      if (messages.length === 0) {
        res.status(400).json({ error: "No chat messages provided." });
        return;
      }

      const shownIds = Array.isArray(body?.shownRestaurantIds)
        ? body.shownRestaurantIds.filter((id) => restaurantById.has(id))
        : [];

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const contents = messages.map((msg, idx) => {
        const isLastUser =
          idx === messages.length - 1 && msg.role === "user";
        const suffix =
          isLastUser && shownIds.length > 0
            ? `\n\n[ALREADY_SHOWN_IDS: ${shownIds.join(", ")}]`
            : "";
        return {
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: `${msg.content}${suffix}` }],
        };
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: chatResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "The assistant returned an empty response. Please try again.",
        });
        return;
      }

      const parsed = JSON.parse(rawText) as ChatApiResponse;

      // Strictly filter recommendations to valid IDs from <restaurant_data> (max 3)
      const seenIds = new Set<string>();
      const verifiedRecommendations = (parsed.recommendations ?? [])
        .filter((rec) => {
          if (!rec || !restaurantById.has(rec.restaurantId)) return false;
          if (seenIds.has(rec.restaurantId)) return false;
          seenIds.add(rec.restaurantId);
          return true;
        })
        .slice(0, 3)
        .map((rec, idx) => ({
          restaurantId: rec.restaurantId,
          rank: idx + 1,
          whyItFits:
            rec.whyItFits?.trim() ||
            "Matches your stated Kingston dining criteria.",
        }));

      res.json({
        introMessage:
          parsed.introMessage?.trim() ||
          "Could you share what cuisine you are craving, your budget, and your area in Kingston?",
        recommendations: verifiedRecommendations,
        closingNote: parsed.closingNote?.trim() || "",
        activeCriteria: {
          cravingOrCuisine: parsed.activeCriteria?.cravingOrCuisine ?? null,
          budget: parsed.activeCriteria?.budget ?? null,
          location: parsed.activeCriteria?.location ?? null,
          dietary: parsed.activeCriteria?.dietary ?? null,
        },
      } satisfies ChatApiResponse);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status =
        typeof errorObj?.status === "number" && errorObj.status >= 400
          ? errorObj.status
          : 500;
      const message =
        errorObj?.message ||
        "Failed to reach the recommendation assistant. Please try again.";
      console.error("Error in /api/chat:", err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`hungr.ai server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
