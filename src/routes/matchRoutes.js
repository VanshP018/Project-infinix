import express from "express";
import { PrismaClient } from "@prisma/client";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();
const prisma = new PrismaClient();

/**
 * Player joins the matchmaking queue
 */
router.post("/join-queue", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if already in queue
    const existing = await prisma.queue.findFirst({ where: { userId } });
    if (existing) return res.status(400).json({ error: "Already in queue" });

    const queueEntry = await prisma.queue.create({ data: { userId } });
    res.json({ message: "Player added to queue", queueEntry });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * Find an opponent and create a 1v1 match
 */
router.post("/find-match", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Look for an opponent in queue (exclude self)
    const opponentQueue = await prisma.queue.findFirst({
      where: { NOT: { userId } },
      orderBy: { joinedAt: "asc" },
      include: { user: true },
    });

    if (!opponentQueue) {
      return res.json({ message: "No opponent found, keep waiting" });
    }

    // Create match with 3 random questions (replace IDs with actual later)
    const questions = ["q101", "q102", "q103"];

    const match = await prisma.match.create({
      data: {
        player1Id: userId,
        player2Id: opponentQueue.userId,
        questions,
        status: "waiting",
      },
    });

    // Remove both players from queue
    await prisma.queue.deleteMany({
      where: { userId: { in: [userId, opponentQueue.userId] } },
    });

    res.json({ message: "Match found!", match });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
