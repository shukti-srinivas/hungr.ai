export const NEIGHBORHOOD_CHIPS = [
  "All Kingston",
  "Near Campus / Union St",
  "Downtown / Princess St",
  "Downtown / Waterfront & King St",
  "Midtown / Centre St",
] as const;

export type NeighborhoodChip = (typeof NEIGHBORHOOD_CHIPS)[number];

export interface SocialLink {
  platform: "TikTok" | "Instagram" | "Link";
  label: string;
  url: string;
}

export interface Restaurant {
  id: string;
  recordSource: string;
  name: string;
  neighborhood: string;
  streetAddress: string;
  primaryCuisine: string;
  priceTier: string;
  mealMinText: string;
  mealMaxText: string;
  avgMealText: string;
  mealMin: number | null;
  mealMax: number | null;
  avgMeal: number | null;
  googleRating: string;
  reviewsCount: string;
  openingHours: string;
  menuHighlights: string[];
  menuHighlightsRaw: string;
  dietaryTags: string[];
  chatterNotes: string;
  dietaryAndChatterRaw: string;
  socialLinks: SocialLink[];
}

export interface ActiveCriteria {
  cravingOrCuisine: string | null;
  budget: string | null;
  location: string | null;
  dietary: string | null;
}

export interface ChatRecommendation {
  restaurantId: string;
  rank: number;
  whyItFits: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: ChatRecommendation[];
  closingNote?: string;
  activeCriteria?: ActiveCriteria;
  isError?: boolean;
}

export interface ChatApiResponse {
  introMessage: string;
  recommendations: ChatRecommendation[];
  closingNote: string;
  activeCriteria: ActiveCriteria;
}
