
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import SharedTrip from "@/models/SharedTrip";
import Trip from "@/models/Trip";

export async function POST(request: NextRequest) {
  try {
    // Verify logged-in user
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { tripId } = body;

    if (!tripId) {
      return NextResponse.json(
        { success: false, message: "Trip ID is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const userEmail = session.user.email.toLowerCase();

    // Find trip belonging to logged-in user
    const savedTrip = await Trip.findOne({
      userEmail,
      tripId: String(tripId),
    }).lean();

    if (!savedTrip) {
      return NextResponse.json(
        { success: false, message: "Trip not found or access denied." },
        { status: 404 }
      );
    }

    // Create public share link
    const shareId = randomUUID();

    await SharedTrip.create({
      shareId,
      tripData: savedTrip.tripData,
    });

    return NextResponse.json({
      success: true,
      shareId,
      shareUrl: `/share/${shareId}`,
    });
  } catch (error) {
    console.error("Share API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to share itinerary." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shareId = searchParams.get("shareId");

    if (!shareId) {
      return NextResponse.json(
        { success: false, message: "Share ID is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const sharedTrip = await SharedTrip.findOne({
      shareId,
    }).lean();

    if (!sharedTrip) {
      return NextResponse.json(
        { success: false, message: "Shared trip not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      tripData: sharedTrip.tripData,
    });
  } catch (error) {
    console.error("Get shared trip error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve shared trip." },
      { status: 500 }
    );
  }
}
