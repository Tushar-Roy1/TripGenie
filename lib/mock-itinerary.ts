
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

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const trimmedLine = rawLine.trim();

      if (!trimmedLine) continue;

      // Stop at itinerary summary.
      const summaryHeading = trimmedLine
        .replace(/[*_`]/g, "")
        .replace(/^#+\s*/, "")
        .trim();

      if (/^(?:itinerary\s+)?summary\b/i.test(summaryHeading)) {
        break;
      }

      // Detect Morning, Afternoon and Evening headings.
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

      // Only process top-level activity bullets.
      const isNestedBullet = /^\s{2,}[-*+•]\s+/.test(rawLine);

      if (isNestedBullet) continue;

      const isActivityLine =
        /^\s*[-*+•]\s+/.test(rawLine) ||
        /^\s*\d+[.)]\s+/.test(rawLine);

      if (!isActivityLine) continue;

      // Extract bold title, supporting both:
      // **Place Name:** Description
      // **Place Name:** 
      const boldTitleMatch = trimmedLine.match(
        /^(?:[-*+•]|\d+[.)])\s+\*\*(.+?)[:：]\*\*\s*(.*)$/
      );

      let name = "";
      let description = "";

      if (boldTitleMatch) {
        name = boldTitleMatch[1].trim();
        description = boldTitleMatch[2].trim();
      } else {
        // Fallback for bullets without bold titles.
        description = trimmedLine
          .replace(/^(?:[-*+•]|\d+[.)])\s+/, "")
          .replace(/\*\*/g, "")
          .replace(/__/g, "")
          .replace(/[*_`]/g, "")
          .trim();

        const labelMatch = description.match(
          /^([^:]{2,60}):\s*(.*)$/
        );

        if (labelMatch) {
          name = labelMatch[1].trim();
          description = labelMatch[2].trim();
        }
      }

      if (!name) {
        name = description
          .split(/[.!?]/)[0]
          .trim();

        name = name
          .replace(
            /^(?:Visit|Explore|Enjoy|Walk along|Take a walk along|Discover|Experience|Relax at|Dine at|Taste)\s+/i,
            ""
          )
          .split(/\s+(?:to|for|while|and)\s+/i)[0]
          .trim();

        if (name.length > 55) {
          name = name.split(/\s+/).slice(0, 6).join(" ");
        }
      }

      // Collect nested description bullets belonging to this activity.
      let j = i + 1;

      while (j < lines.length) {
        const nextRawLine = lines[j];
        const nextTrimmedLine = nextRawLine.trim();

        if (!nextTrimmedLine) {
          j++;
          continue;
        }

        // Stop at another period heading.
        const nextNormalized = nextTrimmedLine
          .replace(/^[-*+]\s*/, "")
          .replace(/[*_`#]/g, "")
          .trim();

        if (
          /^(Morning|Afternoon|Evening)(?:\s+Activities)?\s*:?\s*$/i.test(
            nextNormalized
          )
        ) {
          break;
        }

        // Stop at another top-level activity.
        const nextIsNested =
          /^\s{2,}[-*+•]\s+/.test(nextRawLine);

        const nextIsTopLevel =
          /^\s*[-*+•]\s+/.test(nextRawLine) ||
          /^\s*\d+[.)]\s+/.test(nextRawLine);

        if (nextIsTopLevel && !nextIsNested) {
          break;
        }

        if (nextIsNested) {
          const nestedDescription = nextTrimmedLine
            .replace(/^[-*+•]\s+/, "")
            .replace(/\*\*/g, "")
            .replace(/__/g, "")
            .replace(/[*_`]/g, "")
            .trim();

          if (nestedDescription) {
            description = description
              ? `${description} ${nestedDescription}`
              : nestedDescription;
          }
        }

        j++;
      }

      if (!description) {
        description = name;
      }

      // Advance past nested bullets already collected.
      i = j - 1;

      // Assign time slots.
      const availableSlots = timeSlots[currentPeriod];
      const slotIndex = counts[currentPeriod];

      const time =
        availableSlots[
          Math.min(slotIndex, availableSlots.length - 1)
        ];

      counts[currentPeriod]++;

      // Infer category using both title and description.
      const categoryText = `${name} ${description}`;

      let category = "Activity";

      if (
        /food|meal|breakfast|lunch|dinner|restaurant|café|cafe|market|seafood/i.test(
          categoryText
        )
      ) {
        category = "Food";
      } else if (
        /nature|garden|park|forest|walk|hike|lake|waterfall|beach|coastline/i.test(
          categoryText
        )
      ) {
        category = "Nature";
      } else if (
        /museum|science centre|science center|aquarium|monastery|temple|culture|heritage|historic|architecture/i.test(
          categoryText
        )
      ) {
        category = "Culture";
      } else if (
        /photo|viewpoint|sunrise|sunset|scenery|palace|tower|sightseeing/i.test(
          categoryText
        )
      ) {
        category = "Sightseeing";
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

  console.log(
    "TOTAL AI ACTIVITIES:",
    parsedDays.reduce(
      (total, day) => total + day.activities.length,
      0
    )
  );

  console.log("PARSED AI ITINERARY:", parsedDays);

  return parsedDays;
}

