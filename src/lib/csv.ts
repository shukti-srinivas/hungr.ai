import type { Restaurant, SocialLink } from "../types/restaurant.ts";

/**
 * RFC-4180 compliant CSV parser supporting quoted multiline fields and escaped quotes.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentRow.push(currentField);
        currentField = "";
      } else if (char === "\r" && nextChar === "\n") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
        i++;
      } else if (char === "\n" || char === "\r") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim().length > 0));
}

function parseDollarValue(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseSocialLinks(raw: string): SocialLink[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const urls = trimmed.match(/https?:\/\/[^\s,]+/g) ?? [];
  const seen = new Set<string>();
  const links: SocialLink[] = [];

  for (const rawUrl of urls) {
    const url = rawUrl.trim();
    if (seen.has(url)) continue;
    seen.add(url);

    let platform: SocialLink["platform"] = "Link";
    if (url.includes("tiktok.com")) {
      platform = "TikTok";
    } else if (url.includes("instagram.com")) {
      platform = "Instagram";
    }

    const platformCount =
      links.filter((l) => l.platform === platform).length + 1;
    const label =
      platform === "Link"
        ? `Source Link ${platformCount}`
        : `${platform} ${platformCount}`;

    links.push({ platform, label, url });
  }

  return links;
}

function parseDietaryAndChatter(raw: string): {
  dietaryTags: string[];
  chatterNotes: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      dietaryTags: [],
      chatterNotes: "Not available – check with the restaurant",
    };
  }

  const bracketMatch = trimmed.match(/^\[([^\]]+)\]\s*(.*)$/s);
  if (bracketMatch) {
    const tags = bracketMatch[1]
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const notes = bracketMatch[2].trim();
    return {
      dietaryTags: tags,
      chatterNotes: notes || "Not available – check with the restaurant",
    };
  }

  return {
    dietaryTags: [],
    chatterNotes: trimmed,
  };
}

function parseMenuHighlights(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  // Split on ", " when followed by an item name rather than inside parentheses
  const items: string[] = [];
  let current = "";
  let parenDepth = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "(") parenDepth++;
    if (ch === ")" && parenDepth > 0) parenDepth--;

    if (ch === "," && parenDepth === 0) {
      if (current.trim()) items.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(current.trim());

  return items;
}

export function parseRestaurantCsv(csvText: string): Restaurant[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  const indexOf = (name: string) => headers.indexOf(name);

  const idx = {
    id: indexOf("ID"),
    source: indexOf("Record Source"),
    name: indexOf("Restaurant Name"),
    neighborhood: indexOf("UI Neighborhood Chip"),
    address: indexOf("Street Address"),
    cuisine: indexOf("Primary Cuisine"),
    tier: indexOf("Price Tier"),
    min: indexOf("Meal Min ($)"),
    max: indexOf("Meal Max ($)"),
    avg: indexOf("Avg Meal ($)"),
    rating: indexOf("Google Rating"),
    reviews: indexOf("Reviews"),
    hours: indexOf("Opening Hours"),
    menu: indexOf("Menu Highlights & Prices (CAD)"),
    chatter: indexOf("Dietary & Online Chatter / Reviews"),
    links: indexOf("TikTok / Instagram Links & Search Handles"),
  };

  return rows.slice(1).map((row) => {
    const get = (i: number) =>
      i >= 0 && i < row.length ? row[i].trim() : "";

    const minRaw = get(idx.min) || "Not available – check with the restaurant";
    const maxRaw = get(idx.max) || "Not available – check with the restaurant";
    const avgRaw = get(idx.avg) || "Not available – check with the restaurant";
    const menuRaw = get(idx.menu);
    const chatterRaw = get(idx.chatter);
    const { dietaryTags, chatterNotes } = parseDietaryAndChatter(chatterRaw);

    return {
      id: get(idx.id),
      recordSource: get(idx.source),
      name: get(idx.name) || "Not available – check with the restaurant",
      neighborhood:
        get(idx.neighborhood) || "Not available – check with the restaurant",
      streetAddress:
        get(idx.address) || "Not available – check with the restaurant",
      primaryCuisine:
        get(idx.cuisine) || "Not available – check with the restaurant",
      priceTier: get(idx.tier) || "Not available – check with the restaurant",
      mealMinText: minRaw,
      mealMaxText: maxRaw,
      avgMealText: avgRaw,
      mealMin: parseDollarValue(minRaw),
      mealMax: parseDollarValue(maxRaw),
      avgMeal: parseDollarValue(avgRaw),
      googleRating:
        get(idx.rating) || "Not available – check with the restaurant",
      reviewsCount:
        get(idx.reviews) || "Not available – check with the restaurant",
      openingHours:
        get(idx.hours) || "Not available – check with the restaurant",
      menuHighlights: parseMenuHighlights(menuRaw),
      menuHighlightsRaw:
        menuRaw || "Not available – check with the restaurant",
      dietaryTags,
      chatterNotes,
      dietaryAndChatterRaw: chatterRaw,
      socialLinks: parseSocialLinks(get(idx.links)),
    };
  });
}
