import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const from = searchParams.get("from")
  const to = searchParams.get("to")
  const where: any = {}
  if (from || to) {
    where.date = {}
    if (from) where.date.gte = new Date(`${from}T00:00:00Z`)
    if (to) where.date.lte = new Date(`${to}T23:59:59Z`)
  }
  const receipts = await db.receipt.findMany({
    where,
    orderBy: { date: "desc" },
    include: { trip: true },
  })

  const lines = ["Fecha,N_Boleta,Proveedor,Monto_S,Origen,Viaje,Responsable,Notas"]
  for (const r of receipts) {
    const d = r.date.toISOString().slice(0, 10)
    const esc = (s: string) => `"${String(s || "").replace(/"/g, '""')}"`
    lines.push([d, esc(r.receiptNumber), esc(r.supplier), r.amount.toFixed(2), r.source, esc(r.trip?.title || "Independiente"), esc(r.trip?.buyer || ""), esc(r.notes || "")].join(","))
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="compras-boletas.csv"',
    },
  })
}
