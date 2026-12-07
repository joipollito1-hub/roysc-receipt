import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSession, isWebMode } from "@/lib/auth"
import { savePhotoToLocalDisk } from "@/lib/photos"
import { syncWithRemote } from "@/lib/sync"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const q = (searchParams.get("q") || "").trim().toLowerCase()
  const source = searchParams.get("source") || "ALL"
  const kind = searchParams.get("kind") || "ALL"
  const from = searchParams.get("from")
  const to = searchParams.get("to")

  const where: any = {}
  if (source === "CAJA" || source === "EXTERNO") where.source = source
  if (kind === "TRIP") where.tripId = { not: null }
  if (kind === "EXTERNAL") where.tripId = null
  if (from || to) {
    where.date = {}
    if (from) where.date.gte = new Date(`${from}T00:00:00Z`)
    if (to) where.date.lte = new Date(`${to}T23:59:59Z`)
  }

  let receipts = await db.receipt.findMany({
    where,
    orderBy: { date: "desc" },
    select: {
      id: true, tripId: true, date: true, receiptNumber: true, supplier: true,
      amount: true, source: true, photoStatus: true, notes: true, createdAt: true,
      trip: { select: { id: true, title: true, buyer: true } },
    },
  })

  if (q) {
    receipts = receipts.filter(
      (r) =>
        r.receiptNumber.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q) ||
        (r.notes || "").toLowerCase().includes(q) ||
        (r.trip?.buyer || "").toLowerCase().includes(q)
    )
  }

  return NextResponse.json({ receipts })
}

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (isWebMode() && session.role !== "ADMIN") {
    return NextResponse.json({ error: "En la web solo el administrador puede subir boletas." }, { status: 403 })
  }

  try {
    const body = await req.json()
    const dateStr = String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
    const rawImg = body.imageData ? String(body.imageData) : null
    const webMode = isWebMode()

    const receipt = await db.receipt.create({
      data: {
        tripId: body.tripId || null,
        date: new Date(`${dateStr}T12:00:00Z`),
        receiptNumber: String(body.receiptNumber || "").trim() || "S/N",
        supplier: String(body.supplier || "").trim() || "Proveedor",
        amount: Number(body.amount || 0),
        source: body.source === "CAJA" ? "CAJA" : "EXTERNO",
        // En Web se guarda temporalmente hasta que la PC la descargue; en PC va directo a disco!
        imageData: webMode ? rawImg : null,
        photoStatus: rawImg ? (webMode ? "CLOUD_PENDING" : "SAVED_ON_PC") : "NONE",
        notes: body.notes ? String(body.notes).trim() : null,
      },
    })

    if (!webMode && rawImg) {
      savePhotoToLocalDisk(receipt.id, rawImg)
      void syncWithRemote().catch(() => {})
    }

    return NextResponse.json({ receipt: { ...receipt, imageData: null } }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error al guardar boleta" }, { status: 400 })
  }
}

export async function DELETE(req: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Solo el administrador puede borrar boletas." }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "id requerido" }, { status: 400 })
  await db.receipt.delete({ where: { id } })
  if (!isWebMode()) void syncWithRemote().catch(() => {})
  return NextResponse.json({ ok: true })
}
