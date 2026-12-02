import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSession, hashPassword } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET() {
  const session = await getSession()
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Solo administrador" }, { status: 403 })
  const users = await db.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  })
  return NextResponse.json({ users })
}

export async function POST(req: Request) {
  const session = await getSession()
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Solo administrador" }, { status: 403 })

  try {
    const body = await req.json()
    const name = String(body.name || "").trim()
    const email = String(body.email || "").trim().toLowerCase()
    const password = String(body.password || "")
    const role = body.role === "ADMIN" ? "ADMIN" : "OPERATOR"
    if (!name || !email || password.length < 4) {
      return NextResponse.json({ error: "Nombre, correo y contraseña (mín. 4) requeridos" }, { status: 400 })
    }

    const exists = await db.user.findUnique({ where: { email } })
    if (exists) return NextResponse.json({ error: "Ese correo ya existe" }, { status: 409 })

    const user = await db.user.create({
      data: { name, email, passwordHash: await hashPassword(password), role, active: true },
      select: { id: true, name: true, email: true, role: true, active: true },
    })
    return NextResponse.json({ user }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al crear usuario" }, { status: 400 })
  }
}

export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Solo administrador" }, { status: 403 })

  try {
    const body = await req.json()
    const id = String(body.id || "")
    if (!id) return NextResponse.json({ error: "id requerido" }, { status: 400 })

    const data: any = {}
    if (body.active !== undefined) data.active = Boolean(body.active)
    if (body.role !== undefined) data.role = body.role === "ADMIN" ? "ADMIN" : "OPERATOR"
    if (body.password && String(body.password).length >= 4) {
      data.passwordHash = await hashPassword(String(body.password))
    }

    const user = await db.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, active: true },
    })
    return NextResponse.json({ user })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al actualizar usuario" }, { status: 400 })
  }
}
