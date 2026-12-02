import Link from "next/link"
import { db } from "@/lib/db"
import { getSession, isWebMode } from "@/lib/auth"
import { money, fmtDateShort, computeTripBalance } from "@/lib/format"
import { PurchasesChart, SourceDonut } from "@/components/dashboard-charts"
import { AlertCircle, CheckCircle2, PlaneTakeoff, Receipt, Wallet, ArrowRight, TrendingUp, Layers } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const session = await getSession()
  const webOperatorOnlyStats = isWebMode() && session?.role !== "ADMIN"

  const [trips, receipts, expenses] = await Promise.all([
    db.trip.findMany({
      orderBy: { date: "desc" },
      include: { receipts: { select: { id: true, amount: true } }, expenses: { select: { id: true, amount: true, category: true } } },
    }),
    db.receipt.findMany({
      orderBy: { date: "desc" },
      select: { id: true, amount: true, source: true, date: true },
    }),
    db.tripExpense.findMany({ orderBy: { date: "desc" } }),
  ])

  const totalBoletas = receipts.reduce((s, r) => s + Number(r.amount), 0)
  const totalViaticos = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const totalCaja = receipts.filter((r) => r.source === "CAJA").reduce((s, r) => s + Number(r.amount), 0)
  const totalExterno = receipts.filter((r) => r.source === "EXTERNO").reduce((s, r) => s + Number(r.amount), 0)

  const tripSummaries = trips.map((t) => ({ ...t, calc: computeTripBalance(t) }))
  const pendingTrips = tripSummaries.filter((t) => Math.abs(t.calc.diff) > 0.01)
  const balancedCount = tripSummaries.length - pendingTrips.length
  const totalUnaccounted = tripSummaries.reduce((s, t) => (t.calc.diff > 0 ? s + t.calc.diff : s), 0)

  const chartData = [...tripSummaries]
    .reverse()
    .slice(-10)
    .map((t) => ({
      label: fmtDateShort(t.date).slice(0, 5),
      boletas: t.calc.receiptsTotal,
      viaticos: t.calc.expensesTotal,
    }))

  const catTotals = new Map<string, number>()
  for (const ex of expenses) {
    catTotals.set(ex.category, (catTotals.get(ex.category) || 0) + Number(ex.amount))
  }
  const topCats = Array.from(catTotals.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            {webOperatorOnlyStats ? "Estadísticas de Compras" : "Roysc Receipt · Overview"}
          </h1>
          <p className="text-sm text-[#64748B]">Control ejecutivo de viajes, boletas, viáticos y comparativa Caja vs. Externo.</p>
        </div>
        {!webOperatorOnlyStats && (
          <a
            href="/api/export"
            className="rounded-xl border border-black/10 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-sm transition-colors"
          >
            Exportar CSV Contador
          </a>
        )}
      </div>

      {/* Notificación estilizada estilo Apple Notification */}
      {totalUnaccounted > 0 && (
        <div className="rounded-2xl border border-black/[0.07] bg-white/85 backdrop-blur-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-[#D97706] flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="text-xs sm:text-sm text-[#1E293B]">
              Saldo pendiente por rendir: <strong className="text-[#B45309] tabular-nums">{money(totalUnaccounted)}</strong> en{" "}
              <strong>{pendingTrips.filter((t) => t.calc.diff > 0).length} viaje(s)</strong>.
            </div>
          </div>
          {!webOperatorOnlyStats && (
            <Link href="/viajes" className="text-xs font-semibold text-[#007AFF] hover:underline">
              Revisar liquidación →
            </Link>
          )}
        </div>
      )}

      {/* 3 Tarjetas Wallet con profundidad y degradados */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Card 1: Executive Indigo Metal */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] p-6 text-white shadow-[0_14px_34px_rgba(15,23,42,0.18)] flex flex-col justify-between min-h-[180px]">
          <div className="flex items-center justify-between text-[11px] text-blue-200/70 uppercase tracking-widest">
            <span>ROYSC · TOTAL BOLETAS</span>
            <Receipt className="w-4 h-4 text-blue-300" />
          </div>
          <div className="my-3">
            <div className="text-3xl font-semibold tabular-nums tracking-tight">{money(totalBoletas)}</div>
            <p className="text-xs text-slate-300/80 mt-1">{receipts.length} boletas · Viáticos {money(totalViaticos)}</p>
          </div>
          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>•••• RECEIPTS</span>
            {!webOperatorOnlyStats ? (
              <Link href="/boletas" className="text-blue-300 hover:text-white font-medium">Ver galería →</Link>
            ) : (
              <span>CONSOLIDADO</span>
            )}
          </div>
        </div>

        {/* Card 2: Apple Ocean Blue Glass */}
        <div className="wallet-light-smoke relative overflow-hidden rounded-2xl border border-blue-200/60 bg-gradient-to-br from-[#EFF6FF] via-white to-[#DBEAFE] p-6 shadow-sm flex flex-col justify-between min-h-[180px]">
          <div className="relative z-10 flex items-center justify-between text-[11px] text-[#007AFF] font-semibold uppercase tracking-widest">
            <span>DINERO DE CAJA</span>
            <Wallet className="w-4 h-4" />
          </div>
          <div className="relative z-10 my-3">
            <div className="text-3xl font-semibold text-[#0F172A] tabular-nums tracking-tight">{money(totalCaja)}</div>
            <p className="text-xs text-[#475569] mt-1">Compras financiadas desde caja</p>
          </div>
          <div className="relative z-10 pt-3 border-t border-blue-900/10 flex items-center justify-between text-[11px] text-[#64748B]">
            <span>•••• STORE CASH</span>
            <span className="text-[#007AFF] font-semibold">
              {totalBoletas > 0 ? `${Math.round((totalCaja / totalBoletas) * 100)}% del total` : "0%"}
            </span>
          </div>
        </div>

        {/* Card 3: Warm Amber Gold Glass */}
        <div className="wallet-light-smoke wallet-light-amber relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-br from-[#FFFBEB] via-white to-[#FEF3C7] p-6 shadow-sm flex flex-col justify-between min-h-[180px]">
          <div className="relative z-10 flex items-center justify-between text-[11px] text-[#B45309] font-semibold uppercase tracking-widest">
            <span>DINERO EXTERNO</span>
            <PlaneTakeoff className="w-4 h-4" />
          </div>
          <div className="relative z-10 my-3">
            <div className="text-3xl font-semibold text-[#0F172A] tabular-nums tracking-tight">{money(totalExterno)}</div>
            <p className="text-xs text-[#64748B] mt-1">Compras fuera de caja (propio / primo)</p>
          </div>
          <div className="relative z-10 pt-3 border-t border-amber-900/10 flex items-center justify-between text-[11px] text-[#64748B]">
            <span>•••• EXTERNAL</span>
            <span className="text-[#B45309] font-semibold">
              {totalBoletas > 0 ? `${Math.round((totalExterno / totalBoletas) * 100)}% del total` : "0%"}
            </span>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards SaaSPro Light */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Viajes registrados" value={String(trips.length)} note="Entregas y compras" icon={<PlaneTakeoff className="w-4 h-4 text-[#007AFF]" />} bg="bg-blue-50" />
        <KpiCard title="Total viáticos" value={money(totalViaticos)} note="Pasajes, comida, flete" icon={<Layers className="w-4 h-4 text-violet-600" />} bg="bg-violet-50" />
        <KpiCard title="Viajes cuadrados" value={`${balancedCount}/${trips.length}`} note="Diferencia S/ 0.00" icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />} bg="bg-emerald-50" />
        <KpiCard title="Total general gastado" value={money(totalBoletas + totalViaticos)} note="Boletas + Viáticos" icon={<TrendingUp className="w-4 h-4 text-amber-600" />} bg="bg-amber-50" />
      </div>

      {/* Gráficas + Top Viáticos */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Tendencia de Boletas vs. Viáticos</h2>
              <p className="text-xs text-[#64748B]">Evolución de compras por fecha de viaje</p>
            </div>
          </div>
          <PurchasesChart data={chartData} />
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A] mb-1">Caja vs. Dinero Externo</h2>
            <p className="text-xs text-[#64748B] mb-2">Proporción de financiamiento</p>
            <SourceDonut caja={totalCaja} externo={totalExterno} />
          </div>
          <div className="space-y-2 text-xs pt-3 border-t border-black/[0.06]">
            <div className="flex justify-between">
              <span className="flex items-center gap-2 text-[#64748B]"><span className="w-2.5 h-2.5 rounded-full bg-[#007AFF]" />Dinero de Caja</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">{money(totalCaja)}</span>
            </div>
            <div className="flex justify-between">
              <span className="flex items-center gap-2 text-[#64748B]"><span className="w-2.5 h-2.5 rounded-full bg-[#FF9500]" />Dinero Externo</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">{money(totalExterno)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Viáticos + Viajes Recientes */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">Desglose de Viáticos</h2>
          {topCats.length === 0 ? (
            <p className="text-xs text-[#64748B]">Sin viáticos registrados.</p>
          ) : (
            <div className="space-y-3.5">
              {topCats.map((c, idx) => {
                const pct = totalViaticos > 0 ? (c.value / totalViaticos) * 100 : 0
                const colors = ["bg-[#007AFF]", "bg-violet-500", "bg-[#FF9500]", "bg-emerald-500"]
                return (
                  <div key={c.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#1E293B]">{c.name}</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">{money(c.value)} <span className="text-[#64748B] font-normal ml-1">{pct.toFixed(0)}%</span></span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${colors[idx % colors.length]}`} style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">Viajes y Liquidaciones recientes</h2>
            {!webOperatorOnlyStats && (
              <Link href="/viajes" className="text-xs font-medium text-[#007AFF] hover:underline flex items-center gap-1">
                Ver todos <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
          <div className="space-y-2.5">
            {tripSummaries.slice(0, 5).map((t) => {
              const d = t.calc.diff
              const content = (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.06] bg-[#F8FAFC] hover:bg-slate-100/70 px-4 py-3 transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#0F172A] truncate">{t.title}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${t.source === "CAJA" ? "bg-blue-50 text-[#007AFF]" : "bg-amber-50 text-[#B45309]"}`}>
                        {t.source === "CAJA" ? "Caja" : "Externo"}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">{fmtDateShort(t.date)} · {t.buyer} · {t.receipts.length} boleta(s)</p>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <span className="text-xs font-semibold text-[#0F172A] tabular-nums">{money(t.calc.totalSpent)}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      Math.abs(d) < 0.01 ? "bg-emerald-50 text-emerald-700" : d > 0 ? "bg-amber-50 text-amber-800" : "bg-blue-50 text-[#007AFF]"
                    }`}>
                      {Math.abs(d) < 0.01 ? "Cuadrado" : d > 0 ? `Sobra ${money(d)}` : `Falta ${money(Math.abs(d))}`}
                    </span>
                  </div>
                </div>
              )
              return webOperatorOnlyStats ? <div key={t.id}>{content}</div> : <Link key={t.id} href={`/viajes/${t.id}`}>{content}</Link>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ title, value, note, icon, bg }: { title: string; value: string; note: string; icon: React.ReactNode; bg: string }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm flex items-start justify-between gap-3">
      <div>
        <p className="text-xs text-[#64748B]">{title}</p>
        <p className="text-2xl font-semibold text-[#0F172A] tabular-nums mt-1 tracking-tight">{value}</p>
        <p className="text-[11px] text-[#94A3B8] mt-1">{note}</p>
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>{icon}</div>
    </div>
  )
}
