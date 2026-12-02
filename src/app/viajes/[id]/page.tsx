"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { money, fmtDateShort, toInputDate, computeTripBalance } from "@/lib/format"
import { ArrowLeft, Camera, CheckCircle2, Plus, Receipt, Trash2, AlertTriangle, ZoomIn } from "lucide-react"

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 1200
        const scale = img.width > maxW ? maxW / img.width : 1
        const canvas = document.createElement("canvas")
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext("2d")
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL("image/jpeg", 0.78))
      }
      img.src = String(reader.result || "")
    }
    reader.readAsDataURL(file)
  })
}

export default function ViajeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [trip, setTrip] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [zoomImg, setZoomImg] = useState<string | null>(null)

  // Editable trip fields
  const [editDate, setEditDate] = useState("")
  const [editBuyer, setEditBuyer] = useState("")
  const [editAmount, setEditAmount] = useState("")
  const [editSource, setEditSource] = useState<"CAJA" | "EXTERNO">("EXTERNO")
  const [editReturned, setEditReturned] = useState("")
  const [editRetMethod, setEditRetMethod] = useState("EFECTIVO")
  const [savingTrip, setSavingTrip] = useState(false)

  // New receipt form
  const [rDate, setRDate] = useState("")
  const [rNum, setRNum] = useState("")
  const [rSupplier, setRSupplier] = useState("")
  const [rAmount, setRAmount] = useState("")
  const [rNotes, setRNotes] = useState("")
  const [rImage, setRImage] = useState<string | null>(null)

  // New expense form
  const [eDate, setEDate] = useState("")
  const [eCat, setECat] = useState("Pasajes")
  const [eAmount, setEAmount] = useState("")
  const [eNotes, setENotes] = useState("")

  const load = useCallback(async () => {
    const res = await fetch(`/api/trips/${id}`, { cache: "no-store" })
    const data = await res.json()
    if (data.trip) {
      setTrip(data.trip)
      const dStr = toInputDate(data.trip.date)
      setEditDate(dStr)
      setEditBuyer(data.trip.buyer)
      setEditAmount(String(data.trip.amountGiven))
      setEditSource(data.trip.source)
      setEditReturned(String(data.trip.returnedAmount))
      setEditRetMethod(data.trip.returnedMethod)
      setRDate((prev) => prev || dStr)
      setEDate((prev) => prev || dStr)
    }
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  async function saveTripChanges(e: React.FormEvent) {
    e.preventDefault()
    setSavingTrip(true)
    await fetch(`/api/trips/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: editDate,
        buyer: editBuyer,
        amountGiven: Number(editAmount),
        source: editSource,
        returnedAmount: Number(editReturned || 0),
        returnedMethod: editRetMethod,
      }),
    })
    setSavingTrip(false)
    load()
  }

  async function addReceipt(e: React.FormEvent) {
    e.preventDefault()
    await fetch("/api/receipts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tripId: id,
        date: rDate,
        receiptNumber: rNum,
        supplier: rSupplier,
        amount: Number(rAmount),
        source: trip.source,
        imageData: rImage,
        notes: rNotes,
      }),
    })
    setRNum(""); setRSupplier(""); setRAmount(""); setRNotes(""); setRImage(null)
    load()
  }

  async function deleteReceipt(rid: string) {
    await fetch(`/api/receipts?id=${rid}`, { method: "DELETE" })
    load()
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault()
    await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tripId: id,
        date: eDate,
        category: eCat,
        amount: Number(eAmount),
        notes: eNotes,
      }),
    })
    setEAmount(""); setENotes("")
    load()
  }

  async function deleteExpense(eid: string) {
    await fetch(`/api/expenses?id=${eid}`, { method: "DELETE" })
    load()
  }

  if (loading) return <div className="p-6 text-sm text-[#6E6E73]">Cargando viaje...</div>
  if (!trip) return <div className="p-6 text-sm text-[#6E6E73]">Viaje no encontrado.</div>

  const calc = computeTripBalance(trip)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/viajes" className="text-xs text-[#007AFF] hover:underline inline-flex items-center gap-1 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Volver a viajes
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">{trip.title}</h1>
          <p className="text-xs text-[#6E6E73]">{fmtDateShort(trip.date)} · {trip.buyer} · Origen: {trip.source === "CAJA" ? "Dinero de Caja" : "Dinero Externo"}</p>
        </div>

        {/* Estado de cuadre */}
        <div className={`rounded-2xl px-4 py-3 border shadow-sm flex items-center gap-3 ${
          Math.abs(calc.diff) < 0.01
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : calc.diff > 0
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-blue-50 border-blue-200 text-[#0055B3]"
        }`}>
          {Math.abs(calc.diff) < 0.01 ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertTriangle className="w-5 h-5 text-[#FF9500]" />}
          <div className="text-xs">
            <span className="font-semibold block">
              {Math.abs(calc.diff) < 0.01
                ? "Cuadre perfecto (S/ 0.00)"
                : calc.diff > 0
                  ? `Sobra ${money(calc.diff)} sin declarar / devolver`
                  : `Gastó ${money(Math.abs(calc.diff))} de más (se le debe)`}
            </span>
            <span className="opacity-80 tabular-nums">
              Llevó {money(trip.amountGiven)} − Gastó {money(calc.totalSpent)} − Devuelto {money(trip.returnedAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Cuadre y edición libre de fecha/vuelto */}
      <form onSubmit={saveTripChanges} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end">
        <div>
          <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Fecha viaje</label>
          <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Responsable</label>
          <input type="text" value={editBuyer} onChange={(e) => setEditBuyer(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Con cuánto fue (S/)</label>
          <input type="number" step="0.01" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Origen</label>
          <select value={editSource} onChange={(e) => setEditSource(e.target.value as any)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs">
            <option value="EXTERNO">Dinero Externo</option>
            <option value="CAJA">Dinero de Caja</option>
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Vuelto devuelto (S/)</label>
          <input type="number" step="0.01" min="0" value={editReturned} onChange={(e) => setEditReturned(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
        </div>
        <button type="submit" disabled={savingTrip} className="h-9 rounded-xl bg-[#1D1D1F] hover:bg-black text-white text-xs font-medium px-4">
          {savingTrip ? "Guardando..." : "Guardar cuadre"}
        </button>
      </form>

      {/* 2 Columnas: Boletas con Foto + Viáticos */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Boletas */}
        <div className="lg:col-span-7 space-y-4">
          <form onSubmit={addReceipt} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-[#1D1D1F] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#007AFF]" /> Agregar Boleta ({trip.receipts.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Fecha boleta</label>
                <input type="date" required value={rDate} onChange={(e) => setRDate(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">N° Boleta / Factura</label>
                <input type="text" required placeholder="B001-00452" value={rNum} onChange={(e) => setRNum(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Monto (S/)</label>
                <input type="number" step="0.01" min="0.01" required placeholder="250.00" value={rAmount} onChange={(e) => setRAmount(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Tienda / Proveedor</label>
                <input type="text" required placeholder="Importadora..." value={rSupplier} onChange={(e) => setRSupplier(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Notas / Productos</label>
                <input type="text" placeholder="Detalle..." value={rNotes} onChange={(e) => setRNotes(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-[#FBFBFD] hover:bg-black/[0.04] px-3 py-2 text-xs font-medium cursor-pointer">
                <Camera className="w-4 h-4 text-[#007AFF]" />
                {rImage ? "Foto lista ✓ (cambiar)" : "Subir foto de boleta"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (f) setRImage(await compressImage(f))
                  }}
                />
              </label>
              <button type="submit" className="h-9 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-medium px-4 inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Guardar boleta
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Boletas del viaje</h3>
              <span className="text-sm font-semibold text-[#007AFF] tabular-nums">{money(calc.receiptsTotal)}</span>
            </div>
            {trip.receipts.length === 0 ? (
              <p className="text-xs text-[#6E6E73] py-4">Sin boletas cargadas aún.</p>
            ) : (
              trip.receipts.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.06] bg-[#FBFBFD] p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {r.photoStatus && r.photoStatus !== "NONE" ? (
                      <button type="button" onClick={() => setZoomImg(`/api/photos/${r.id}`)} className="relative w-12 h-12 rounded-lg overflow-hidden border border-black/10 shrink-0 group">
                        <img src={`/api/photos/${r.id}`} loading="lazy" alt={r.receiptNumber} className="w-full h-full object-cover" />
                        <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                          <ZoomIn className="w-4 h-4" />
                        </span>
                      </button>
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-black/[0.04] flex items-center justify-center text-[#8E8E93] shrink-0">
                        <Receipt className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1D1D1F] truncate">{r.supplier} · <span className="text-[#007AFF]">{r.receiptNumber}</span></p>
                      <p className="text-[11px] text-[#6E6E73]">{fmtDateShort(r.date)} {r.notes ? `· ${r.notes}` : ""}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-[#1D1D1F] tabular-nums">{money(r.amount)}</span>
                    <button onClick={() => deleteReceipt(r.id)} className="p-1.5 text-[#8E8E93] hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Viáticos */}
        <div className="lg:col-span-5 space-y-4">
          <form onSubmit={addExpense} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-[#1D1D1F]">Agregar Viático / Gasto de viaje</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Fecha</label>
                <input type="date" required value={eDate} onChange={(e) => setEDate(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Concepto</label>
                <select value={eCat} onChange={(e) => setECat(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs">
                  {["Pasajes", "Comida", "Movilidad", "Flete / Carga", "Otros"].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Monto (S/)</label>
                <input type="number" step="0.01" min="0.01" required placeholder="25.00" value={eAmount} onChange={(e) => setEAmount(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
              <div>
                <label className="text-[11px] text-[#6E6E73] block mb-1">Detalle</label>
                <input type="text" placeholder="Opcional..." value={eNotes} onChange={(e) => setENotes(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 bg-[#FBFBFD] px-2.5 text-xs" />
              </div>
            </div>
            <button type="submit" className="w-full h-9 rounded-xl bg-[#FF9500] hover:bg-[#E08600] text-white text-xs font-medium">
              + Agregar viático
            </button>
          </form>

          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1D1D1F]">Viáticos ({trip.expenses.length})</h3>
              <span className="text-sm font-semibold text-[#CC7700] tabular-nums">{money(calc.expensesTotal)}</span>
            </div>
            {trip.expenses.length === 0 ? (
              <p className="text-xs text-[#6E6E73] py-3">Sin viáticos registrados.</p>
            ) : (
              trip.expenses.map((ex: any) => (
                <div key={ex.id} className="flex items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-[#FBFBFD] px-3 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-[#1D1D1F]">{ex.category}</span>
                    <span className="text-[#6E6E73] block text-[11px]">{fmtDateShort(ex.date)} {ex.notes ? `· ${ex.notes}` : ""}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#1D1D1F] tabular-nums">{money(ex.amount)}</span>
                    <button onClick={() => deleteExpense(ex.id)} className="p-1 text-[#8E8E93] hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal Zoom de foto */}
      {zoomImg && (
        <div onClick={() => setZoomImg(null)} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <img src={zoomImg} alt="Boleta ampliada" className="max-h-[90vh] max-w-[95vw] rounded-2xl shadow-2xl object-contain" />
        </div>
      )}
    </div>
  )
}
