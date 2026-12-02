import { NextResponse } from "next/server"
import { getSession, isWebMode } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  return NextResponse.json({ user, webMode: isWebMode() })
}
