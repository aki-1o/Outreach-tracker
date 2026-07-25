import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import leadsRouter from "./routes/leads.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/leads", leadsRouter);

app.get("/", (req, res) => {
  res.send("Outreach Ledger API is running.");
});

const PORT = process.env.PORT || 5003;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/outreach-ledger";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
