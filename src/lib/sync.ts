import { db } from "./db"
import { savePhotoToLocalDisk } from "./photos"

export async function syncWithRemote(): Promise<{ ok: boolean; pulled: number; pushed: number; error?: string }> {
  const url = process.env.SYNC_REMOTE_URL
  const secret = process.env.SYNC_SECRET
  if (!url || !secret || process.env.WEB_MODE === "true") {
    return { ok: false, pulled: 0, pushed: 0, error: "Sync no configurado" }
  }

  try {
    // 1. Pull pending data + photos from Cloud (Web Admin uploads)
    const pullRes = await fetch(`${url.replace(/\/$/, "")}/api/sync`, {
      method: "GET",
      headers: { "x-sync-secret": secret },
      cache: "no-store",
    })
    if (!pullRes.ok) return { ok: false, pulled: 0, pushed: 0, error: `HTTP ${pullRes.status}` }
    const cloud = await pullRes.json()

    let pulled = 0
    const ackPhotoIds: string[] = []

    for (const u of cloud.users || []) {
      await db.user.upsert({
        where: { id: u.id },
        update: { name: u.name, email: u.email, passwordHash: u.passwordHash, role: u.role, active: !!u.active },
        create: { id: u.id, name: u.name, email: u.email, passwordHash: u.passwordHash, role: u.role || "OPERATOR", active: !!u.active },
      })
    }

    for (const t of cloud.trips || []) {
      await db.trip.upsert({
        where: { id: t.id },
        update: {
          date: new Date(t.date),
          buyer: t.buyer,
          title: t.title,
          destination: t.destination,
          amountGiven: t.amountGiven,
          source: t.source,
          returnedAmount: t.returnedAmount,
          returnedMethod: t.returnedMethod,
          notes: t.notes,
        },
        create: {
          id: t.id,
          date: new Date(t.date),
          buyer: t.buyer,
          title: t.title,
          destination: t.destination,
          amountGiven: t.amountGiven,
          source: t.source,
          returnedAmount: t.returnedAmount,
          returnedMethod: t.returnedMethod,
          notes: t.notes,
        },
      })
      pulled++
    }

    for (const r of cloud.receipts || []) {
      let savedLocal = false
      if (r.imageData && savePhotoToLocalDisk(r.id, r.imageData)) {
        savedLocal = true
        ackPhotoIds.push(r.id)
      }
      await db.receipt.upsert({
        where: { id: r.id },
        update: {
          tripId: r.tripId,
          date: new Date(r.date),
          receiptNumber: r.receiptNumber,
          supplier: r.supplier,
          amount: r.amount,
          source: r.source,
          photoStatus: savedLocal ? "SAVED_ON_PC" : r.photoStatus,
          notes: r.notes,
        },
        create: {
          id: r.id,
          tripId: r.tripId,
          date: new Date(r.date),
          receiptNumber: r.receiptNumber,
          supplier: r.supplier,
          amount: r.amount,
          source: r.source,
          photoStatus: savedLocal ? "SAVED_ON_PC" : r.photoStatus,
          notes: r.notes,
        },
      })
      pulled++
    }

    for (const ex of cloud.expenses || []) {
      await db.tripExpense.upsert({
        where: { id: ex.id },
        update: { tripId: ex.tripId, date: new Date(ex.date), category: ex.category, amount: ex.amount, notes: ex.notes },
        create: { id: ex.id, tripId: ex.tripId, date: new Date(ex.date), category: ex.category, amount: ex.amount, notes: ex.notes },
      })
      pulled++
    }

    // 2. Push local metadata (NO heavy imageData!) + ackPhotoIds so Cloud deletes temporary photos!
    const [users, trips, receipts, expenses] = await Promise.all([
      db.user.findMany(),
      db.trip.findMany(),
      db.receipt.findMany(),
      db.tripExpense.findMany(),
    ])

    const pushRes = await fetch(`${url.replace(/\/$/, "")}/api/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-sync-secret": secret },
      body: JSON.stringify({
        ackPhotoIds,
        users,
        trips,
        receipts: receipts.map((r) => ({ ...r, imageData: null })),
        expenses,
      }),
    })

    const pushData = pushRes.ok ? await pushRes.json() : { synced: 0 }
    return { ok: pushRes.ok, pulled, pushed: pushData.synced || 0 }
  } catch (e: any) {
    return { ok: false, pulled: 0, pushed: 0, error: e?.message || "Error de sync" }
  }
}
