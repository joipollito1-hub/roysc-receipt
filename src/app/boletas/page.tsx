"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { money, fmtDateShort } from "@/lib/format"
import { Camera, Download, Plus, Receipt, Search, Trash2, X, ZoomIn } from "lucide-react"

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

export default function BoletasGalleryPage() {
  const [receipts, setReceipts] = useState<any[]>([])
  const [q, setQ] = useState("")
  const [source, setSource] = useState("ALL")
  const [kind, setKind] = useState("ALL")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [selected, setSelected] = useState<any>(null)
  const [session, setSession] = useState<{ user?: { role?: string }; webMode?: boolean } | null>(null)

  // Modal nueva boleta externa (sin viaje)
  const [showNew, setShowNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errMsg, setErrMsg] = useState("")
  const [nDate, setNDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [nNum, setNNum] = useState("")
  const [nSupplier, setNSupplier] = useState("")
  const [nAmount, setNAmount] = useState("")
  const [nSource, setNSource] = useState<"EXTERNO" | "CAJA">("EXTERNO")
  const [nNotes, setNNotes] = useState("")
  const [nImage, setNImage] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSession(d))
      .catch(() => {})
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("nueva") === "1") {
      setShowNew(true)
    }
  }, [])

  const load = useCallback(async () => {
    const params = new URLSearchParams()
    if (q) params.set("q", q)
    if (source !== "ALL") params.set("source", source)
    if (kind !== "ALL") params.set("kind", kind)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    const res = await fetch(`/api/receipts?${params.toString()}`, { cache: "no-store" })
    const data = await res.json()
    setReceipts(data.receipts || [])
  }, [q, source, kind, from, to])

  useEffect(() => { load() }, [load])

  const isAdmin = session?.user?.role === "ADMIN"
  const canCreate = !session?.webMode || isAdmin
  const total = receipts.reduce((s, r) => s + Number(r.amount), 0)

  async function createExternalReceipt(e: React.FormEvent) {
    e.preventDefault()
    setErrMsg("")
    setSaving(true)
    try {
      const res = await fetch("/api/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: null,
          date: nDate,
          receiptNumber: nNum,
          supplier: nSupplier,
          amount: Number(nAmount),
          source: nSource,
          imageData: nImage,
          notes: nNotes,
        }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setErrMsg(d.error || "No se pudo guardar la boleta.")
        setSaving(false)
        return
      }
      setNNum(""); setNSupplier(""); setNAmount(""); setNNotes(""); setNImage(null); setNSource("EXTERNO")
      setShowNew(false)
      await load()
    } finally {
      setSaving(false)
    }
  }

  async function deleteReceipt(id: string) {
    if (!confirm("¿Eliminar esta boleta?")) return
    const res = await fetch(`/api/receipts?id=${id}`, { method: "DELETE" })
    if (res.ok) {
      setSelected(null)
      load()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">Galería de Boletas</h1>
          <p className="text-sm text-[#6E6E73]">Boletas de viajes y compras externas. Busca por N° de boleta, proveedor o fechas.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <button
              onClick={() => { setErrMsg(""); setShowNew(true) }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-medium px-4 py-2.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> Nueva Boleta Externa
            </button>
          )}
          <a
            href={`/api/export?from=${from}&to=${to}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D1D1F] hover:bg-black text-white text-xs font-medium px-4 py-2.5 shadow-sm"
          >
            <Download className="w-4 h-4" /> Exportar CSV ({money(total)})
          </a>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs">
          <option value="ALL">Todas las boletas</option>
          <option value="TRIP">Solo de viajes</option>
          <option value="EXTERNAL">Compras externas (sin viaje)</option>
        </select>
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
                <span className={`absolute top-2.5 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-sm ${
                  r.trip ? "bg-black/65 text-white" : "bg-emerald-600 text-white"
                }`}>
                  {r.trip ? "Viaje" : "Compra externa"}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#007AFF] truncate">{r.receiptNumber}</span>
                  <span className="text-xs text-[#6E6E73] tabular-nums">{fmtDateShort(r.date)}</span>
                </div>
                <p className="text-sm font-semibold text-[#1D1D1F] truncate mt-1">{r.supplier}</p>
                <div className="mt-2 pt-2 border-t border-black/[0.06] flex items-center justify-between">
                  <span className="text-[11px] text-[#6E6E73] truncate">{r.trip?.buyer || "Compra externa"}</span>
                  <span className="text-base font-semibold text-[#1D1D1F] tabular-nums">{money(r.amount)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal nueva boleta externa */}
      {showNew && (
        <div onClick={() => setShowNew(false)} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#1D1D1F]">Nueva Boleta (Pedido / Compra sin viaje)</h2>
                <p className="text-xs text-[#6E6E73]">Para pedidos o compras directas sin crear un viaje.</p>
              </div>
              <button onClick={() => setShowNew(false)} className="p-1.5 rounded-lg hover:bg-black/5"><X className="w-4 h-4" /></button>
            </div>

            {errMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{errMsg}</div>
            )}

            <form onSubmit={createExternalReceipt} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Fecha</label>
                  <input type="date" required value={nDate} onChange={(e) => setNDate(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">N° Boleta / Factura</label>
                  <input type="text" required placeholder="Ej. B001-00452" value={nNum} onChange={(e) => setNNum(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Proveedor / Tienda</label>
                <input type="text" required placeholder="Ej. Importadora Lima / Tienda X" value={nSupplier} onChange={(e) => setNSupplier(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Monto (S/)</label>
                  <input type="number" step="0.01" min="0.01" required placeholder="0.00" value={nAmount} onChange={(e) => setNAmount(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Origen del dinero</label>
                  <select value={nSource} onChange={(e) => setNSource(e.target.value as "EXTERNO" | "CAJA")} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs">
                    <option value="EXTERNO">Dinero Externo</option>
                    <option value="CAJA">Dinero de Caja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Producto / detalle del pedido (opcional)</label>
                <input type="text" placeholder="Ej. 2 cajas de producto X, pago Yape..." value={nNotes} onChange={(e) => setNNotes(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#FBFBFD] px-3 text-xs" />
              </div>

              <div>
                <label className="text-[11px] font-medium text-[#6E6E73] block mb-1">Foto de boleta (opcional)</label>
                <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-dashed border-black/20 bg-[#FBFBFD] hover:bg-black/[0.02] cursor-pointer text-xs text-[#1D1D1F]">
                  <Camera className="w-4 h-4 text-[#007AFF]" />
                  <span>{nImage ? "Foto lista ✓ (clic para cambiar)" : "Subir o tomar foto"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      if (f) setNImage(await compressImage(f))
                    }}
                  />
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowNew(false)} className="rounded-xl border border-black/10 px-4 py-2 text-xs font-medium text-[#6E6E73] hover:bg-black/5">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-50 text-white px-4 py-2 text-xs font-medium">
                  {saving ? "Guardando..." : "Guardar Boleta"}
                </button>
              </div>
            </form>
          </div>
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
                  <div className="flex justify-between">
                    <span>Tipo:</span>
                    <strong className="text-[#1D1D1F]">{selected.trip ? selected.trip.title : "Compra externa (sin viaje)"}</strong>
                  </div>
                  {selected.notes && <div className="pt-2 border-t border-black/[0.06]">{selected.notes}</div>}
                </div>
              </div>
              <div className="space-y-2">
                {selected.trip && (
                  <Link href={`/viajes/${selected.trip.id}`} className="block w-full text-center rounded-xl bg-[#007AFF] text-white text-xs font-medium py-2.5">
                    Ir al viaje y cuadre →
                  </Link>
                )}
                {isAdmin && (
                  <button
                    onClick={() => deleteReceipt(selected.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium py-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar boleta
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
