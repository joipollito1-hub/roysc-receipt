import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { db } from "@/lib/db"
import { comparePassword, signSession, COOKIE_NAME } from "@/lib/auth"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const email = String(body.email || "").trim().toLowerCase()
    const password = String(body.password || "")
    if (!email || !password) return NextResponse.json({ error: "Correo y contraseña requeridos" }, { status: 400 })

    const user = await db.user.findUnique({ where: { email } })
    if (!user || !user.active) return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 })

    const valid = await comparePassword(password, user.passwordHash)
    if (!valid) return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 })

    const role = user.role === "ADMIN" ? "ADMIN" : "OPERATOR"
    const token = signSession({ id: user.id, name: user.name, email: user.email, role })
    cookies().set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    })

    return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role } })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al iniciar sesión" }, { status: 500 })
  }
}
