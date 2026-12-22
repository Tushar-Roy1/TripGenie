
"use client";

import type { Attraction } from "@/lib/types";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import MarkerClusterGroup from "react-leaflet-cluster";
import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect, useState } from "react";
import { CalendarDays, Search } from "lucide-react";

// Geocoding result type
type GeoResult = {
  lat: string;
  lon: string;
  display_name: string;
  type?: string;
};

// Places API response
type PlacesResponse = {
  attractions: Attraction[];
  count: number;
  error?: string;
};

function hasPosition(
  attraction: Attraction
): attraction is Attraction & {
  position: [number, number];
} {
  return attraction.position !== null;
}

// AI itinerary location type
type DayLocation = {
  day: number;
  name: string;
};

type DayAttraction = Attraction & {
  day: number;
  dayLocation: string;
};

// Normalize attraction names so punctuation and spacing do not affect matching.
function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Compare names to catch small spelling differences from places data providers.
function calculateNameSimilarity(a: string, b: string): number {
  const first = normalizeName(a);
  const second = normalizeName(b);

  if (first === second) return 1;
  if (!first || !second) return 0;

  const matrix = Array.from(
    { length: first.length + 1 },
    () => Array(second.length + 1).fill(0)
  );

  for (let i = 0; i <= first.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= second.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= first.length; i++) {
    for (let j = 1; j <= second.length; j++) {
      const cost = first[i - 1] === second[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  const distance = matrix[first.length][second.length];
  return 1 - distance / Math.max(first.length, second.length);
}

// Remove likely duplicates while preserving the first result.
function removeDuplicateAttractions(
  attractions: DayAttraction[]
): DayAttraction[] {
  const unique: DayAttraction[] = [];

  for (const attraction of attractions) {
    const duplicate = unique.some((existing) => {
      const sameLocation =
        existing.dayLocation.trim().toLowerCase() ===
        attraction.dayLocation.trim().toLowerCase();

      const sameCategory =
        existing.category.trim().toLowerCase() ===
        attraction.category.trim().toLowerCase();

      const similarName =
        calculateNameSimilarity(existing.name, attraction.name) >= 0.82;

      return sameLocation && sameCategory && similarName;
    });

    if (!duplicate) {
      unique.push(attraction);
    }
  }

  return unique;
}

// Extract day-wise locations from AI itinerary


function extractDayLocations(itinerary: string): DayLocation[] {
  const normalized = itinerary
    .replace(/[\u00A0\u202F\u2007]/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\uFEFF/g, "");

  const matches = normalized.matchAll(
    /^#{1,3}\s*Day\s*(\d+)\s*[–—-]\s*(.+)$/gim
  );

  return Array.from(matches, (match) => ({
    day: Number(match[1]),
    name: match[2]
      .trim()
      .replace(/\s*\([^)]*\)/g, "")
      .trim(),
  }));
}



// Destination marker
const destinationIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width:38px;
      height:38px;
      border-radius:50%;
      background:#e84b4b;
      color:white;
      border:3px solid white;
      box-shadow:0 3px 10px #0004;
      display:flex;
      align-items:center;
      justify-content:center;
      font-size:19px;
    ">★</div>
  `,
  iconSize: [38, 38],
  iconAnchor: [19, 19],
});

// Attraction marker based on category
function getAttractionIcon(category: string) {
  const normalized = category.toLowerCase();

  let emoji = "📍";
  let background = "#6558e8";

  if (normalized.includes("museum")) {
    emoji = "🏛️";
    background = "#2563eb";
  } else if (
    normalized.includes("landmark") ||
    normalized.includes("historic")
  ) {
    emoji = "🏰";
    background = "#d97706";
  } else if (
    normalized.includes("park") ||
    normalized.includes("garden")
  ) {
    emoji = "🌳";
    background = "#16a34a";
  } else if (
    normalized.includes("cultural") ||
    normalized.includes("heritage")
  ) {
    emoji = "🎭";
    background = "#9333ea";
  } else if (normalized.includes("tourist")) {
    emoji = "📸";
    background = "#db2777";
  }

  return L.divIcon({
    className: "",
    html: `
      <div style="
        width:32px;
        height:32px;
        border-radius:50%;
        background:${background};
        color:white;
        border:3px solid white;
        box-shadow:0 2px 8px #0004;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:15px;
      ">${emoji}</div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

// Update map when destination changes
function MapUpdater({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center[0], center[1], zoom]);

  return null;
}

// Focus map on selected attraction
function MapFocus({
  position,
  selectedId,
}: {
  position: [number, number] | null;
  selectedId: string | null;
}) {
  const map = useMap();

  const lat = position?.[0];
  const lon = position?.[1];

  useEffect(() => {
    if (
      !selectedId ||
      lat === undefined ||
      lon === undefined
    ) {
      return;
    }

    map.flyTo([lat, lon], 18, {
      animate: true,
      duration: 1.5,
    });
  }, [map, selectedId, lat, lon]);

  return null;
}

// TripMap component
export default function TripMap({
  destination,
  startDate,
  endDate,
  tripDays,
  itinerary,
  selectedAttractions,
  onAddAttraction,
  onRemoveAttraction,
}: {
  destination: string;
  startDate: string;
  endDate: string;
  tripDays: number;
  itinerary: string;
  selectedAttractions: Attraction[];
  onAddAttraction: (attraction: Attraction, day: number) => void;
  onRemoveAttraction: (id: string) => void;
}) {
  const [searchResult, setSearchResult] =
    useState<GeoResult | null>(null);

  const [loading, setLoading] = useState(false);

  const [attractionsLoading, setAttractionsLoading] =
    useState(false);

  const [error, setError] = useState("");

  const [searchedDestination, setSearchedDestination] =
    useState("");

  const [attractions, setAttractions] =
    useState<DayAttraction[]>([]);

  const [selectedAttraction, setSelectedAttraction] =
    useState<string | null>(null);
    const [showDaySelector, setShowDaySelector] = useState(false);

const [selectedDay, setSelectedDay] = useState(1);

const [pendingAttraction, setPendingAttraction] =
  useState<Attraction | null>(null);

  const [focusedPosition, setFocusedPosition] =
    useState<[number, number] | null>(null);

  // Currently selected attraction
  const selectedPlace = attractions.find(
    (attraction) => attraction.id === selectedAttraction
  );

  // Check whether attraction is already in itinerary
  function isAdded(id: string) {
    return selectedAttractions.some(
      (item) => item.id === id
    );
  }

  // Add attraction to shared itinerary
function addToItinerary(id: string) {
  const attraction = attractions.find(
    (item) => item.id === id
  );

  if (attraction && !isAdded(id)) {
    setPendingAttraction(attraction);
    setSelectedDay(1);
    setShowDaySelector(true);
  }
}

  // Fetch attractions from Geoapify backend
  async function findAttractions(lat: number, lon: number) {
    setAttractionsLoading(true);
    setAttractions([]);
    setError("");

    try {
      const response = await fetch(
        `/api/places?lat=${lat}&lon=${lon}`
      );

      const data: PlacesResponse = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to fetch attractions."
        );
      }

      const results: DayAttraction[] = (data.attractions ?? []).map(
        (attraction) => ({
          ...attraction,
          day: 1,
          dayLocation: destination,
        })
      );

      const uniqueResults = removeDuplicateAttractions(results);
      setAttractions(uniqueResults);

      if (uniqueResults.length === 0) {
        setError("No tourist attractions found nearby.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load attractions."
      );
    } finally {
      setAttractionsLoading(false);
    }
  }

  // Find destination coordinates

// Find destination and attractions for each AI itinerary location
async function findDestination() {
  const query = destination.trim();

  if (!query) {
    setError("Please enter a destination first.");
    return;
  }

  setLoading(true);
  setError("");
  setAttractions([]);
  setSearchResult(null);
  setSearchedDestination("");
  setSelectedAttraction(null);
  setFocusedPosition(null);

  try {
    // First, find the main destination coordinates
    const params = new URLSearchParams({
      q: query,
      format: "jsonv2",
      limit: "1",
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error("Destination service is unavailable.");
    }

    const results: GeoResult[] = await response.json();

    if (results.length === 0) {
      throw new Error("Destination not found. Try another location.");
    }

    const location = results[0];

    setSearchResult(location);

    // Extract locations from the AI-generated itinerary
    const dayLocations = extractDayLocations(itinerary);

    // Fallback to the main destination if no day headings are found
    if (dayLocations.length === 0) {
      setSearchedDestination(query);

      await findAttractions(
        Number(location.lat),
        Number(location.lon)
      );

      return;
    }

    setAttractionsLoading(true);

    // Search Geoapify for each day's location
 
const dayResults = await Promise.all(
  dayLocations.map(async (dayLocation) => {
    const placeQuery = `${dayLocation.name}, ${destination}`;

    try {
      const placesResponse = await fetch(
        `/api/places?q=${encodeURIComponent(placeQuery)}`
      );

      const data: PlacesResponse = await placesResponse.json();

      if (!placesResponse.ok) {
        throw new Error(
          data.error ||
            `Unable to find places near ${dayLocation.name}.`
        );
      }

      return (data.attractions ?? []).map((attraction) => ({
        ...attraction,
        day: dayLocation.day,
        dayLocation: dayLocation.name,
      })) as DayAttraction[];

    } catch (error) {
      console.error(
        `Attraction search failed for Day ${dayLocation.day}:`,
        error
      );

      return [];
    }
  })
);


    // Combine results and remove likely duplicates by name and location.
    
const combinedResults = dayResults.flat();

// Remove duplicates while preserving day-wise grouping
const uniqueResults = removeDuplicateAttractions(combinedResults);

// Sort attractions by itinerary day
uniqueResults.sort((a, b) => a.day - b.day);

setAttractions(uniqueResults);

    setSearchedDestination(
      dayLocations.map((item) => item.name).join(", ")
    );

    if (uniqueResults.length === 0) {
      setError("No attractions found for the itinerary locations.");
    }

  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong."
    );
  } finally {
    setAttractionsLoading(false);
    setLoading(false);
  }
}


  // Calculate map center
  const center: [number, number] = searchResult
    ? [
        Number(searchResult.lat),
        Number(searchResult.lon),
      ]
    : [10.8505, 76.2711];

  const zoom = searchResult
    ? searchResult.type === "country"
      ? 5
      : searchResult.type === "state"
        ? 7
        : 12
    : 7;

  return (
    <section className="map-card">

      {/* Map heading */}
      <div className="map-card-heading">
        <div>
          <h3>Trip map</h3>

          <p>
            {searchResult
              ? searchResult.display_name
              : `Search for ${destination || "a destination"}`}
          </p>
        </div>

        <span className="map-status">
          {searchResult
            ? "Location found"
            : "Search required"}
        </span>
      </div>

      {/* Trip date and duration summary */}
      <div className="trip-date-summary">
        <CalendarDays size={16} />

        <span>
          {tripDays} {tripDays === 1 ? "day" : "days"} trip
          {" · "}
          {startDate} to {endDate}
        </span>
      </div>

      {/* Destination search button */}
      <button
        type="button"
        onClick={findDestination}
        disabled={loading}
        className="add-itinerary-button"
      >
        <Search size={16} />

        {loading
          ? "Finding destination..."
          : "Find destination on map"}
      </button>

      {/* Error message */}
      {error && (
        <p role="alert" className="map-disclaimer">
          {error}
        </p>
      )}

      {/* Interactive map */}
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="trip-map"
      >
        <MapUpdater
          center={center}
          zoom={zoom}
        />

        <MapFocus
          position={focusedPosition}
          selectedId={selectedAttraction}
        />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {/* Destination marker */}
        {searchResult && (
          <Marker
            position={center}
            icon={destinationIcon}
          >
            <Popup>
              <strong>{searchedDestination}</strong>
              <br />
              Destination
            </Popup>
          </Marker>
        )}

        {/* Clustered attraction markers */}
        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={50}
          spiderfyOnMaxZoom
          showCoverageOnHover={false}
          zoomToBoundsOnClick
        >
         {attractions.map((attraction) => {
  if (!attraction.position) return null;

  return (
    <Marker
      key={attraction.id}
      position={attraction.position}
      icon={getAttractionIcon(attraction.category)}
      eventHandlers={{
        click: () => {
          setSelectedAttraction(attraction.id);
          setFocusedPosition(attraction.position);
        },
      }}
    >
      {/* Keep your existing Marker children here */}
    </Marker>
  );
})}
        </MarkerClusterGroup>
      </MapContainer>

      {/* Attraction list */}
      <div className="attractions-section">
        <div className="attractions-heading">
          <div>
            <h3>Explore attractions</h3>

            <p>
              {attractions.length} places found near{" "}
              {searchedDestination}
            </p>
          </div>
        </div>

        {attractionsLoading ? (
          <p>Loading attractions...</p>
        ) : attractions.length > 0 ? (
          <div className="day-attractions-list">
            {Array.from(
              new Set(attractions.map((attraction) => attraction.day))
            )
              .sort((a, b) => a - b)
              .map((day) => {
                const dayAttractions = attractions.filter(
                  (attraction) => attraction.day === day
                );

                const dayLocation =
                  dayAttractions[0]?.dayLocation || "Trip location";

                return (
                  <section
  key={`day-${day}-${dayLocation}`}
  className="day-attraction-group"
>
                    <h4>
                      Day {day} — {dayLocation}
                    </h4>

                    <div className="attractions-list">
                      {dayAttractions.map((attraction, index) => (
                        <button
                          type="button"
                          key={attraction.id}
                          className={`attraction-item ${
                            selectedAttraction === attraction.id
                              ? "selected"
                              : ""
                          }`}
                          onClick={() => {
                            setSelectedAttraction(attraction.id);
                            setFocusedPosition(attraction.position);
                          }}
                        >
                          <span className="attraction-number">
                            {index + 1}
                          </span>

                          <span className="attraction-info">
                            <strong>{attraction.name}</strong>
                            <small>{attraction.category}</small>
                          </span>

                          <span className="attraction-arrow">
                            →
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
          </div>
        ) : (
          <p>No attractions available yet.</p>
        )}
      </div>

      {/* Selected attraction details */}
      {selectedPlace && (
        <div className="attraction-details">
          <div className="details-header">
            <div>
              <span className="details-label">
                ATTRACTION DETAILS
              </span>

              <h3>{selectedPlace.name}</h3>
            </div>

            <span className="details-category">
              {selectedPlace.category}
            </span>
          </div>

          {/* Address */}
          <div className="details-row">
            <strong>Address</strong>

            <p>
              {selectedPlace.address ||
                "Address information is not available."}
            </p>
          </div>

          {/* Opening hours */}
          <div className="details-row">
            <strong>Opening hours</strong>

            <p>
              {selectedPlace.openingHours ||
                "Opening hours are not available."}
            </p>
          </div>

          {/* Website */}
          {selectedPlace.website && (
            <div className="details-row">
              <strong>Website</strong>

              <a
                href={selectedPlace.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit website ↗
              </a>
            </div>
          )}

          {/* Coordinates */}
          <div className="details-row">
            <strong>Location coordinates</strong>

            <p>
              {selectedPlace.position
  ? `${selectedPlace.position[0].toFixed(5)}, ${selectedPlace.position[1].toFixed(5)}`
  : "Coordinates unavailable."}
            </p>
          </div>

          {/* Add to itinerary */}
         {/* Add to itinerary */}
<button
  type="button"
  onClick={() => addToItinerary(selectedPlace.id)}
  disabled={isAdded(selectedPlace.id)}
  className="add-itinerary-button"
>
  {isAdded(selectedPlace.id)
    ? "✓ Added to itinerary"
    : "+ Add to itinerary"}
</button>

{/* Day selector */}
{showDaySelector && pendingAttraction?.id === selectedPlace.id && (
  <div className="day-selector">
    <h4>Add to which day?</h4>

    <select
      value={selectedDay}
      onChange={(e) => setSelectedDay(Number(e.target.value))}
    >
      {Array.from({ length: tripDays }, (_, index) => (
        <option key={index + 1} value={index + 1}>
          Day {index + 1}
        </option>
      ))}
    </select>

    <button
      type="button"
      onClick={() => {
        if (pendingAttraction) {
          onAddAttraction(pendingAttraction, selectedDay);
          setShowDaySelector(false);
          setPendingAttraction(null);
        }
      }}
      className="add-itinerary-button"
    >
      Confirm
    </button>

    <button
      type="button"
      className="cancel-add-button"
      onClick={() => {
        setShowDaySelector(false);
        setPendingAttraction(null);
      }}
    >
      Cancel
    </button>
  </div>
)}
        </div>
      )}

      {/* Shared itinerary */}
      <div className="my-itinerary">
        <div className="itinerary-heading">
          <h3>My itinerary</h3>

          <span>
            {selectedAttractions.filter(
  (place) => place.source !== "ai"
).length} places selected
          </span>
        </div>

        {selectedAttractions.length === 0 ? (
          <p>
            Select attractions from the map to add them to
            your itinerary.
          </p>
        ) : (
          selectedAttractions
  .filter((place) => place.source !== "ai")
  .map((place, index) => (
            <div className="itinerary-item" key={place.id}>
              <span className="itinerary-number">
                {index + 1}
              </span>

              <div className="itinerary-place-info">
                <strong>{place.name}</strong>
                <small>{place.category}</small>
              </div>

              <button
                type="button"
                onClick={() => onRemoveAttraction(place.id)}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>

      {/* Map status */}
      <p className="map-disclaimer">
        {attractionsLoading
          ? "Loading tourist attractions..."
          : attractions.length > 0
            ? `Found ${attractions.length} mapped attractions near ${searchedDestination}.`
            : searchResult
              ? `Location found for ${searchedDestination}. No attractions loaded yet.`
              : "Search for a destination to find nearby tourist attractions."}
      </p>

    </section>
  );
}
