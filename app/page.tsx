
"use client";

import { useState, useEffect } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import dynamic from "next/dynamic";
import ItineraryResults from "@/components/itinerary-results";
import DayWiseItinerary from "@/components/day-wise-itinerary";
import type { Attraction } from "@/lib/types";
import { parseAIItinerary } from "@/lib/mock-itinerary";
import { useRouter } from "next/navigation";

import {
  Compass,
  Map,
  MapPin,
  CalendarDays,
  Sparkles,
  Plane,
  Backpack,
  ChevronRight,
  Plus,
  Users,
  Save,
  Printer,
  Menu,
    X,
    FileText
} from "lucide-react";

const TripMap = dynamic(
  () => import("@/components/trip-map"),
  {
    ssr: false,
    loading: () => (
      <div className="map-loading">
        Loading your trip map...
      </div>
    ),
  }
);

const interests = [
  "Nature",
  "Food",
  "Culture",
  "Adventure",
  "Beaches",
  "Nightlife",
];

// Calculate inclusive trip duration
function calculateTripDays(
  startDate: string,
  endDate: string
) {
  const [startYear, startMonth, startDay] =
    startDate.split("-").map(Number);

  const [endYear, endMonth, endDay] =
    endDate.split("-").map(Number);

  const start = Date.UTC(
    startYear,
    startMonth - 1,
    startDay
  );

  const end = Date.UTC(
    endYear,
    endMonth - 1,
    endDay
  );

  return (
    Math.floor(
      (end - start) / (1000 * 60 * 60 * 24)
    ) + 1
  );
}
function formatAIActivityTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${String(displayHours).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")} ${period}`;
}

export default function Home() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [departureCity, setDepartureCity] = useState("");
  const [travelers, setTravelers] = useState("1");
  const [budget, setBudget] = useState("500");
  const [currency, setCurrency] = useState("INR");
  const [pace, setPace] = useState("Balanced");
  const [travelStyle, setTravelStyle] = useState("Standard");
  const [accommodationPreference, setAccommodationPreference] =
  useState("3-star");

  const [selectedInterests, setSelectedInterests] =
    useState<string[]>(["Nature", "Food"]);

  const [generated, setGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiTripResult, setAiTripResult] = useState<any>(null);
  const [generationError, setGenerationError] = useState("");

  // Shared selected attractions
  const [selectedAttractions, setSelectedAttractions] =
    useState<Attraction[]>([]);

  // Stores attraction IDs assigned to each day.
  // Day 0 = Day 1, Day 1 = Day 2, etc.
  const [dayAssignments, setDayAssignments] =
    useState<Record<number, string[]>>({});

    // Stores the planned time for each attraction
  const [activityTimes, setActivityTimes] =
  useState<Record<string, string>>({});

  const [activityDurations, setActivityDurations] =
  useState<Record<string, number>>({});
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
// Restore saved itinerary when opening from My Trips

useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const tripId = params.get("tripId");

  if (!tripId) return;

  async function restoreSavedTrip() {
    try {
      const response = await fetch("/api/trips");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch saved trips.");
      }

      const savedTrip = data.trips.find(
        (trip: { id: string }) => trip.id === tripId
      );

      if (!savedTrip) {
        alert("Saved trip not found.");
        return;
      }

      setEditingTripId(savedTrip.id);
      setDestination(savedTrip.destination || "");
      setDepartureCity(savedTrip.departureCity || "");
      setStartDate(savedTrip.startDate || "");
      setEndDate(savedTrip.endDate || "");
      setTravelers(savedTrip.travelers || "1");
      setBudget(savedTrip.budget || "500");
      setCurrency(savedTrip.currency || "USD");
      setPace(savedTrip.pace || "Balanced");

      setSelectedInterests(savedTrip.selectedInterests || []);
      setSelectedAttractions(savedTrip.selectedAttractions || []);
      setDayAssignments(savedTrip.dayAssignments || {});
      setActivityTimes(savedTrip.activityTimes || {});
      setActivityDurations(savedTrip.activityDurations || {});

      setGenerated(true);

    } catch (error) {
      console.error("Error restoring saved trip:", error);
      alert("Unable to restore your saved trip.");
    }
  }

  restoreSavedTrip();
}, []);

  // Add attraction without duplicates
 function handleAddAttraction(
  attraction: Attraction,
  day: number
) {
  // Add attraction to selected attractions
  setSelectedAttractions((current) => {
    if (current.some((item) => item.id === attraction.id)) {
      return current;
    }

    return [...current, attraction];
  });

  // Assign attraction to the selected day
  handleAssignAttraction(attraction.id, day - 1);

  // Give the new attraction a default time
 // Find the next available time on the selected day
const dayActivities = dayAssignments[day - 1] || [];

const usedTimes = dayActivities.map(
  (id) => activityTimes[id]
);

const availableTimes = [
  "09:00 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "02:30 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
  "07:30 PM",
  "08:00 PM",
];

const nextAvailableTime =
  availableTimes.find((time) => !usedTimes.includes(time)) ||
  "";

setActivityTimes((current) => ({
  ...current,
  [attraction.id]: nextAvailableTime,
}));
}

  // Remove an attraction from its assigned day
  function handleRemoveAssignment(attractionId: string) {
    setDayAssignments((current) => {
      const updated = { ...current };

      Object.keys(updated).forEach((key) => {
        const dayIndex = Number(key);

        updated[dayIndex] = updated[dayIndex].filter(
          (id) => id !== attractionId
        );
      });

      return updated;
    });
  }

  // Assign attraction to a day
  function handleAssignAttraction(
    attractionId: string,
    dayIndex: number
  ) {
    setDayAssignments((current) => {
      // Remove attraction from any previous day
      const updated = { ...current };

      Object.keys(updated).forEach((key) => {
        const index = Number(key);

        updated[index] = updated[index].filter(
          (id) => id !== attractionId
        );
      });

      // Add attraction to the selected day
      updated[dayIndex] = [
        ...(updated[dayIndex] || []),
        attractionId,
      ];

      return updated;
    });
  }


function handleSetActivityTime(
  attractionId: string,
  time: string
) {
  const selectedActivity = selectedAttractions.find(
    (item) => item.id === attractionId
  );

  if (!selectedActivity) return;

  const dayIndex = Object.entries(dayAssignments).find(
    ([, ids]) => ids.includes(attractionId)
  )?.[0];

  const activitiesOnSameDay = dayIndex
    ? dayAssignments[Number(dayIndex)] ?? []
    : [];

  const conflictingActivity = activitiesOnSameDay.find((id) => {
    if (id === attractionId) return false;

    return activityTimes[id] === time;
  });

  if (conflictingActivity) {
    const conflict = selectedAttractions.find(
      (item) => item.id === conflictingActivity
    );

    alert(
      `Another activity "${conflict?.name}" is already scheduled at ${time}. Please choose another time.`
    );

    return;
  }

  setActivityTimes((current) => ({
    ...current,
    [attractionId]: time,
  }));
}


function handleSetActivityDuration(
  attractionId: string,
  duration: number
) {
  setActivityDurations((current) => ({
    ...current,
    [attractionId]: duration,
  }));
}

  // Remove attraction completely from itinerary
  function handleRemoveAttraction(id: string) {
  // Remove attraction
  setSelectedAttractions((current) =>
    current.filter((item) => item.id !== id)
  );

  // Remove day assignment
  handleRemoveAssignment(id);

  // Clear visit time
  setActivityTimes((current) => {
    const updated = { ...current };
    delete updated[id];
    return updated;
  });

  // Clear duration
  setActivityDurations((current) => {
    const updated = { ...current };
    delete updated[id];
    return updated;
  });
}

  // Toggle travel interests
  function toggleInterest(interest: string) {
    setSelectedInterests((current) =>
      current.includes(interest)
        ? current.filter((item) => item !== interest)
        : [...current, interest]
    );
  }

  // Submit trip form

