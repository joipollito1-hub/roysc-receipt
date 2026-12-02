"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { money, fmtDateShort, computeTripBalance } from "@/lib/format"
import { CheckCircle2, Plus, Trash2, ArrowRight } from "lucide-react"

export default function ViajesPage() {
  const [trips, setTrips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [buyer, setBuyer] = useState("")
  const [title, setTitle] = useState("")
  const [destination, setDestination] = useState("Lima")
  const [amountGiven, setAmountGiven] = useState("")
  const [source, setSource] = useState<"EXTERNO" | "CAJA">("EXTERNO")
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    const res = await fetch("/api/trips", { cache: "no-store" })
    const data = await res.json()
    setTrips(data.trips || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, buyer, title, destination, amountGiven: Number(amountGiven), source, notes }),
    })
    setSaving(false)
    if (res.ok) {
      setBuyer(""); setTitle(""); setAmountGiven(""); setNotes("")
      load()
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este viaje y todas sus boletas?")) return
    await fetch(`/api/trips/${id}`, { method: "DELETE" })
    load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">Viajes y Liquidación</h1>
        <p className="text-sm text-[#6E6E73]">Registra con cuánto dinero fue (cualquier fecha pasada o actual) y entra al viaje para cargar sus boletas y viáticos.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Crear viaje */}
        <form onSubmit={handleCreate} className="lg:col-span-5 rounded-2xl border border-black/[0.07] bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-[#1D1D1F] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#007AFF]" /> Nuevo Viaje / Entrega de dinero
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#6E6E73] block mb-1">Fecha (editable)</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6E6E73] block mb-1">¿Quién fue?</label>
              <input type="text" required placeholder="Ej. Primo, Kai..." value={buyer} onChange={(e) => setBuyer(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-sm" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#6E6E73] block mb-1">Nombre / Motivo del viaje</label>
            <input type="text" required placeholder="Ej. Compra Mercadería Lima" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-sm" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#6E6E73] block mb-1">Con cuánto fue (S/)</label>
              <input type="number" step="0.01" min="0" required placeholder="1500.00" value={amountGiven} onChange={(e) => setAmountGiven(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6E6E73] block mb-1">Origen del dinero</label>
              <select value={source} onChange={(e) => setSource(e.target.value as any)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-sm">
                <option value="EXTERNO">Dinero Externo</option>
                <option value="CAJA">Dinero de Caja</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#6E6E73] block mb-1">Notas (opcional)</label>
            <input type="text" placeholder="Detalle adicional..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-sm" />
          </div>

          <button type="submit" disabled={saving} className="w-full h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-medium shadow-sm transition-colors">
            {saving ? "Guardando..." : "Crear viaje y cargar boletas"}
          </button>
        </form>

        {/* Lista de viajes */}
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="rounded-2xl bg-white p-6 text-sm text-[#6E6E73]">Cargando viajes...</div>
          ) : trips.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-sm text-[#6E6E73]">No hay viajes aún. Crea el primero a la izquierda.</div>
          ) : (
            trips.map((t) => {
              const calc = computeTripBalance(t)
              return (
                <div key={t.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1D1D1F] truncate">{t.title}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${t.source === "CAJA" ? "bg-blue-50 text-[#007AFF]" : "bg-amber-50 text-[#CC7700]"}`}>
                        {t.source === "CAJA" ? "Caja" : "Externo"}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6E73] mt-1">
                      {fmtDateShort(t.date)} · Responsable: <strong className="text-[#1D1D1F]">{t.buyer}</strong> · {t.receipts.length} boleta(s)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs tabular-nums">
                      <span>Llevó: <strong>{money(t.amountGiven)}</strong></span>
                      <span>Boletas: <strong>{money(calc.receiptsTotal)}</strong></span>
                      <span>Viáticos: <strong>{money(calc.expensesTotal)}</strong></span>
                      <span>Vuelto: <strong>{money(t.returnedAmount)}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {Math.abs(calc.diff) < 0.01 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-1 text-[11px] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Cuadrado
                      </span>
                    ) : calc.diff > 0 ? (
                      <span className="rounded-full bg-amber-50 text-amber-800 px-2.5 py-1 text-[11px] font-medium tabular-nums">
                        Sobra {money(calc.diff)}
                      </span>
                    ) : (
                      <span className="rounded-full bg-blue-50 text-[#007AFF] px-2.5 py-1 text-[11px] font-medium tabular-nums">
                        Falta {money(Math.abs(calc.diff))}
                      </span>
                    )}
                    <Link href={`/viajes/${t.id}`} className="rounded-xl bg-[#1D1D1F] hover:bg-black text-white text-xs font-medium px-3 py-2 flex items-center gap-1">
                      Abrir <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button onClick={() => handleDelete(t.id)} className="rounded-xl border border-black/10 p-2 text-[#6E6E73] hover:text-red-600 hover:bg-red-50 transition-colors" title="Eliminar">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
