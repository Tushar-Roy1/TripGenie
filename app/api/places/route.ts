
import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";

type GeoapifyFeature = {
  properties?: {
    place_id?: string;
    name?: string;
    categories?: string[];
    formatted?: string;
    address_line1?: string;
    address_line2?: string;
    website?: string;
    opening_hours?: string;
  };
  geometry?: {
    coordinates?: [number, number];
  };
};

type GeocodeResult = {
  lat?: number;
  lon?: number;
  formatted?: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  "tourism.attraction": "Tourist Attraction",
  "tourism.sights": "Landmark",
  "entertainment.museum": "Museum",
  "entertainment.culture": "Cultural Site",
  "building.historic": "Historic Building",
  heritage: "Heritage Site",
  "leisure.park": "Park",
};

const CATEGORY_PRIORITY = [
  "entertainment.museum",
  "heritage",
  "tourism.attraction",
  "tourism.sights",
  "entertainment.culture",
  "building.historic",
  "leisure.park",
];

const CATEGORIES = CATEGORY_PRIORITY.join(",");

const UNWANTED_NAME_PATTERN =
  /\b(anchor|dredger|boiler|machinery|factory|industrial|workshop|warehouse|power station|substation|plant|quarry|mine|construction|pipeline|sewage|water treatment|pump house|railway signal|signal box|transformer|depot|shipyard|port equipment)\b/i;

function getCategory(categories: string[] = []) {
  for (const category of CATEGORY_PRIORITY) {
    if (categories.includes(category)) {
      return CATEGORY_LABELS[category];
    }
  }

  return null;
}

function getAttractionScore(category: string) {
  const scores: Record<string, number> = {
    Museum: 7,
    "Heritage Site": 6,
    "Tourist Attraction": 6,
    Landmark: 5,
    "Cultural Site": 4,
    "Historic Building": 4,
    Park: 3,
  };

  return scores[category] ?? 0;
}

function isUsefulAttraction(
  name: string,
  categories: string[] = []
) {
  const cleanedName = name.trim();

  if (!cleanedName || cleanedName.length < 3) {
    return false;
  }

  if (/^PA[_-]?\d+$/i.test(cleanedName)) {
    return false;
  }

  if (UNWANTED_NAME_PATTERN.test(cleanedName)) {
    return false;
  }

  const unwantedNames = [
    "unknown",
    "unnamed",
    "attraction",
    "tourism",
    "point of interest",
    "landmark",
  ];

  if (unwantedNames.includes(cleanedName.toLowerCase())) {
    return false;
  }

  return categories.some((category) =>
    CATEGORY_PRIORITY.includes(category)
  );
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const query = searchParams.get("q")?.trim();

    let lat = Number(searchParams.get("lat"));
    let lon = Number(searchParams.get("lon"));
    let locationName = "";

    const apiKey = process.env.GEOAPIFY_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Geoapify API key is not configured." },
        { status: 500 }
      );
    }

    // Search by location name.
    if (query) {
      const geocodeParams = new URLSearchParams({
        text: query,
        format: "json",
        limit: "1",
        apiKey,
      });

      const geocodeResponse = await fetch(
        `https://api.geoapify.com/v1/geocode/search?${geocodeParams}`,
        { signal: AbortSignal.timeout(10000) }
      );

      if (!geocodeResponse.ok) {
        throw new Error("Unable to locate the requested place.");
      }

      const geocodeData: {
        results?: GeocodeResult[];
      } = await geocodeResponse.json();

      const result = geocodeData.results?.[0];

   if (
  !result ||
  !Number.isFinite(result.lat) ||
  !Number.isFinite(result.lon)
) {
  return NextResponse.json({
    location: {
      name: query,
      lat: null,
      lon: null,
    },
    attractions: [],
    count: 0,
    message: `No location found for ${query}.`,
  });
}

      lat = result.lat!;
      lon = result.lon!;
      locationName = result.formatted || query;
    }

    // Validate coordinates.
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return NextResponse.json(
        {
          error:
            "Valid latitude and longitude or a place query are required.",
        },
        { status: 400 }
      );
    }

    // Search nearby tourist attractions.
    const params = new URLSearchParams({
      categories: CATEGORIES,
      filter: `circle:${lon},${lat},7000`,
      bias: `proximity:${lon},${lat}`,
      limit: "50",
      apiKey,
    });

    const response = await fetch(
      `https://api.geoapify.com/v2/places?${params}`,
      {
        signal: AbortSignal.timeout(10000),
        next: { revalidate: 3600 },
      }
    );

    if (!response.ok) {
      throw new Error(`Geoapify returned ${response.status}`);
    }

    const data: {
      features?: GeoapifyFeature[];
    } = await response.json();

    const seen = new Set<string>();

    const attractions = (data.features ?? [])
      .map((feature) => {
        const properties = feature.properties;
        const coordinates = feature.geometry?.coordinates;

        if (
          !properties?.place_id ||
          !properties.name ||
          !coordinates ||
          coordinates.length < 2
        ) {
          return null;
        }

        const name = properties.name.trim();
        const categories = properties.categories ?? [];

        if (!isUsefulAttraction(name, categories)) {
          return null;
        }

        const category = getCategory(categories);

        if (!category) {
          return null;
        }

        const [longitude, latitude] = coordinates;

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude)
        ) {
          return null;
        }

        if (seen.has(properties.place_id)) {
          return null;
        }

        seen.add(properties.place_id);

        const address =
          properties.formatted ||
          [
            properties.address_line1,
            properties.address_line2,
          ]
            .filter(Boolean)
            .join(", ");

        return {
          id: properties.place_id,
          name,
          position: [latitude, longitude] as [number, number],
          category,
          address: address || null,
          website: properties.website || null,
          openingHours: properties.opening_hours || null,
          score: getAttractionScore(category),
        };
      })
      .filter(
        (place): place is NonNullable<typeof place> =>
          place !== null
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 15)
      .map(({ score, ...place }) => place);

    return NextResponse.json({
      location: {
        name: locationName || query || "Selected coordinates",
        lat,
        lon,
      },
      attractions,
      count: attractions.length,
    });
  } catch (error) {
    unstable_rethrow(error);

    console.error("Places API error:", error);

    return NextResponse.json(
      { error: "Unable to fetch attractions right now." },
      { status: 502 }
    );
  }
}
