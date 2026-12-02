import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { cookies } from "next/headers"
import { db } from "./db"

const SECRET = process.env.JWT_SECRET || "roysc-receipt-dev-secret-2026"
export const COOKIE_NAME = "roysc_session"

export type SessionUser = {
  id: string
  name: string
  email: string
  role: "ADMIN" | "OPERATOR"
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10)
}

export async function comparePassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash)
}

export function signSession(user: SessionUser) {
  return jwt.sign(user, SECRET, { expiresIn: "30d" })
}

export function verifySession(token: string): SessionUser | null {
  try {
    return jwt.verify(token, SECRET) as SessionUser
  } catch {
    return null
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const store = cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null
  const decoded = verifySession(token)
  if (!decoded) return null
  const u = await db.user.findUnique({ where: { id: decoded.id }, select: { id: true, name: true, email: true, role: true, active: true } })
  if (!u || !u.active) return null
  return { id: u.id, name: u.name, email: u.email, role: u.role === "ADMIN" ? "ADMIN" : "OPERATOR" }
}

export function isWebMode() {
  return process.env.WEB_MODE === "true"
}
