import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "secret";

// ✅ Extend Request
export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role?: string;
  };
}

// ✅ AUTH MIDDLEWARE
export const requireAuth = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization token missing" });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, JWT_SECRET) as any;

    req.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    console.error("❌ Auth error:", error);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// ✅ SELF OR ADMIN
export const requireSelfOrAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const targetId = req.params.id || req.params.userId;

  if (!req.user) {
    return res.status(401).json({ message: "Authorization required" });
  }

  if (req.user.role === "admin" || req.user.userId === targetId) {
    return next();
  }

  return res.status(403).json({ message: "Forbidden" });
};

// ✅ ADMIN ONLY MIDDLEWARE
export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authorization required" });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access only" });
  }

  next();
};