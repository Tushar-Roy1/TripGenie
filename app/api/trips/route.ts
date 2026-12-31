
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Trip from "@/models/Trip";

export async function POST(request: Request) {
  try {
    // Verify the logged-in user
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    const tripData = await request.json();

    if (
      !tripData ||
      !tripData.id ||
      !tripData.destination ||
      !tripData.startDate ||
      !tripData.endDate
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid trip details." },
        { status: 400 }
      );
    }

    await connectDB();

    const userEmail = session.user.email.toLowerCase();

    // Save or update this user's trip
    const savedTrip = await Trip.findOneAndUpdate(
      {
        userEmail,
        tripId: String(tripData.id),
      },
      {
        $set: {
          userEmail,
          tripId: String(tripData.id),
          destination: tripData.destination,
          tripData: {
            ...tripData,
            savedAt: new Date().toISOString(),
          },
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    return NextResponse.json({
      success: true,
      message: "Trip saved successfully!",
      trip: savedTrip,
    });
  } catch (error) {
    console.error("Save trip API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save trip." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    await connectDB();

    const trips = await Trip.find({
      userEmail: session.user.email.toLowerCase(),
    }).sort({ savedAt: -1 });

    return NextResponse.json({
      success: true,
      trips: trips.map((trip) => trip.tripData),
    });
  } catch (error) {
    console.error("Fetch trips API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch saved trips." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    const { tripId } = await request.json();

    if (!tripId) {
      return NextResponse.json(
        { success: false, message: "Trip ID is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const deletedTrip = await Trip.findOneAndDelete({
      userEmail: session.user.email.toLowerCase(),
      tripId: String(tripId),
    });

    if (!deletedTrip) {
      return NextResponse.json(
        { success: false, message: "Trip not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Trip deleted successfully.",
    });
  } catch (error) {
    console.error("Delete trip API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to delete trip." },
      { status: 500 }
    );
  }
}

