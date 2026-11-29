import { CookieOptions, Response } from "express";
import { env } from "../../../config/env";

export const AUTH_COOKIE_NAME = "refreshToken";
export const ADMIN_AUTH_COOKIE_NAME = "adminRefreshToken";

/**
 * Standardized cookie options for session refresh tokens
 */
export function getRefreshTokenCookieOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === "production";
  const sameSite = (env.COOKIE_SAME_SITE as "lax" | "none" | "strict") || "lax";

  return {
    httpOnly: true,
    secure: isProduction || sameSite === "none",
    sameSite,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    path: "/api/v1/auth",
    maxAge: env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  };
}

/**
 * Cookie options for clearing the refresh token cookie on logout / session revocation.
 * Path, domain, secure, and sameSite must exactly match the set options.
 */
export function getClearRefreshTokenCookieOptions(): CookieOptions {
  const isProduction = env.NODE_ENV === "production";
  const sameSite = (env.COOKIE_SAME_SITE as "lax" | "none" | "strict") || "lax";

  return {
    httpOnly: true,
    secure: isProduction || sameSite === "none",
    sameSite,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    path: "/api/v1/auth",
  };
}

/**
 * Sets the refresh token HTTP-only cookie on the Express response
 */
export function setRefreshTokenCookie(res: Response, token: string, isAdmin = false): void {
  const cookieName = isAdmin ? ADMIN_AUTH_COOKIE_NAME : AUTH_COOKIE_NAME;
  res.cookie(cookieName, token, getRefreshTokenCookieOptions());
}

/**
 * Clears the refresh token HTTP-only cookie on the Express response
 */
export function clearRefreshTokenCookie(res: Response, isAdmin = false): void {
  const cookieName = isAdmin ? ADMIN_AUTH_COOKIE_NAME : AUTH_COOKIE_NAME;
  res.clearCookie(cookieName, getClearRefreshTokenCookieOptions());
}
