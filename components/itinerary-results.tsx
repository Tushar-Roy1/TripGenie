
"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Wallet,
  Trash2,
  Plus,
  CheckCircle2,
} from "lucide-react";

import {
  parseAIItinerary,
  type Activity,
  type TripDay,
} from "@/lib/mock-itinerary";

type BudgetCalculation = {
  total_budget: number;
  expenses: {
    accommodation: number;
    food: number;
    transport: number;
    activities: number;
    miscellaneous: number;
  };
  total_expense: number;
  remaining_budget: number;
  within_budget: boolean;
  budget_status: string;
  budget_optimization: {
    optimized: boolean;
    original_total: number;
    optimized_total: number;
    savings: number;
    remaining_budget?: number;
    optimized_expenses?: Record<string, number>;
    message: string;
  };
};

type FinalBudgetSummary = {
  total_budget: number;
  existing_expenses: number;
  original_remaining_budget: number;
  known_optional_recommendation_cost: number;
  projected_total_expenses: number | null;
  projected_remaining_budget: number | null;
  unknown_recommendation_costs: number;
  budget_status: string;
  prices_are_verified: boolean;
};

type ItineraryResultsProps = {
  destination: string;
  currency: string;
  budget: number;
  itinerary: string;
  budgetCalculation: BudgetCalculation;
  finalBudgetSummary: FinalBudgetSummary;
};

