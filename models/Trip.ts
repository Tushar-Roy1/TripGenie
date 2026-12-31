
import mongoose, { Schema, models, model } from "mongoose";

const TripSchema = new Schema(
  {
    userEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    tripId: {
      type: String,
      required: true,
    },

    destination: {
      type: String,
      required: true,
    },

    savedAt: {
      type: Date,
      default: Date.now,
    },

    tripData: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  { timestamps: true }
);

TripSchema.index({ userEmail: 1, tripId: 1 }, { unique: true });

const Trip = models.Trip || model("Trip", TripSchema);

export default Trip;
