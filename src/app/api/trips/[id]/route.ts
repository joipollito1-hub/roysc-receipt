import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSession, isWebMode } from "@/lib/auth"
import { syncWithRemote } from "@/lib/sync"

export const dynamic = "force-dynamic"

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const trip = await db.trip.findUnique({
    where: { id: params.id },
    include: { receipts: { orderBy: { date: "desc" } }, expenses: { orderBy: { date: "desc" } } },
  })
  if (!trip) return NextResponse.json({ error: "No encontrado" }, { status: 404 })
  return NextResponse.json({ trip })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Solo el administrador puede editar registros." }, { status: 403 })
  }

  try {
    const body = await req.json()
    const data: any = {}
    if (body.date) data.date = new Date(`${String(body.date).slice(0, 10)}T12:00:00Z`)
    if (body.buyer !== undefined) data.buyer = String(body.buyer).trim()
    if (body.title !== undefined) data.title = String(body.title).trim()
    if (body.destination !== undefined) data.destination = String(body.destination).trim()
    if (body.amountGiven !== undefined) data.amountGiven = Number(body.amountGiven)
    if (body.source !== undefined) data.source = body.source === "CAJA" ? "CAJA" : "EXTERNO"
    if (body.returnedAmount !== undefined) data.returnedAmount = Number(body.returnedAmount)
    if (body.returnedMethod !== undefined) data.returnedMethod = body.returnedMethod
    if (body.notes !== undefined) data.notes = body.notes ? String(body.notes) : null

    const trip = await db.trip.update({ where: { id: params.id }, data })
    if (!isWebMode()) void syncWithRemote().catch(() => {})
    return NextResponse.json({ trip })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al actualizar" }, { status: 400 })
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Solo el administrador puede eliminar registros." }, { status: 403 })
  }

  try {
    await db.trip.delete({ where: { id: params.id } })
    if (!isWebMode()) void syncWithRemote().catch(() => {})
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al eliminar" }, { status: 400 })
  }
}
