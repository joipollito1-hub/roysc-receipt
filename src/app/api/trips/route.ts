import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSession, isWebMode } from "@/lib/auth"
import { syncWithRemote } from "@/lib/sync"

export const dynamic = "force-dynamic"

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const trips = await db.trip.findMany({
    orderBy: { date: "desc" },
    include: { receipts: { orderBy: { date: "desc" } }, expenses: { orderBy: { date: "desc" } } },
  })
  return NextResponse.json({ trips })
}

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (isWebMode() && session.role !== "ADMIN") {
    return NextResponse.json({ error: "En la web solo el administrador puede crear registros." }, { status: 403 })
  }

  try {
    const body = await req.json()
    const dateStr = String(body.date || new Date().toISOString().slice(0, 10))
    const trip = await db.trip.create({
      data: {
        date: new Date(`${dateStr}T12:00:00Z`),
        buyer: String(body.buyer || "").trim() || "Responsable",
        title: String(body.title || "").trim() || "Compra de mercadería",
        destination: String(body.destination || "Lima").trim(),
        amountGiven: Number(body.amountGiven || 0),
        source: body.source === "CAJA" ? "CAJA" : "EXTERNO",
        returnedAmount: Number(body.returnedAmount || 0),
        returnedMethod: ["EFECTIVO", "YAPE", "NINGUNO"].includes(body.returnedMethod) ? body.returnedMethod : "NINGUNO",
        notes: body.notes ? String(body.notes).trim() : null,
      },
    })
    if (!isWebMode()) void syncWithRemote().catch(() => {})
    return NextResponse.json({ trip }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al crear viaje" }, { status: 400 })
  }
}
