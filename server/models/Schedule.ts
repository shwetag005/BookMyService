import mongoose, { Schema, Document } from "mongoose";

export interface ISchedule extends Document {
  providerId: mongoose.Types.ObjectId;
  services: mongoose.Types.ObjectId[];
  fromDate: Date;
  toDate: Date;
  time: string;
  message?: string;
}

const ScheduleSchema: Schema = new Schema(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    services: [
      {
        type: Schema.Types.ObjectId,
        ref: "Service",
        required: true,
      },
    ],
    fromDate: {
      type: Date,
      required: true,
    },
    toDate: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    message: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model<ISchedule>("Schedule", ScheduleSchema);