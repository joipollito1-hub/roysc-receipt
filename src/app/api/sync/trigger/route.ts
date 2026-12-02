import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { syncWithRemote } from "@/lib/sync"

export const dynamic = "force-dynamic"

export async function POST() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  const res = await syncWithRemote()
  return NextResponse.json(res)
}
