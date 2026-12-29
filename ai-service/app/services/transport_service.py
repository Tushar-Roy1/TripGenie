
from typing import Any
import math
import requests
import time


def get_city_coordinates(city: str) -> dict | None:
    """
    Convert a city name into latitude and longitude
    using OpenStreetMap Nominatim.
    """

    url = "https://nominatim.openstreetmap.org/search"

    params = {
        "q": city,
        "format": "json",
        "limit": 1
    }

    headers = {
        "User-Agent": "TripGenie/1.0 (travel-planning-app)"
    }

    try:
        response = requests.get(
            url,
            params=params,
            headers=headers,
            timeout=10
        )

        response.raise_for_status()
        data = response.json()

        if not data:
            return None

        return {
            "latitude": float(data[0]["lat"]),
            "longitude": float(data[0]["lon"]),
            "display_name": data[0]["display_name"]
        }

    except requests.RequestException as error:
        print(f"Geocoding error: {error}")
        return None

def normalize_transport_option(
    provider: str,
    transport_type: str,
    price: float,
    currency: str,
    departure_time: str | None = None,
    arrival_time: str | None = None,
    booking_url: str | None = None
) -> dict:

    return {
        "provider": provider,
        "transport_type": transport_type,
        "price": price,
        "currency": currency,
        "departure_time": departure_time,
        "arrival_time": arrival_time,
        "booking_url": booking_url,
        "price_status": "unverified"
    }


def get_cheapest_transport(options: dict) -> dict | None:
    """Find the cheapest available transport option."""

    all_options = []

    for transport_type in ["flight", "train", "bus"]:
        all_options.extend(options.get(transport_type, []))

    if not all_options:
        return None

    return min(
        all_options,
        key=lambda option: option["price"]
    )


def get_transport_options(
    departure_city: str,
    destination: str,
    departure_date: str,
    travelers: int,
    currency: str = "INR"
) -> dict[str, Any]:

    """Placeholder for future transport API integrations."""

    return {
        "departure_city": departure_city,
        "destination": destination,
        "departure_date": departure_date,
        "travelers": travelers,
        "currency": currency,
        "options": {
            "flight": [],
            "train": [],
            "bus": []
        }
    }



def calculate_distance(
    departure_lat: float,
    departure_lon: float,
    destination_lat: float,
    destination_lon: float
) -> float:
    """
    Calculate straight-line distance between two locations.
    Returns distance in kilometres.
    """

    earth_radius_km = 6371

    lat1 = math.radians(departure_lat)
    lon1 = math.radians(departure_lon)

    lat2 = math.radians(destination_lat)
    lon2 = math.radians(destination_lon)

    lat_diff = lat2 - lat1
    lon_diff = lon2 - lon1

    a = (
        math.sin(lat_diff / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(lon_diff / 2) ** 2
    )

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return round(earth_radius_km * c, 2)

def get_distance_between_cities(
    departure_city: str,
    destination: str
) -> dict | None:
    """
    Get approximate straight-line distance between two cities.
    """

    departure = get_city_coordinates(departure_city)
    destination_location = get_city_coordinates(destination)

    if not departure or not destination_location:
        return None

    distance = calculate_distance(
        departure["latitude"],
        departure["longitude"],
        destination_location["latitude"],
        destination_location["longitude"]
    )

    return {
        "departure_city": departure_city,
        "destination": destination,
        "distance_km": distance,
        "departure_coordinates": departure,
        "destination_coordinates": destination_location
    }
    
def get_road_distance(
    departure: dict,
    destination: dict
) -> float | None:
    """
    Get estimated road distance using OSRM.
    Returns distance in kilometres.
    """

    departure_lon = departure["longitude"]
    departure_lat = departure["latitude"]

    destination_lon = destination["longitude"]
    destination_lat = destination["latitude"]

    url = (
        f"https://router.project-osrm.org/route/v1/driving/"
        f"{departure_lon},{departure_lat};"
        f"{destination_lon},{destination_lat}"
    )

    try:
        response = requests.get(
            url,
            params={"overview": "false"},
            timeout=15
        )

        response.raise_for_status()
        data = response.json()

        if data.get("code") != "Ok" or not data.get("routes"):
            return None

        distance_meters = data["routes"][0]["distance"]

        return round(distance_meters / 1000, 2)

    except requests.RequestException as error:
        print(f"Road distance error: {error}")
        return None
    

def estimate_transport_cost(
    straight_distance_km: float,
    road_distance_km: float,
    travelers: int
) -> dict:

    if (
        straight_distance_km <= 0
        or road_distance_km <= 0
        or travelers <= 0
    ):
        raise ValueError("Invalid distance or traveler count.")

    # Illustrative estimated fares per person per kilometre
    train_per_km = 1.5
    bus_per_km = 2.5
    flight_per_km = 5.0

    # Approximate rail distance using a configurable multiplier
    estimated_rail_distance = straight_distance_km * 1.2

    return {
        "straight_distance_km": straight_distance_km,
        "road_distance_km": road_distance_km,
        "estimated_rail_distance_km": round(
            estimated_rail_distance, 2
        ),
        "travelers": travelers,
        "currency": "INR",
        "trip_type": "round_trip",
        "options": {
            "train": round(
                estimated_rail_distance
                * train_per_km * 2 * travelers, 2
            ),
            "bus": round(
                road_distance_km
                * bus_per_km * 2 * travelers, 2
            ),
            "flight": round(
                straight_distance_km
                * flight_per_km * 2 * travelers, 2
            )
        }
    }