async function handleSubmit(
  event: React.FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (!startDate || !endDate) {
    alert("Please select your travel dates.");
    return;
  }

  if (endDate < startDate) {
    alert("End date must be on or after the start date.");
    return;
  }

  const duration = calculateTripDays(startDate, endDate);

  if (duration > 14) {
    alert("For our MVP, please choose a trip of 14 days or less.");
    return;
  }

  if (selectedInterests.length === 0) {
    alert("Please select at least one travel interest.");
    return;
  }

  setIsGenerating(true);
  setGenerationError("");
  setAiTripResult(null);

  try {
    const response = await fetch("/api/ai-trip", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        destination,
        departureCity,
        startDate,
        endDate,
        duration,
        travelers: Number(travelers),
        budget: Number(budget),
        currency,
        interests: selectedInterests,
        pace,
        travelStyle,
        accommodationPreference,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to generate your trip."
      );
    }

   // Parse AI-generated itinerary
const parsedDays = parseAIItinerary(data.itinerary || "");

if (parsedDays.length === 0) {
  throw new Error("Could not parse the generated itinerary.");
}

// Convert AI activities into shared Attraction objects

const aiAttractions: Attraction[] = parsedDays.flatMap((day) =>
  day.activities.map((activity) => ({
    id: activity.id,
    name: activity.name,
    position: null,
    category: activity.category,
    address: activity.location || null,
    website: null,
    openingHours: null,
    source: "ai" as const,
    description: activity.description,
    time: activity.time,
    duration: activity.duration,
    estimatedCost: activity.estimatedCost,
    day: day.day,
    dayLocation: activity.location || day.title,
  }))
);


// Automatically assign activities to their respective days
const assignments: Record<number, string[]> = {};

const times: Record<string, string> = {};

parsedDays.forEach((day) => {
  const dayIndex = day.day - 1;

  assignments[dayIndex] = day.activities.map(
    (activity) => activity.id
  );

  day.activities.forEach((activity) => {
    times[activity.id] = formatAIActivityTime(activity.time);
  });
});
console.log("FULL TRIPGENIE API RESPONSE:", data);
console.log("BUDGET CALCULATION:", data.budget_calculation);
console.log("FINAL BUDGET SUMMARY:", data.final_budget_summary);
setSelectedAttractions(aiAttractions);
setDayAssignments(assignments);
setActivityTimes(times);
setActivityDurations({});
setAiTripResult(data);
setGenerated(true);

  } catch (error) {
    console.error("Trip generation error:", error);

    setGenerationError(
      error instanceof Error
        ? error.message
        : "Something went wrong."
    );

    setGenerated(false);

  } finally {
    setIsGenerating(false);
  }
}

  // Save complete itinerary to localStorage

