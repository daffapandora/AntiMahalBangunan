// lib/auth.ts
// Authentication system with JWT access + refresh tokens, brute force protection

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "./db";
import { createAuditLog } from "./audit";
import { AksesLevel } from "@prisma/client";

// ============================================
// CONFIG
// ============================================

const getJwtSecret = (): string => {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error(
      "NEXTAUTH_SECRET environment variable is required for all environments. " +
      "Set it in your environment configuration before starting the app."
    );
  }
  return secret;
};

const JWT_SECRET = getJwtSecret();
const SALT_ROUNDS = 10;
const ACCESS_TOKEN_EXPIRY = "24h";      // 24 hours (prevents session drop in POS operations)
const REFRESH_TOKEN_EXPIRY_DAYS = 7;    // 7 days
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

// In-memory brute force tracker (per server instance)
const loginAttempts = new Map<string, { count: number; lastAttempt: Date; lockedUntil?: Date }>();

// ============================================
// TYPES
// ============================================

export interface SessionUser {
  id: number;
  loginId: string;
  namaLogin: string;
  aksesLevel: AksesLevel;
}

interface JwtPayload {
  userId: number;
  loginId: string;
  aksesLevel: AksesLevel;
  iat?: number;
  exp?: number;
}

// ============================================
// PASSWORD UTILITIES
// ============================================

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ============================================
// BRUTE FORCE PROTECTION
// ============================================

function checkBruteForce(loginId: string): { blocked: boolean; remainingMinutes?: number } {
  const record = loginAttempts.get(loginId);
  if (!record) return { blocked: false };

  // Check if locked
  if (record.lockedUntil && new Date() < record.lockedUntil) {
    const remaining = Math.ceil((record.lockedUntil.getTime() - Date.now()) / 60000);
    return { blocked: true, remainingMinutes: remaining };
  }

  // Reset if lockout expired
  if (record.lockedUntil && new Date() >= record.lockedUntil) {
    loginAttempts.delete(loginId);
    return { blocked: false };
  }

  return { blocked: false };
}

function recordFailedLogin(loginId: string): void {
  const record = loginAttempts.get(loginId) || { count: 0, lastAttempt: new Date() };
  record.count += 1;
  record.lastAttempt = new Date();

  if (record.count >= MAX_LOGIN_ATTEMPTS) {
    record.lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
  }

  loginAttempts.set(loginId, record);
}

function clearLoginAttempts(loginId: string): void {
  loginAttempts.delete(loginId);
}

// ============================================
// JWT UTILITIES
// ============================================

export function generateAccessToken(user: SessionUser): string {
  return jwt.sign(
    {
      userId: user.id,
      loginId: user.loginId,
      aksesLevel: user.aksesLevel,
    } as JwtPayload,
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

export async function generateRefreshToken(userId: number): Promise<string> {
  const crypto = await import("crypto");
  const token = crypto.randomBytes(64).toString("hex");

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await prisma.refreshToken.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  });

  return token;
}

export function verifyAccessToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    return {
      id: decoded.userId,
      loginId: decoded.loginId,
      namaLogin: decoded.loginId, // Will be overridden by DB lookup
      aksesLevel: decoded.aksesLevel,
    };
  } catch {
    return null;
  }
}

export async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; user: SessionUser } | null> {
  const record = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { user: true },
  });

  if (!record || record.revokedAt || new Date() > record.expiresAt) {
    return null;
  }

  if (!record.user.status) {
    return null; // User deactivated
  }

  const sessionUser: SessionUser = {
    id: record.user.id,
    loginId: record.user.loginId,
    namaLogin: record.user.namaLogin,
    aksesLevel: record.user.aksesLevel,
  };

  const accessToken = generateAccessToken(sessionUser);
  return { accessToken, user: sessionUser };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { token, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserTokens(userId: number): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * Universal authentication resolver for API routes.
 * Checks Bearer header, access_token cookie, and seamlessly refreshes
 * using refresh_token if the access token has expired or is missing.
 */
export async function getAuthenticatedUser(request: {
  cookies: { get(name: string): { value?: string } | undefined };
  headers: { get(name: string): string | null };
}): Promise<{ user: SessionUser | null; newAccessToken?: string }> {
  // 1. Check Bearer token from Authorization header
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();
    const user = verifyAccessToken(token);
    if (user) return { user };
  }

  // 2. Check access_token cookie
  const accessToken = request.cookies.get("access_token")?.value;
  if (accessToken) {
    const user = verifyAccessToken(accessToken);
    if (user) return { user };
  }

  // 3. Fallback to refresh_token cookie (Auto-renew session)
  const refreshToken = request.cookies.get("refresh_token")?.value;
  if (refreshToken) {
    const refreshed = await refreshAccessToken(refreshToken);
    if (refreshed) {
      return { user: refreshed.user, newAccessToken: refreshed.accessToken };
    }
  }

  return { user: null };
}

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

