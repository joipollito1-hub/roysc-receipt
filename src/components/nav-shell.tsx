"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { LayoutDashboard, PlaneTakeoff, Images, Receipt, Users, LogOut, RefreshCw } from "lucide-react"

export function NavShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [session, setSession] = useState<{ user: { name: string; email: string; role: "ADMIN" | "OPERATOR" }; webMode: boolean } | null>(null)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    if (pathname === "/login") return
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSession(d))
      .catch(() => {})
  }, [pathname])

  if (pathname === "/login") return <>{children}</>

  const role = session?.user?.role || "OPERATOR"
  const webMode = session?.webMode ?? false
  const isAdmin = role === "ADMIN"
  const webOperatorOnlyStats = webMode && !isAdmin

  const links = [
    { href: "/", label: webOperatorOnlyStats ? "Estadísticas" : "Dashboard", icon: LayoutDashboard, show: true },
    { href: "/viajes", label: "Viajes y Cuadre", icon: PlaneTakeoff, show: !webOperatorOnlyStats },
    { href: "/boletas", label: "Boletas y Pedidos", icon: Images, show: !webOperatorOnlyStats },
    { href: "/usuarios", label: "Usuarios", icon: Users, show: isAdmin },
  ].filter((l) => l.show)

  async function runSync() {
    setSyncing(true)
    await fetch("/api/sync/trigger", { method: "POST" }).catch(() => {})
    setSyncing(false)
    window.location.reload()
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto max-w-[1680px] 2xl:max-w-[1840px] px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white flex items-center justify-center shadow-sm">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-[15px] tracking-tight text-[#0F172A] block leading-none">Roysc Receipt</span>
              <span className="text-[11px] text-[#64748B]">Purchases · Trips · Receipts</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-black/[0.04] p-1 border border-black/[0.05]">
            {links.map((item) => {
              const Icon = item.icon
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all ${
                    active ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-[#007AFF]" : ""}`} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {!webMode && (
              <button
                onClick={runSync}
                disabled={syncing}
                title="Sincronizar fotos y datos con la Web"
                className="rounded-xl border border-black/10 bg-white hover:bg-black/[0.03] px-3 py-2 text-xs font-medium text-[#0F172A] inline-flex items-center gap-1.5 shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#007AFF] ${syncing ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">{syncing ? "Sincronizando..." : "Sincronizar"}</span>
              </button>
            )}
            {!webOperatorOnlyStats && (
              <>
                <Link
                  href="/boletas?nueva=1"
                  className="rounded-xl border border-[#007AFF]/25 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#007AFF] text-xs font-medium px-3.5 py-2 shadow-sm transition-colors whitespace-nowrap"
                >
                  + Nueva Boleta
                </Link>
                <Link
                  href="/viajes"
                  className="rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-medium px-3.5 py-2 shadow-sm transition-colors whitespace-nowrap"
                >
                  + Nuevo viaje
                </Link>
              </>
            )}
            {session?.user && (
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-black/10">
                <div className="text-right leading-tight">
                  <span className="text-xs font-semibold text-[#0F172A] block">{session.user.name}</span>
                  <span className="text-[10px] text-[#64748B]">{isAdmin ? "Admin" : "Usuario"}</span>
                </div>
                <a href="/api/auth/logout" title="Cerrar sesión" className="p-2 rounded-xl hover:bg-rose-50 text-[#64748B] hover:text-rose-600 transition-colors">
                  <LogOut className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1680px] 2xl:max-w-[1840px] px-4 sm:px-6 lg:px-8 xl:px-10 py-6 pb-24 md:pb-8">
        {children}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-black/[0.08] bg-white/90 backdrop-blur-xl flex justify-around py-2 px-2">
        {links.map((item) => {
          const Icon = item.icon
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
                active ? "text-[#007AFF]" : "text-[#64748B]"
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label.split(" ")[0]}
            </Link>
          )
        })}
        <a href="/api/auth/logout" className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium text-rose-600">
          <LogOut className="w-5 h-5" />
          Salir
        </a>
      </nav>
    </div>
  )
}