export default function ItineraryResults({
  destination,
  currency,
  budget,
  itinerary,
  budgetCalculation,
  finalBudgetSummary,
}: ItineraryResultsProps) {
  const [days, setDays] = useState<TripDay[]>([]);
  const [activeDay, setActiveDay] = useState(1);

useEffect(() => {
  console.log("ITINERARY STATE UPDATED:", itinerary);

  const parsedDays = parseAIItinerary(itinerary);

  console.log("NEW PARSED DAYS:", parsedDays);

  setDays(parsedDays);
  setActiveDay(parsedDays[0]?.day ?? 1);
}, [itinerary]);

  const day = days.find((item) => item.day === activeDay);

  const allActivities = days.flatMap((item) => item.activities);

  // Budget breakdown from backend
const optimization = budgetCalculation.budget_optimization;

const displayExpenses =
  optimization?.optimized && optimization.optimized_expenses
    ? optimization.optimized_expenses
    : budgetCalculation.expenses;

const totalTripCost = optimization?.optimized
  ? optimization.optimized_total
  : budgetCalculation.total_expense;

const remainingBudget =
  budgetCalculation.total_budget - totalTripCost;

const budgetPercentage = Math.min(
  (totalTripCost / budgetCalculation.total_budget) * 100,
  100
);

const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

  const pricedActivities = allActivities.filter(
    (activity) => activity.estimatedCost !== null
  );

  const estimatedCost = pricedActivities.reduce(
    (total, activity) => total + (activity.estimatedCost ?? 0),
    0
  );

  function removeActivity(activityId: string) {
    setDays((current) =>
      current.map((item) => ({
        ...item,
        activities: item.activities.filter(
          (activity) => activity.id !== activityId
        ),
      }))
    );
  }

  function addActivity() {
    const newActivity: Activity = {
      id: crypto.randomUUID(),
      time: "16:00",
      name: "New activity",
      category: "Custom",
      description: "Edit this activity to personalize your trip.",
      duration: "1 hour",
      estimatedCost: null,
      location: destination,
    };

    setDays((current) =>
      current.map((item) =>
        item.day === activeDay
          ? {
              ...item,
              activities: [...item.activities, newActivity],
            }
          : item
      )
    );
  }

  if (days.length === 0) {
    return (
      <section className="itinerary-results">
        <p className="empty-day">
          Unable to read the AI itinerary. Please try generating your trip again.
        </p>
      </section>
    );
  }

  if (!day) return null;

  return (
    <section className="itinerary-results">
      <header className="itinerary-header">
        <div>
          <p className="itinerary-eyebrow">
            YOUR PERSONALIZED ADVENTURE
          </p>
          <h2>{destination} Explorer</h2>
          <p>
            Explore your AI-generated day-by-day plan and customize it as you go.
          </p>
        </div>

        <span className="draft-badge">AI-generated itinerary</span>
      </header>
      {/* Trip Budget Breakdown */}
<section className="trip-budget-card">
  <div className="budget-card-header">
    <div>
      <p className="itinerary-eyebrow">TRIP BUDGET</p>
      <h3>Your expense breakdown</h3>
    </div>

    <span className={
      remainingBudget >= 0
        ? "budget-status success"
        : "budget-status warning"
    }>
      {remainingBudget >= 0 ? "Within budget" : "Over budget"}
    </span>
  </div>

  <div className="budget-total">
    <h2>{formatINR(totalTripCost)}</h2>
    <p>Estimated total trip cost</p>
  </div>

  <div className="budget-progress">
    <div
      className="budget-progress-fill"
      style={{
        width: `${budgetPercentage}%`,
      }}
    />
  </div>

  <div className="budget-amounts">
    <span>Budget: {formatINR(budgetCalculation.total_budget)}</span>
    <span>
      {remainingBudget >= 0 ? "Remaining: " : "Over by: "}
      {formatINR(Math.abs(remainingBudget))}
    </span>
  </div>

  <div className="budget-expenses">
    {Object.entries(displayExpenses).map(([category, amount]) => (
      <div className="budget-expense-row" key={category}>
        <span>
          {category.charAt(0).toUpperCase() + category.slice(1)}
        </span>
        <strong>{formatINR(amount)}</strong>
      </div>
    ))}
  </div>

  {optimization?.optimized && (
    <p className="budget-savings">
      You save {formatINR(optimization.savings)} through budget optimization.
    </p>
  )}

  <p className="budget-disclaimer">
    These are estimated costs. Actual prices may vary.
  </p>
</section>

      <div className="itinerary-summary">
        <div>
          <CalendarDays size={19} />
          <span>{days.length} days</span>
        </div>

        <div>
          <Wallet size={19} />
          <span>
            {pricedActivities.length > 0
              ? `${currency} ${estimatedCost} estimated activity costs`
              : "Activity costs not provided"}
          </span>
        </div>

        <div>
          <CheckCircle2 size={19} />
          <span>
            {pricedActivities.length === 0
              ? "Costs not verified"
              : budget >= estimatedCost
                ? "Within activity-cost limit"
                : "Activity costs exceed limit"}
          </span>
        </div>
      </div>

      <div className="day-tabs">
        {days.map((item) => (
          <button
            key={item.day}
            type="button"
            className={
              activeDay === item.day ? "day-tab active" : "day-tab"
            }
            onClick={() => setActiveDay(item.day)}
          >
            <span>Day {item.day}</span>
            <small>{item.title}</small>
          </button>
        ))}
      </div>

      <div className="itinerary-day">
        <div className="day-heading">
          <div>
            <p>DAY {day.day}</p>
            <h3>{day.title}</h3>
          </div>

          <button
            className="add-activity"
            onClick={addActivity}
            type="button"
          >
            <Plus size={16} />
            Add activity
          </button>
        </div>

        {day.activities.length === 0 ? (
          <p className="empty-day">
            No activities yet. Add one to get started.
          </p>
        ) : (
          <div className="activity-list">
            {day.activities.map((activity) => (
              <article className="activity-card" key={activity.id}>
                <div className="activity-time">
                  <Clock size={15} />
                  {activity.time}
                </div>

                <div className="activity-marker" />

                <div className="activity-content">
                  <div className="activity-topline">
                    <span className="activity-category">
                      {activity.category}
                    </span>

                    <button
                      className="remove-activity"
                      type="button"
                      aria-label={`Remove ${activity.name}`}
                      onClick={() => removeActivity(activity.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <h4>{activity.name}</h4>
                  <p>{activity.description}</p>

                  <div className="activity-meta">
                    <span>
                      <MapPin size={14} />
                      {activity.location}
                    </span>

                    <span>
                      <Clock size={14} />
                      {activity.duration}
                    </span>

                    <span>
                      <Wallet size={14} />
                      {activity.estimatedCost === null
                        ? "Price unavailable"
                        : `${currency} ${activity.estimatedCost}`}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <p className="sample-disclaimer">
        AI-generated suggestions. Places, routes, durations and prices
        are not independently verified.
      </p>
    </section>
  );
}
