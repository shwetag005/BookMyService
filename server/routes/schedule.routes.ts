import express from "express";
import Schedule from "../models/Schedule";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = express.Router();

/**
 * @swagger
 * /schedule/schedule:
 *   post:
 *     summary: Create provider schedule
 *     tags: [Schedule]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - services
 *               - fromDate
 *               - toDate
 *               - time
 *             properties:
 *               services:
 *                 type: array
 *                 items:
 *                   type: string
 *               fromDate:
 *                 type: string
 *                 format: date
 *               toDate:
 *                 type: string
 *                 format: date
 *               time:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Schedule created successfully
 *       400:
 *         description: Missing required fields
 *       401:
 *         description: Unauthorized
 */
router.post("/schedule", requireAuth, async (req: AuthRequest, res) => {
  try {
    const providerId = req.user?.userId;

    const { services, fromDate, toDate, time, message } = req.body;

    if (!providerId || !services || !fromDate || !toDate || !time) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    const schedule = new Schedule({
      providerId,
      services,
      fromDate,
      toDate,
      time,
      message,
    });

    await schedule.save();

    res.status(201).json({
      success: true,
      data: schedule,
    });
  } catch (error) {
    console.error("Schedule Error:", error);

    res.status(500).json({
      message: "Server error",
    });
  }
});

/**
 * @swagger
 * /schedule/schedule/{providerId}:
 *   get:
 *     summary: Get schedules for provider
 *     tags: [Schedule]
 *     parameters:
 *       - in: path
 *         name: providerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Provider schedules fetched successfully
 *       500:
 *         description: Error fetching schedules
 */
router.get("/schedule/:providerId", async (req, res) => {
  try {
    const schedules = await Schedule.find({
      providerId: req.params.providerId,
    }).populate("services");

    res.json(schedules);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching schedules",
    });
  }
});

export default router;