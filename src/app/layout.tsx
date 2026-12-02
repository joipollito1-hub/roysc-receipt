import type { Metadata } from "next"
import "./globals.css"
import { NavShell } from "@/components/nav-shell"

export const metadata: Metadata = {
  title: "Roysc Receipt — Purchases, Trips & Receipts",
  description: "Control empresarial de compras, boletas con foto, viáticos y cuadre",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">
        <NavShell>{children}</NavShell>
      </body>
    </html>
  )
}
