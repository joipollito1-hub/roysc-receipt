"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { money, fmtDateShort } from "@/lib/format"
import { Download, Receipt, Search, X, ZoomIn } from "lucide-react"

export default function BoletasGalleryPage() {
  const [receipts, setReceipts] = useState<any[]>([])
  const [q, setQ] = useState("")
  const [source, setSource] = useState("ALL")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [selected, setSelected] = useState<any>(null)

  const load = useCallback(async () => {
    const params = new URLSearchParams()
    if (q) params.set("q", q)
    if (source !== "ALL") params.set("source", source)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    const res = await fetch(`/api/receipts?${params.toString()}`, { cache: "no-store" })
    const data = await res.json()
    setReceipts(data.receipts || [])
  }, [q, source, from, to])

  useEffect(() => { load() }, [load])

  const total = receipts.reduce((s, r) => s + Number(r.amount), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">Galería de Boletas</h1>
          <p className="text-sm text-[#6E6E73]">Busca por N° de boleta, proveedor o rango de fechas y revisa cada foto para contador.</p>
        </div>
        <a
          href={`/api/export?from=${from}&to=${to}`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1D1D1F] hover:bg-black text-white text-xs font-medium px-4 py-2.5 shadow-sm"
        >
          <Download className="w-4 h-4" /> Exportar CSV ({money(total)})
        </a>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3 top-3" />
          <input
            type="text"
            placeholder="N° boleta, proveedor, responsable..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] pl-9 pr-3 text-xs"
          />
        </div>
        <select value={source} onChange={(e) => setSource(e.target.value)} className="h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs">
          <option value="ALL">Todos los orígenes</option>
          <option value="CAJA">Dinero de Caja</option>
          <option value="EXTERNO">Dinero Externo</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" title="Desde" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" title="Hasta" />
      </div>

      {/* Galería */}
      {receipts.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#6E6E73]">No se encontraron boletas con esos filtros.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {receipts.map((r) => (
            <div key={r.id} onClick={() => setSelected(r)} className="cursor-pointer group rounded-2xl border border-black/[0.07] bg-white overflow-hidden shadow-sm hover:shadow-md transition-all">
              <div className="relative h-44 bg-[#F2F2F7] flex items-center justify-center overflow-hidden">
                {r.photoStatus && r.photoStatus !== "NONE" ? (
                  <>
                    <img src={`/api/photos/${r.id}`} loading="lazy" alt={r.receiptNumber} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/60 text-white p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </>
                ) : (
                  <div className="text-center text-[#8E8E93]">
                    <Receipt className="w-8 h-8 mx-auto mb-1 opacity-50" />
                    <span className="text-[11px]">Sin foto adjunta</span>
                  </div>
                )}
                <span className={`absolute top-2.5 left-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-sm ${
                  r.source === "CAJA" ? "bg-[#007AFF] text-white" : "bg-[#FF9500] text-white"
                }`}>
                  {r.source === "CAJA" ? "Caja" : "Externo"}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#007AFF] truncate">{r.receiptNumber}</span>
                  <span className="text-xs text-[#6E6E73] tabular-nums">{fmtDateShort(r.date)}</span>
                </div>
                <p className="text-sm font-semibold text-[#1D1D1F] truncate mt-1">{r.supplier}</p>
                <div className="mt-2 pt-2 border-t border-black/[0.06] flex items-center justify-between">
                  <span className="text-[11px] text-[#6E6E73] truncate">{r.trip?.buyer || "Compra"}</span>
                  <span className="text-base font-semibold text-[#1D1D1F] tabular-nums">{money(r.amount)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal detalle + Zoom */}
      {selected && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl grid md:grid-cols-2">
            <div className="bg-[#1D1D1F] flex items-center justify-center min-h-[300px] max-h-[75vh]">
              {selected.photoStatus && selected.photoStatus !== "NONE" ? (
                <img src={`/api/photos/${selected.id}`} alt={selected.receiptNumber} className="w-full h-full object-contain" />
              ) : (
                <span className="text-white/50 text-xs">Sin foto</span>
              )}
            </div>
            <div className="p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#007AFF]">{selected.receiptNumber}</span>
                  <button onClick={() => setSelected(null)} className="p-1 rounded-lg hover:bg-black/5"><X className="w-4 h-4" /></button>
                </div>
                <h3 className="text-lg font-semibold text-[#1D1D1F] mt-1">{selected.supplier}</h3>
                <p className="text-2xl font-bold text-[#1D1D1F] tabular-nums mt-2">{money(selected.amount)}</p>
                <div className="mt-4 space-y-2 text-xs text-[#6E6E73]">
                  <div className="flex justify-between"><span>Fecha:</span><strong className="text-[#1D1D1F]">{fmtDateShort(selected.date)}</strong></div>
                  <div className="flex justify-between"><span>Origen:</span><strong className="text-[#1D1D1F]">{selected.source === "CAJA" ? "Dinero de Caja" : "Dinero Externo"}</strong></div>
                  {selected.trip && <div className="flex justify-between"><span>Viaje:</span><strong className="text-[#1D1D1F]">{selected.trip.title}</strong></div>}
                  {selected.notes && <div className="pt-2 border-t border-black/[0.06]">{selected.notes}</div>}
                </div>
              </div>
              {selected.trip && (
                <Link href={`/viajes/${selected.trip.id}`} className="w-full text-center rounded-xl bg-[#007AFF] text-white text-xs font-medium py-2.5">
                  Ir al viaje y cuadre →
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
