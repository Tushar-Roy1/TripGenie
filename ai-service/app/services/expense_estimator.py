
def get_expense_rates(
    destination: str,
    travel_style: str = "Standard",
    accommodation_preference: str = "3-Star"
) -> dict:
    """
    Return illustrative expense rates based on destination,
    travel style and accommodation preference.
    All rates are in INR.
    """

    destination_lower = destination.lower()

    # Destination-based daily expense rates (INR)
    if any(
        country in destination_lower
        for country in ["south korea", "seoul", "busan"]
    ):
        base_rates = {
            "food": 1800,
            "activities": 1500,
            "miscellaneous": 700
        }

        accommodation_rates = {
            "Hostel": 2000,
            "Budget Hotel": 3500,
            "3-Star": 5500,
            "4-Star": 8500,
            "5-Star": 14000,
            "Luxury Resort": 22000
        }

    else:
        # Default destination: India
        base_rates = {
            "food": 500,
            "activities": 750,
            "miscellaneous": 300
        }

        accommodation_rates = {
            "Hostel": 750,
            "Budget Hotel": 1750,
            "3-Star": 3750,
            "4-Star": 7500,
            "5-Star": 15000,
            "Luxury Resort": 22500
        }

    # Travel-style multiplier applies to daily expenses,
    # not accommodation.
    multipliers = {
        "Budget": 0.7,
        "Standard": 1.0,
        "Premium": 1.7,
        "Luxury": 2.5
    }

    multiplier = multipliers.get(travel_style, 1.0)

    # Normalize frontend accommodation values
    accommodation_aliases = {
    "hostel": "Hostel",
    "budget hotel": "Budget Hotel",
    "3-star": "3-Star",
    "3-star hotel": "3-Star",
    "4-star": "4-Star",
    "4-star hotel": "4-Star",
    "5-star": "5-Star",
    "5-star hotel": "5-Star",
    "luxury resort": "Luxury Resort"
}
    normalized_preference = accommodation_aliases.get(
    accommodation_preference.strip().lower(),
    "3-Star"
)
    accommodation_rate = accommodation_rates[
    normalized_preference
]

    return {
        "accommodation": accommodation_rate,
        "food": round(base_rates["food"] * multiplier, 2),
        "activities": round(base_rates["activities"] * multiplier, 2),
        "miscellaneous": round(
            base_rates["miscellaneous"] * multiplier, 2
        )
    }
