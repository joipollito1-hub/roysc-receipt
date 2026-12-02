import { NextResponse } from "next/server"
import crypto from "crypto"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

function checkSecret(req: Request) {
  const secret = process.env.SYNC_SECRET
  const header = req.headers.get("x-sync-secret")
  if (!secret || !header) return false
  const a = Buffer.from(secret)
  const b = Buffer.from(header)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export async function GET(req: Request) {
  if (!checkSecret(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const [users, trips, receipts, expenses] = await Promise.all([
    db.user.findMany(),
    db.trip.findMany(),
    db.receipt.findMany(),
    db.tripExpense.findMany(),
  ])

  return NextResponse.json({ users, trips, receipts, expenses })
}

export async function POST(req: Request) {
  if (!checkSecret(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  try {
    const body = await req.json()
    let synced = 0

    // Borrar fotos temporales de la nube que la PC ya guardó en su disco local!
    for (const pid of body.ackPhotoIds || []) {
      await db.receipt.updateMany({
        where: { id: String(pid) },
        data: { imageData: null, photoStatus: "SAVED_ON_PC" },
      })
      synced++
    }

    for (const u of body.users || []) {
      await db.user.upsert({
        where: { id: u.id },
        update: { name: u.name, email: u.email, passwordHash: u.passwordHash, role: u.role, active: !!u.active },
        create: { id: u.id, name: u.name, email: u.email, passwordHash: u.passwordHash, role: u.role || "OPERATOR", active: !!u.active },
      })
      synced++
    }

    for (const t of body.trips || []) {
      await db.trip.upsert({
        where: { id: t.id },
        update: {
          date: new Date(t.date),
          buyer: t.buyer,
          title: t.title,
          destination: t.destination,
          amountGiven: Number(t.amountGiven),
          source: t.source,
          returnedAmount: Number(t.returnedAmount),
          returnedMethod: t.returnedMethod,
          notes: t.notes ?? null,
        },
        create: {
          id: t.id,
          date: new Date(t.date),
          buyer: t.buyer,
          title: t.title,
          destination: t.destination,
          amountGiven: Number(t.amountGiven),
          source: t.source,
          returnedAmount: Number(t.returnedAmount),
          returnedMethod: t.returnedMethod,
          notes: t.notes ?? null,
        },
      })
      synced++
    }

    for (const r of body.receipts || []) {
      await db.receipt.upsert({
        where: { id: r.id },
        update: {
          tripId: r.tripId ?? null,
          date: new Date(r.date),
          receiptNumber: r.receiptNumber,
          supplier: r.supplier,
          amount: Number(r.amount),
          source: r.source,
          photoStatus: r.photoStatus || "NONE",
          notes: r.notes ?? null,
        },
        create: {
          id: r.id,
          tripId: r.tripId ?? null,
          date: new Date(r.date),
          receiptNumber: r.receiptNumber,
          supplier: r.supplier,
          amount: Number(r.amount),
          source: r.source,
          photoStatus: r.photoStatus || "NONE",
          notes: r.notes ?? null,
        },
      })
      synced++
    }

    for (const ex of body.expenses || []) {
      await db.tripExpense.upsert({
        where: { id: ex.id },
        update: { tripId: ex.tripId, date: new Date(ex.date), category: ex.category, amount: Number(ex.amount), notes: ex.notes ?? null },
        create: { id: ex.id, tripId: ex.tripId, date: new Date(ex.date), category: ex.category, amount: Number(ex.amount), notes: ex.notes ?? null },
      })
      synced++
    }

    return NextResponse.json({ ok: true, synced })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error de sync" }, { status: 400 })
  }
}
