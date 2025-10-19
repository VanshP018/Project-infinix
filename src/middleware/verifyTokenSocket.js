// /middleware/authMiddlewareSocket.js

import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Verifies a JWT token for Socket.io
 * Returns the user object if valid, null if invalid
 */
export const verifyTokenSocket = async (token) => {
  try {
    if (!token) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    return user;
  } catch (err) {
    console.error("Socket token verification failed:", err);
    return null;
  }
};