export interface LoginResult {
  success: boolean;
  user?: SessionUser;
  accessToken?: string;
  refreshToken?: string;
  error?: string;
}

export async function authenticateUser(
  loginId: string,
  password: string,
  ipAddress?: string
): Promise<LoginResult> {
  // Check brute force
  const bruteCheck = checkBruteForce(loginId);
  if (bruteCheck.blocked) {
    await createAuditLog({
      userId: null,
      action: "LOGIN",
      tableName: "users",
      recordId: loginId,
      newData: { event: "LOGIN_BLOCKED", loginId, remainingMinutes: bruteCheck.remainingMinutes },
      ipAddress,
    });
    return {
      success: false,
      error: `Terlalu banyak percobaan login. Coba lagi dalam ${bruteCheck.remainingMinutes} menit.`,
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { loginId },
      select: {
        id: true,
        loginId: true,
        namaLogin: true,
        passwordHash: true,
        aksesLevel: true,
        status: true,
      },
    });

    if (!user) {
      recordFailedLogin(loginId);
      await createAuditLog({
        userId: null,
        action: "LOGIN",
        tableName: "users",
        recordId: loginId,
        newData: { event: "LOGIN_FAILED", reason: "user_not_found", loginId },
        ipAddress,
      });
      return { success: false, error: "Login ID atau password salah." };
    }

    if (!user.status) {
      await createAuditLog({
        userId: user.id,
        action: "LOGIN",
        tableName: "users",
        recordId: user.id.toString(),
        newData: { event: "LOGIN_FAILED", reason: "user_inactive" },
        ipAddress,
      });
      return { success: false, error: "Akun Anda tidak aktif. Hubungi Manager." };
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      recordFailedLogin(loginId);
      await createAuditLog({
        userId: user.id,
        action: "LOGIN",
        tableName: "users",
        recordId: user.id.toString(),
        newData: { event: "LOGIN_FAILED", reason: "wrong_password" },
        ipAddress,
      });
      return { success: false, error: "Login ID atau password salah." };
    }

    // Success — clear brute force counter
    clearLoginAttempts(loginId);

    const sessionUser: SessionUser = {
      id: user.id,
      loginId: user.loginId,
      namaLogin: user.namaLogin,
      aksesLevel: user.aksesLevel,
    };

    const accessToken = generateAccessToken(sessionUser);
    const refreshToken = await generateRefreshToken(user.id);

    // Audit success
    await createAuditLog({
      userId: user.id,
      action: "LOGIN",
      tableName: "users",
      recordId: user.id.toString(),
      newData: { event: "LOGIN_SUCCESS", aksesLevel: user.aksesLevel },
      ipAddress,
    });

    return { success: true, user: sessionUser, accessToken, refreshToken };
  } catch (error) {
    console.error("Authentication error:", error);
    return { success: false, error: "Terjadi kesalahan sistem." };
  }
}

// ============================================
// USER MANAGEMENT
// ============================================

export async function createUser(
  loginId: string,
  namaLogin: string,
  password: string,
  aksesLevel: AksesLevel = "Kasir"
) {
  const passwordHash = await hashPassword(password);
  return prisma.user.create({
    data: {
      loginId,
      namaLogin,
      passwordHash,
      aksesLevel,
    },
  });
}

export async function createDefaultManagerIfNotExists() {
  const managerExists = await prisma.user.findFirst({
    where: { aksesLevel: "Manager" },
  });

  if (!managerExists) {
    await createUser("manager", "Manager", "manager123", "Manager");
    console.log("✅ Default Manager user created (login: manager / pass: manager123)");
  }
}

// ============================================
// SESSION HELPERS
// ============================================

export function isManager(user: SessionUser | null): boolean {
  return user?.aksesLevel === "Manager";
}

export function isAdmin(user: SessionUser | null): boolean {
  return user?.aksesLevel === "Admin" || user?.aksesLevel === "Manager";
}

export function isKasir(user: SessionUser | null): boolean {
  return user?.aksesLevel === "Kasir";
}

export function isGudang(user: SessionUser | null): boolean {
  return user?.aksesLevel === "Gudang";
}
