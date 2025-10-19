import express from "express";
import http from "http";
import { Server } from "socket.io";
import { PrismaClient } from "@prisma/client";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import { verifyToken, verifyTokenSocket } from "./middleware/authMiddleware.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }, // Replace with your frontend origin in production
});

const prisma = new PrismaClient();

// Middleware
app.use(cors());
app.use(express.json());

// REST Routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

app.get("/", (req, res) => {
  res.json({ message: "Welcome to Project Infinix Backend 🚀" });
});

app.get("/api/protected", verifyToken, (req, res) => {
  res.json({ message: `Welcome, ${req.user.email}! You are authorized ✅` });
});

// -------------------- SOCKET.IO REAL-TIME BATTLE --------------------
const userSockets = {}; // map userId -> socket.id

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  // ------------------- ENTER AUTO-MATCH QUEUE -------------------
  socket.on("enterQueue", async ({ token }) => {
    try {
      const user = await verifyTokenSocket(token);
      if (!user) return socket.emit("error", "Invalid token");

      socket.userId = user.id;
      userSockets[user.id] = socket.id;

      // Check if already in queue
      const existing = await prisma.queue.findUnique({ where: { userId: user.id } });
      if (existing) return socket.emit("error", "Already in queue");

      // Add player to queue
      const queuedPlayer = await prisma.queue.create({ data: { userId: user.id } });
      console.log(`Player ${user.id} entered the queue`);

      // Check if another player is waiting
      const waitingPlayers = await prisma.queue.findMany({
        orderBy: { joinedAt: "asc" },
        take: 2,
      });

      if (waitingPlayers.length === 2) {
        const [player1, player2] = waitingPlayers;

        // Create match
        const match = await prisma.match.create({
          data: {
            player1Id: player1.userId,
            player2Id: player2.userId,
            questions: ["q1", "q2", "q3"], // Replace with actual question IDs later
            status: "ongoing",
            currentQuestion: 0,
            startedAt: new Date(),
          },
        });

        // Remove from queue
        await prisma.queue.deleteMany({ where: { id: { in: [player1.id, player2.id] } } });

        // Join Socket.IO room for both players
        io.to(userSockets[player1.userId]).socketsJoin(`match_${match.id}`);
        io.to(userSockets[player2.userId]).socketsJoin(`match_${match.id}`);

        // Notify both players
        io.to(`match_${match.id}`).emit("matchFound", { matchId: match.id, questionsCount: match.questions.length });

        console.log(`Match ${match.id} created for players ${player1.userId} & ${player2.userId}`);
      }

    } catch (err) {
      console.error(err);
      socket.emit("error", "Failed to enter queue");
    }
  });

  // ------------------- JOIN EXISTING MATCH -------------------
  socket.on("joinMatch", async ({ token, matchId }) => {
    try {
      const user = await verifyTokenSocket(token);
      if (!user) return socket.emit("error", "Invalid token");

      socket.join(`match_${matchId}`);
      socket.userId = user.id;

      io.to(`match_${matchId}`).emit("playerJoined", { userId: user.id });
    } catch (err) {
      console.error(err);
      socket.emit("error", "Something went wrong joining match");
    }
  });

  // ------------------- SUBMIT ANSWER -------------------
  socket.on("submitAnswer", async ({ matchId, correct }) => {
    try {
      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (!match) return socket.emit("error", "Match not found");

      let nextQuestionIndex = match.currentQuestion;
      if (correct) nextQuestionIndex++;

      const updateData = { currentQuestion: nextQuestionIndex };
      let matchFinished = false;

      if (nextQuestionIndex >= match.questions.length) {
        updateData.status = "finished";
        updateData.finishedAt = new Date();
        updateData.winnerId = socket.userId; // first player to finish all questions wins
        matchFinished = true;
      }

      const updatedMatch = await prisma.match.update({
        where: { id: matchId },
        data: updateData,
      });

      // Notify both players
      io.to(`match_${matchId}`).emit("updateProgress", {
        currentQuestion: updatedMatch.currentQuestion,
        status: updatedMatch.status,
        matchFinished,
        winnerId: updatedMatch.winnerId || null,
      });
    } catch (err) {
      console.error(err);
      socket.emit("error", "Failed to update match progress");
    }
  });

  // ------------------- DISCONNECT -------------------
  socket.on("disconnect", () => {
    console.log("User disconnected", socket.userId);
    if (socket.userId) delete userSockets[socket.userId];
  });
});

// -------------------- START SERVER --------------------
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
