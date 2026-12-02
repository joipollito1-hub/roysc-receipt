"use client"

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from "recharts"
import { money } from "@/lib/format"

export function PurchasesChart({ data }: { data: { label: string; boletas: number; viaticos: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="cBoletas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#007AFF" stopOpacity={0.22} />
            <stop offset="95%" stopColor="#007AFF" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="cViaticos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#FF9500" stopOpacity={0.22} />
            <stop offset="95%" stopColor="#FF9500" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6E6E73" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#6E6E73" }} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(v: number) => money(v)}
          contentStyle={{ backgroundColor: "rgba(255,255,255,0.95)", border: "1px solid rgba(0,0,0,0.08)", borderRadius: "12px", color: "#1D1D1F" }}
        />
        <Area type="monotone" dataKey="boletas" stroke="#007AFF" strokeWidth={2.5} fill="url(#cBoletas)" name="Boletas" />
        <Area type="monotone" dataKey="viaticos" stroke="#FF9500" strokeWidth={2} fill="url(#cViaticos)" name="Viáticos" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function SourceDonut({ caja, externo }: { caja: number; externo: number }) {
  const hasData = caja > 0 || externo > 0
  const data = hasData
    ? [
        { name: "Dinero de Caja", value: caja, color: "#007AFF" },
        { name: "Dinero Externo", value: externo, color: "#FF9500" },
      ].filter((d) => d.value > 0)
    : [{ name: "Sin datos", value: 1, color: "#E5E5EA" }]

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Tooltip formatter={(v: number) => money(v)} />
        <Pie data={data} cx="50%" cy="50%" innerRadius={52} outerRadius={76} paddingAngle={4} dataKey="value" stroke="none">
          {data.map((d, i) => <Cell key={i} fill={d.color} />)}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  )
}