async function handleSaveTrip() {
  const newTrip = {
    id: editingTripId || String(Date.now()),
    savedAt: new Date().toISOString(),

    destination,
    departureCity,
    startDate,
    endDate,
    travelers,
    budget,
    currency,
    pace,
    selectedInterests,

    selectedAttractions,
    dayAssignments,
    activityTimes,
    activityDurations,
  };

  try {
    const response = await fetch("/api/trips", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(newTrip),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to save your trip.");
    }

    alert("Your trip has been saved successfully!");

  } catch (error) {
    console.error("Error saving trip:", error);

    alert(
      error instanceof Error
        ? error.message
        : "Unable to save your trip. Please try again."
    );
  }
}


  const tripDays =
    startDate && endDate && endDate >= startDate
      ? calculateTripDays(startDate, endDate)
      : 0;

  return (
    <main className="app-shell">

      {/* Sidebar */}
      
<aside className={`sidebar ${isMobileMenuOpen ? "mobile-open" : ""}`}>

  {/* Mobile sidebar close button */}
  <button
    type="button"
    className="mobile-sidebar-close"
    onClick={() => setIsMobileMenuOpen(false)}
    aria-label="Close navigation menu"
  >
    <X size={22} />
  </button>

  {/* Brand */}
  <a
    className="brand"
    href="/"
    onClick={() => setIsMobileMenuOpen(false)}
  >
    <span className="brand-icon">
      <Compass size={23} />
    </span>
    <span>TripGenie</span>
  </a>

  {/* Navigation */}
  <p className="nav-label">WORKSPACE</p>

  <a
    className="nav-item active"
    href="#planner"
    onClick={() => setIsMobileMenuOpen(false)}
  >
    <Plus size={18} />
    Plan a trip
  </a>

  <a
    className="nav-item"
    href="/my-trips"
    onClick={() => setIsMobileMenuOpen(false)}
  >
    <Map size={18} />
    My trips
  </a>
<a
  className="nav-item"
  href="/TripGenie_User_Guide_and_Features.pdf"
  target="_blank"
  rel="noopener noreferrer"
>
  <FileText size={18} />
  User Guide
</a>
  <a
    className="nav-item"
    href="#inspiration"
    onClick={() => setIsMobileMenuOpen(false)}
  >
    <Sparkles size={18} />
    Inspiration
  </a>

  {/* Sidebar bottom */}
  <div className="sidebar-bottom">

    <div className="upgrade-card">
      <Sparkles size={20} />
      <strong>Your next adventure awaits</strong>
      <p>Create a personalized itinerary with AI.</p>
    </div>

 

<div className="profile">
  {status === "loading" ? (
    <p>Loading profile...</p>
  ) : session?.user ? (
    <>
      <div className="avatar">
        {session.user.image ? (
          <img
            src={session.user.image}
            alt={session.user.name || "User"}
            referrerPolicy="no-referrer"
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />
        ) : (
          session.user.name?.charAt(0).toUpperCase() || "T"
        )}
      </div>

      <div>
        <strong>{session.user.name || "Traveler"}</strong>
        <p>{session.user.email}</p>

        <button
  type="button"
  className="sidebar-logout-btn"
  onClick={() => signOut({ callbackUrl: "/" })}
>
  Logout
</button>
      </div>
    </>
  ) : (
    <div className="auth-buttons">
  <button
    type="button"
    className="sidebar-auth-btn"
    onClick={() => router.push("/login")}
  >
    Login / Sign Up
  </button>
</div>
  )}
</div>



  </div>
</aside>



      {/* Main content */}
      <section className="main-content" id="planner">

        <header className="topbar">
          <button
  type="button"
  className="mobile-menu-button"
  onClick={() => setIsMobileMenuOpen(true)}
  aria-label="Open navigation menu"
>
  <Menu size={24} />
</button>
          <div>
            <p className="eyebrow">
              YOUR PERSONAL TRAVEL PLANNER
            </p>

            <h1>Where will you go next?</h1>

            <p className="subtitle">
              Tell us what you love. We'll help plan the journey.
            </p>
          </div>

          <div className="topbar-icon">
            <Backpack size={23} />
          </div>
        </header>

        {/* Hero */}
        <div className="hero-banner">
          <div className="hero-copy">
            <span className="hero-tag">
              <Sparkles size={14} />
              YOUR NEXT ADVENTURE
            </span>

            <h2>
              Less planning.
              <br />
              More exploring.
            </h2>

            <p>
              Discover new places and build a trip that feels like yours.
            </p>
          </div>

          <div className="hero-decoration">
            <Compass size={100} strokeWidth={0.8} />
          </div>
        </div>

        {/* Trip form */}
        <form
          className="planner-card"
          onSubmit={handleSubmit}
        >
          <div className="section-heading">
            <div className="heading-icon">
              <MapPin size={20} />
            </div>

            <div>
              <h2>Plan your adventure</h2>
              <p>Start with the essentials. Customize the rest.</p>
            </div>
          </div>

          {/* Destination */}
          <div className="field-group">
            <label htmlFor="destination">
              Where do you want to go?
            </label>

            <div className="input-with-icon">
              <MapPin size={18} />

              <input
                id="destination"
                value={destination}
                onChange={(e) =>
                  setDestination(e.target.value)
                }
                placeholder="e.g. Kyoto, Japan"
                required
              />
            </div>
          </div>

{/* Departure City */}
<div className="field-group">
  <label htmlFor="departureCity">
    Where are you travelling from?
  </label>

  <div className="input-with-icon">
    <MapPin size={18} />

    <input
      id="departureCity"
      value={departureCity}
      onChange={(e) => setDepartureCity(e.target.value)}
      placeholder="e.g. Kolkata, India"
      required
    />
  </div>
</div>


          {/* Dates */}
          <div className="form-grid">
            <div className="field-group">
              <label htmlFor="startDate">
                Start date
              </label>

              <div className="input-with-icon">
                <CalendarDays size={18} />

                <input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) =>
                    setStartDate(e.target.value)
                  }
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="endDate">
                End date
              </label>

              <div className="input-with-icon">
                <CalendarDays size={18} />

                <input
                  id="endDate"
                  type="date"
                  min={startDate || undefined}
                  value={endDate}
                  onChange={(e) =>
                    setEndDate(e.target.value)
                  }
                  required
                />
              </div>
            </div>
          </div>

          {/* Trip duration preview */}
          {tripDays > 0 && (
            <div className="trip-duration-preview">
              <CalendarDays size={17} />
              <span>
                Your trip duration:{" "}
                <strong>
                  {tripDays} {tripDays === 1 ? "day" : "days"}
                </strong>
              </span>
            </div>
          )}

          {/* Travelers and budget */}
          <div className="form-grid">
            <div className="field-group">
              <label htmlFor="travelers">
                Travelers
              </label>

              <div className="input-with-icon">
                <Users size={18} />

                <select
                  id="travelers"
                  value={travelers}
                  onChange={(e) =>
                    setTravelers(e.target.value)
                  }
                >
                  <option value="1">1 traveler</option>
                  <option value="2">2 travelers</option>
                  <option value="3">3 travelers</option>
                  <option value="4">4 travelers</option>
                  <option value="5">5+ travelers</option>
                </select>
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="budget">
                Total trip budget
              </label>
              <div className="budget-input">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) =>
                    setCurrency(e.target.value)
                  }
                >
                  <option value="INR">INR ₹</option>
                  <option value="USD">USD $</option>
                  <option value="EUR">EUR €</option>
                  <option value="GBP">GBP £</option>
                  <option value="JPY">JPY ¥</option>
                </select>

                <input
                  id="budget"
                  type="number"
                  min="1"
                  value={budget}
                  onChange={(e) =>
                    setBudget(e.target.value)
                  }
                  required
                />
              </div>
            </div>
          </div>

          {/* Interests */}
          <div className="field-group">
            <label>What are you interested in?</label>

            <div className="interest-list">
              {interests.map((interest) => (
                <button
                  className={`interest-chip ${
                    selectedInterests.includes(interest)
                      ? "selected"
                      : ""
                  }`}
                  type="button"
                  key={interest}
                  onClick={() => toggleInterest(interest)}
                  aria-pressed={selectedInterests.includes(
                    interest
                  )}
                >
                  {interest}
                </button>
              ))}
            </div>
          </div>

          {/* Pace */}
          <div className="field-group">
            <label htmlFor="pace">
              Preferred travel pace
            </label>

            <select
              className="standalone-select"
              id="pace"
              value={pace}
              onChange={(e) => setPace(e.target.value)}
            >
              <option>Relaxed</option>
              <option>Balanced</option>
              <option>Packed with activities</option>
            </select>
          </div>
          {/* Travel Style */}
