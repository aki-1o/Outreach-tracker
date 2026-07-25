import { Router } from "express";
import Lead from "../models/Lead.js";

const router = Router();

// GET all leads, sorted by urgency (most overdue follow-up first)
router.get("/", async (req, res) => {
  try {
    const leads = await Lead.find().lean();
    const withDueDate = leads.map((l) => ({
      ...l,
      dueDate: new Date(
        new Date(l.lastContact).getTime() + l.reminderDays * 86400000
      ),
    }));
    withDueDate.sort((a, b) => a.dueDate - b.dueDate);
    res.json(withDueDate);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a new lead
router.post("/", async (req, res) => {
  try {
    const { name, company, email, lastContact, reminderDays, notes } =
      req.body;
    if (!name || !company) {
      return res.status(400).json({ error: "Name and company are required" });
    }
    const lead = await Lead.create({
      name,
      company,
      email,
      lastContact: lastContact || Date.now(),
      reminderDays: reminderDays || 7,
      notes,
    });
    res.status(201).json(lead);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH update a lead (edit fields, or mark as contacted today)
router.patch("/:id", async (req, res) => {
  try {
    const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!lead) return res.status(404).json({ error: "Lead not found" });
    res.json(lead);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE a lead
router.delete("/:id", async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ error: "Lead not found" });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
