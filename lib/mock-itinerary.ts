
export type Activity = {
  id: string;
  time: string;
  name: string;
  category: string;
  description: string;
  duration: string;
  estimatedCost: number | null;
  location: string;
};

export type TripDay = {
  day: number;
  title: string;
  activities: Activity[];
};

export const mockItinerary: TripDay[] = [
  {
    day: 1,
    title: "Discover the city",
    activities: [
      {
        id: "a1",
        time: "09:00",
        name: "Explore the historic district",
        category: "Culture",
        description:
          "Walk through historic streets and discover local architecture.",
        duration: "2 hours",
        estimatedCost: 0,
        location: "Historic district",
      },
      {
        id: "a2",
        time: "12:00",
        name: "Local food market",
        category: "Food",
        description:
          "Try regional dishes and explore local food stalls.",
        duration: "1.5 hours",
        estimatedCost: 15,
        location: "Central market",
      },
      {
        id: "a3",
        time: "15:00",
        name: "City viewpoint",
        category: "Sightseeing",
        description: "Enjoy panoramic views and take photos.",
        duration: "1 hour",
        estimatedCost: 10,
        location: "City viewpoint",
      },
    ],
  },
  {
    day: 2,
    title: "Nature and hidden gems",
    activities: [
      {
        id: "a4",
        time: "08:30",
        name: "Morning nature walk",
        category: "Nature",
        description:
          "Start the day with a peaceful walk through a green space.",
        duration: "2 hours",
        estimatedCost: 5,
        location: "Nature reserve",
      },
      {
        id: "a5",
        time: "12:00",
        name: "Neighborhood café",
        category: "Food",
        description:
          "Take a break and sample local coffee and snacks.",
        duration: "1 hour",
        estimatedCost: 12,
        location: "Local neighborhood",
      },
      {
        id: "a6",
        time: "14:30",
        name: "Art and culture museum",
        category: "Culture",
        description:
          "Explore the city's art, traditions, and history.",
        duration: "2 hours",
        estimatedCost: 18,
        location: "City museum",
      },
    ],
  },
];

