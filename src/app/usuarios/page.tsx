"use client"

import { useEffect, useState } from "react"
import { UserPlus, Shield, UserCheck, UserX } from "lucide-react"

export default function UsuariosPage() {
  const [users, setUsers] = useState<any[]>([])
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<"OPERATOR" | "ADMIN">("OPERATOR")
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function load() {
    const res = await fetch("/api/users", { cache: "no-store" })
    if (res.ok) {
      const data = await res.json()
      setUsers(data.users || [])
    }
  }

  useEffect(() => { load() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setName(""); setEmail(""); setPassword("")
      setMsg({ ok: true, text: "Usuario creado correctamente." })
      load()
    } else {
      setMsg({ ok: false, text: data.error || "Error al crear usuario" })
    }
  }

  async function toggleActive(u: any) {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, active: !u.active }),
    })
    load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">Gestión de Usuarios</h1>
        <p className="text-sm text-[#64748B]">Crea cuentas propias para Roysc Receipt. En la web, los usuarios comunes solo ven estadísticas y no pueden editar ni borrar.</p>
      </div>

      {msg && (
        <div className={`rounded-2xl border px-4 py-3 text-xs font-medium ${msg.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {msg.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <form onSubmit={handleCreate} className="lg:col-span-5 rounded-2xl border border-black/[0.07] bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#007AFF]" /> Crear nuevo usuario
          </h2>
          <div>
            <label className="text-xs font-medium text-[#475569] block mb-1">Nombre</label>
            <input type="text" required placeholder="Ej. Primo / Contador" value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#F8FAFC] px-3 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[#475569] block mb-1">Correo de acceso</label>
            <input type="email" required placeholder="usuario@roysc.local" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#F8FAFC] px-3 text-sm" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#475569] block mb-1">Contraseña</label>
              <input type="password" required minLength={4} placeholder="Mín. 4 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full h-10 rounded-xl border border-black/10 bg-[#F8FAFC] px-3 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#475569] block mb-1">Rol</label>
              <select value={role} onChange={(e) => setRole(e.target.value as any)} className="w-full h-10 rounded-xl border border-black/10 bg-[#F8FAFC] px-3 text-sm">
                <option value="OPERATOR">Usuario (Solo ver / crear en PC)</option>
                <option value="ADMIN">Administrador (Control total)</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-medium">
            Crear usuario
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-black/[0.07] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold text-[#0F172A]">Usuarios registrados ({users.length})</h2>
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.06] bg-[#F8FAFC] px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#0F172A] truncate">{u.name}</span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${u.role === "ADMIN" ? "bg-blue-50 text-[#007AFF]" : "bg-slate-200/70 text-[#475569]"}`}>
                    <Shield className="w-3 h-3" /> {u.role === "ADMIN" ? "Admin" : "Usuario"}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] truncate">{u.email}</p>
              </div>
              <button
                onClick={() => toggleActive(u)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 border ${
                  u.active ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {u.active ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                {u.active ? "Activo" : "Inactivo"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