<div className="form-grid">
  <div className="field-group">
    <label htmlFor="travelStyle">
      Preferred travel style
    </label>

    <select
      className="standalone-select"
      id="travelStyle"
      value={travelStyle}
      onChange={(e) => setTravelStyle(e.target.value)}
    >
      <option value="Budget">Budget</option>
      <option value="Standard">Standard</option>
      <option value="Premium">Premium</option>
      <option value="Luxury">Luxury</option>
    </select>
  </div>

  {/* Accommodation Preference */}
  <div className="field-group">
    <label htmlFor="accommodationPreference">
      Accommodation preference
    </label>

    <select
      className="standalone-select"
      id="accommodationPreference"
      value={accommodationPreference}
      onChange={(e) =>
        setAccommodationPreference(e.target.value)
      }
    >
      <option value="Hostel">Hostel</option>
      <option value="3-star">3-star hotel</option>
      <option value="4-star">4-star hotel</option>
      <option value="5-star">5-star hotel</option>
      <option value="Luxury Resort">Luxury resort</option>
    </select>
  </div>
</div>

          <button
  className="generate-button"
  type="submit"
  disabled={isGenerating}
>
  <Sparkles size={19} />
  {isGenerating ? "Generating your trip..." : "Generate my trip"}
  <ChevronRight size={19} />
