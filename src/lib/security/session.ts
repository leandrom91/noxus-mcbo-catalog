import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { signHmacToken, verifyHmacToken } from "./crypto";

export const ADMIN_SESSION_COOKIE = "noxus_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSessionPayload {
  sid: string;
  uid: string;
  role: "admin" | "editor";
  sv: number;
}

export interface AuthenticatedAdmin {
  sessionId: string;
  userId: string;
  email: string;
  fullName: string;
  role: "admin" | "editor";
}

export function createSignedSessionValue(user: {
  id: string;
  role: "admin" | "editor";
  sessionVersion: number;
}): { token: string; sessionId: string } {
  const sessionId = crypto.randomUUID();
  const token = signHmacToken<AdminSessionPayload>(
    {
      sid: sessionId,
      uid: user.id,
      role: user.role,
      sv: user.sessionVersion,
    },
    SESSION_TTL_SECONDS,
  );
  return { token, sessionId };
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken) {
    return null;
  }

  const payload = verifyHmacToken<AdminSessionPayload>(rawToken);
  if (!payload || !payload.uid || !payload.sid) {
    return null;
  }

  try {
    const pool = getDbPool();
    const result = await pool.query<{
      id: string;
      email: string;
      full_name: string;
      role: string;
      session_version: number;
      is_active: boolean;
    }>(
      `SELECT id, email, full_name, role::text, session_version, is_active
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [payload.uid],
    );

    const row = result.rows[0];
    if (!row || !row.is_active) {
      return null;
    }

    if (typeof payload.sv !== "number" || payload.sv !== row.session_version) {
      return null;
    }

    if (row.role !== "admin" && row.role !== "editor") {
      return null;
    }

    return {
      sessionId: payload.sid,
      userId: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
    };
  } catch {
    return null;
  }
}

export async function bumpUserSessionVersion(userId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const pool = getDbPool();
  await pool.query(
    `UPDATE users
     SET session_version = session_version + 1, updated_at = NOW()
     WHERE id = $1`,
    [userId],
  );
}
