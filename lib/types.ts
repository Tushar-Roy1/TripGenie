
export type Attraction = {
  id: string;
  name: string;
  position: [number, number] | null;
  category: string;
  address: string | null;
  website: string | null;
  openingHours: string | null;

  // Identifies AI-generated activities
  source?: "ai" | "geoapify";

  description?: string;
  time?: string;
  duration?: string;
  estimatedCost?: number | null;

  // AI itinerary day information
  day?: number;
  dayLocation?: string;
};
