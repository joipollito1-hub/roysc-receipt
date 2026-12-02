export function money(v: number | string | null | undefined) {
  const n = Number(v ?? 0)
  const sign = n < 0 ? "-" : ""
  return `${sign}S/ ${Math.abs(n).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function fmtDateShort(d: Date | string) {
  const dt = typeof d === "string" ? new Date(d) : d
  return dt.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })
}

export function toInputDate(d: Date | string) {
  const dt = typeof d === "string" ? new Date(d) : d
  return dt.toISOString().slice(0, 10)
}

export function computeTripBalance(trip: {
  amountGiven: number
  returnedAmount: number
  receipts: Array<{ amount: number }>
  expenses: Array<{ amount: number }>
}) {
  const receiptsTotal = trip.receipts.reduce((s, r) => s + Number(r.amount), 0)
  const expensesTotal = trip.expenses.reduce((s, e) => s + Number(e.amount), 0)
  const totalSpent = receiptsTotal + expensesTotal
  const expectedReturn = Number((trip.amountGiven - totalSpent).toFixed(2))
  const diff = Number((expectedReturn - trip.returnedAmount).toFixed(2))
  // diff > 0: sobra dinero sin declarar/devolver
  // diff < 0: gastó de más (se le debe al comprador)
  // diff === 0: cuadrado perfecto
  return { receiptsTotal, expensesTotal, totalSpent, expectedReturn, diff }
}
