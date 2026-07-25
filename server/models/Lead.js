import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: "" },
    lastContact: { type: Date, required: true, default: Date.now },
    reminderDays: { type: Number, required: true, default: 7 },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Lead", leadSchema);
