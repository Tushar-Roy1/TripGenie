
import re


def validate_itinerary(itinerary: str, duration: int) -> dict:
    """
    Basic validation of an LLM-generated itinerary.
    Checks whether all requested day headings are present.
    """

    if not itinerary or not itinerary.strip():
        return {
            "valid": False,
            "message": "Itinerary is empty.",
            "missing_days": list(range(1, duration + 1))
        }

    # Find headings such as Day 1, Day 2, etc.
    found_days = {
        int(day)
        for day in re.findall(
            r"\bDay\s+(\d+)\b",
            itinerary,
            re.IGNORECASE
        )
    }

    expected_days = set(range(1, duration + 1))
    missing_days = sorted(expected_days - found_days)

    if missing_days:
        return {
            "valid": False,
            "message": "Some itinerary days are missing.",
            "missing_days": missing_days
        }

    return {
        "valid": True,
        "message": "All requested day headings are present.",
        "missing_days": []
    }