</button>

{generationError && (
  <p role="alert" style={{ color: "red" }}>
    {generationError}
  </p>
)}

          <p className="form-note">
            <Sparkles size={14} />
            Your travel preferences shape your personalized plan.
          </p>
        </form>

        {/* Generated trip */}
       
{generated && (
  <>
    {aiTripResult?.itinerary && (
      <ItineraryResults
        destination={destination}
    currency="INR"
    budget={Number(budget)}
    itinerary={aiTripResult.itinerary}
    budgetCalculation={aiTripResult.budget_calculation}
    finalBudgetSummary={aiTripResult.final_budget_summary}
      />
    )}

    <TripMap
      destination={destination}
      startDate={startDate}
      endDate={endDate}
      tripDays={tripDays}
      selectedAttractions={selectedAttractions}
      onAddAttraction={handleAddAttraction}
      onRemoveAttraction={handleRemoveAttraction}
      itinerary={aiTripResult?.itinerary ?? ""}
    />


            <DayWiseItinerary
              activityTimes={activityTimes}
              onSetActivityTime={handleSetActivityTime}
              destination={destination}
              startDate={startDate}
              tripDays={tripDays}
              selectedAttractions={selectedAttractions}
              dayAssignments={dayAssignments}
              onAssignAttraction={handleAssignAttraction}
              onRemoveAssignment={handleRemoveAssignment}
              activityDurations={activityDurations}
              onSetActivityDuration={handleSetActivityDuration}
              onRemoveAttraction={handleRemoveAttraction}
            />
            
<div className="print-itinerary">
  <header className="print-header">
    <h1>TRIPGENIE</h1>
    <h2>{destination} Travel Itinerary</h2>
    <p>
      {startDate} – {endDate}
    </p>
  </header>

  <section className="print-overview">
    <h2>Trip Overview</h2>
    <p>Destination: {destination}</p>
    <p>Travelers: {travelers}</p>
    <p>Budget: {currency} {budget}</p>
    <p>Travel pace: {pace}</p>
  </section>

  <section className="print-days">
    <h2>Day-wise Schedule</h2>

    {Array.from({ length: tripDays }, (_, index) => {
      const dayNumber = index + 1;
      const assignedIds = dayAssignments[index] || [];

      const dayDate = new Date(`${startDate}T00:00:00`);
      dayDate.setDate(dayDate.getDate() + index);

      const places = assignedIds
        .map((id) =>
          selectedAttractions.find((place) => place.id === id)
        )
        .filter((place) => place !== undefined);

      return (
        <div className="print-day" key={dayNumber}>
          <h3>
            Day {dayNumber} —{" "}
            {dayDate.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </h3>

          {places.length === 0 ? (
            <p>No activities assigned.</p>
          ) : (
            places.map((place) => (
              <div className="print-activity" key={place.id}>
                <h4>{place.name}</h4>
                <p>{place.category}</p>
                <p>{place.address}</p>
                <p>
                  Visit time: {activityTimes[place.id] || "Not scheduled"}
                </p>
                <p>
                  Duration:{" "}
                  {activityDurations[place.id]
                    ? `${activityDurations[place.id]} minutes`
                    : "Not specified"}
                </p>
              </div>
            ))
          )}
        </div>
      );
    })}
  </section>

  <footer className="print-footer">
    Made with TripGenie — Your personal travel planner.
  </footer>
</div>

            <div className="save-trip-container">
  <button
    type="button"
    className="save-trip-button"
    onClick={handleSaveTrip}
  >
    <Save size={18} />
    Save Itinerary
  </button>
  <div className="export-pdf-container">
  <button
    type="button"
    className="export-pdf-button"
    onClick={() => window.print()}
  >
    <Printer size={18} />
    Export Itinerary as PDF
  </button>
</div>
</div>
          </>
        )}

        <footer className="page-footer">
          <Plane size={15} />
          Made for curious travelers, everywhere.
        </footer>

      </section>
    </main>
  );
}
