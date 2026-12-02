"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Lock, Mail, Receipt } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    setLoading(false)
    if (res.ok) {
      router.push("/")
      router.refresh()
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data.error || "Credenciales inválidas")
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#F5F5F7] via-[#EEF2F7] to-[#E5EAF2]">
      <div className="w-full max-w-sm rounded-3xl border border-black/[0.08] bg-white/90 backdrop-blur-2xl p-7 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white flex items-center justify-center shadow-md mb-3">
            <Receipt className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Roysc Receipt</h1>
          <p className="text-xs text-[#64748B] mt-1">Purchases · Trips · Receipts Control</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-[11px] font-medium text-[#475569] block mb-1">Correo electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3" />
              <input
                type="email"
                required
                placeholder="admin@roysc.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-xl border border-black/10 bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] outline-none focus:border-[#007AFF]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-[#475569] block mb-1">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-3" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 rounded-xl border border-black/10 bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] outline-none focus:border-[#007AFF]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-medium shadow-sm transition-colors mt-2"
          >
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>
      </div>
    </div>
  )
}
