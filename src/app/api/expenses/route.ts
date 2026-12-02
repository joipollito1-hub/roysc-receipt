import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSession, isWebMode } from "@/lib/auth"
import { syncWithRemote } from "@/lib/sync"

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (isWebMode() && session.role !== "ADMIN") {
    return NextResponse.json({ error: "En la web solo el administrador puede registrar viáticos." }, { status: 403 })
  }

  try {
    const body = await req.json()
    const dateStr = String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
    const expense = await db.tripExpense.create({
      data: {
        tripId: String(body.tripId),
        date: new Date(`${dateStr}T12:00:00Z`),
        category: String(body.category || "Pasajes"),
        amount: Number(body.amount || 0),
        notes: body.notes ? String(body.notes).trim() : null,
      },
    })
    if (!isWebMode()) void syncWithRemote().catch(() => {})
    return NextResponse.json({ expense }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al guardar viático" }, { status: 400 })
  }
}

export async function DELETE(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Solo el administrador puede borrar viáticos." }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "id requerido" }, { status: 400 })
  await db.tripExpense.delete({ where: { id } })
  if (!isWebMode()) void syncWithRemote().catch(() => {})
  return NextResponse.json({ ok: true })
}