export function parseAIItinerary(itinerary: string): TripDay[] {
  const normalized = itinerary
    .replace(/[\u00A0\u202F\u2007]/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\uFEFF/g, "");

  const daySections = normalized.split(
    /(?=^\s*(?:#{1,6}\s*)?(?:\*\*|__)?Day\s*\d+\b)/im
  );

  const parsedDays: TripDay[] = [];

  const timeSlots: Record<string, string[]> = {
    morning: ["09:00", "10:30", "11:30"],
    afternoon: ["13:00", "14:30", "16:00"],
    evening: ["18:00", "19:30", "20:30"],
  };

  for (const section of daySections) {
    const heading = section.match(
      /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?Day\s*(\d+)\b(?:\s*[:–—-]\s*(.*?))?(?:\*\*|__)?\s*$/im
    );

    if (!heading) continue;

    const dayNumber = Number(heading[1]);
    const dayTitle = heading[2]?.trim() || `Day ${dayNumber}`;

    const activities: Activity[] = [];

    const counts: Record<string, number> = {
      morning: 0,
      afternoon: 0,
      evening: 0,
    };

    let currentPeriod = "";

    const lines = section.split("\n");

    for (const line of lines) {
      const trimmedLine = line.trim();

      // Ignore empty lines and Markdown separators.
      if (
        !trimmedLine ||
        /^[-_*#`~]{2,}$/.test(trimmedLine)
      ) {
        continue;
      }

      // Stop parsing activities when the summary begins.
    // Stop parsing when any Itinerary Summary heading appears.
const summaryHeading = trimmedLine
  .replace(/[*_`]/g, "")
  .replace(/^#+\s*/, "")
  .trim();

if (/^(?:itinerary\s+)?summary\b/i.test(summaryHeading)) {
  break;
}

      // Normalize headings such as **Morning:** or * **Morning:**
      const normalizedLine = trimmedLine
        .replace(/^[-*+]\s*/, "")
        .replace(/[*_`#]/g, "")
        .trim();

      const periodMatch = normalizedLine.match(
        /^(Morning|Afternoon|Evening)(?:\s+Activities)?\s*:?\s*$/i
      );

      if (periodMatch) {
        currentPeriod = periodMatch[1].toLowerCase();
        continue;
      }

      if (!currentPeriod) continue;

      // Remove bullets, numbering and Markdown formatting.
      const cleanedLine = trimmedLine
        .replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, "")
        .replace(/\*\*/g, "")
        .replace(/__/g, "")
        .replace(/[*_`]/g, "")
        .trim();

      if (cleanedLine.length < 5) continue;

      // Ignore formatting artifacts and placeholder names.
      if (
        /^[-_*#`~]+$/.test(cleanedLine) ||
        /^PLACE\s*\d+$/i.test(cleanedLine)
      ) {
        continue;
      }

      if (/^(morning|afternoon|evening)\b/i.test(cleanedLine)) {
        continue;
      }

      // Remove optional time prefix.
      const timeMatch = cleanedLine.match(
        /^(?:\d{1,2}(?::\d{2})?\s*(?:AM|PM)?\s*[:–—-]\s*)?(.+)$/
      );

      let description = (timeMatch?.[1] || cleanedLine).trim();

      if (description.length < 3) continue;

      // Remove labels such as "Nearby attractions:".
      const labelMatch = description.match(
        /^([^:]{2,60}):\s*(.+)$/
      );

      if (labelMatch) {
        description = labelMatch[2].trim();
      }

      if (description.length < 3) continue;

      // Extract a recognizable place name when possible.
      let name = "";

      const placeMatch = description.match(
        /\b(?:in|at|along|around|through|near|toward|towards|up|to)\s+(?:the\s+)?(?:historic\s+)?([A-Z][A-Za-zÀ-ÿ'’&-]*(?:\s+[A-Z][A-Za-zÀ-ÿ'’&-]*){0,5}(?:\s+(?:National Park|Market|Stream|Tower|Palace|Village|Temple|Museum|Beach|Island|Mountain|Park|Street|Square|Hill|Lake|Garden|Station)))/i
      );

      if (placeMatch) {
        name = placeMatch[1].trim();
      } else {
        const firstSentence = description
          .split(/[.!?]/)[0]
          .trim();

        const sentence = firstSentence.replace(
          /^(?:Start your journey with|Start your day with|Kick off your day with|Begin your day with|Head toward|Head to|Visit|Explore|Enjoy|Take a walk along|Walk along|Wander through|Stroll through|Grab|Try|Sample|Have|Stop by)\s+/i,
          ""
        );

        name = sentence
          .split(/\s+(?:to|for|while|and)\s+/i)[0]
          .trim();

        if (name.length > 55) {
          name = name.split(/\s+/).slice(0, 6).join(" ");
        }

        name = name.charAt(0).toUpperCase() + name.slice(1);
      }

      if (!name || name.length < 3) {
        name = "Travel Activity";
      }

      // Assign time slots.
      const availableSlots = timeSlots[currentPeriod];
      const slotIndex = counts[currentPeriod];

      const time =
        availableSlots[
          Math.min(slotIndex, availableSlots.length - 1)
        ];

      counts[currentPeriod]++;

      // Infer activity category.
      let category = "Activity";

      if (
        /food|meal|breakfast|lunch|dinner|restaurant|café|cafe|market/i.test(
          description
        )
      ) {
        category = "Food";
      } else if (
        /photo|viewpoint|sunrise|sunset|scenery|palace|tower|sightseeing/i.test(
          description
        )
      ) {
        category = "Sightseeing";
      } else if (
        /nature|garden|park|forest|walk|hike|lake|waterfall/i.test(
          description
        )
      ) {
        category = "Nature";
      } else if (
        /museum|monastery|temple|culture|heritage|historic|architecture/i.test(
          description
        )
      ) {
        category = "Culture";
      }

      activities.push({
        id: crypto.randomUUID(),
        time,
        name,
        category,
        description,
        duration: "Not specified",
        estimatedCost: null,
        location: name,
      });
    }

    if (activities.length > 0) {
      parsedDays.push({
        day: dayNumber,
        title: dayTitle,
        activities,
      });
    }
  }

  return parsedDays;
}
