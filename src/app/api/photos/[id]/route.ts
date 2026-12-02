import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { readPhotoFromLocalDisk } from "@/lib/photos"

export const dynamic = "force-dynamic"

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const local = readPhotoFromLocalDisk(params.id)
  if (local) {
    return new NextResponse(new Uint8Array(local.buf), {
      headers: { "Content-Type": local.mime, "Cache-Control": "private, max-age=86400" },
    })
  }

  const r = await db.receipt.findUnique({ where: { id: params.id }, select: { imageData: true } })
  if (r?.imageData) {
    const m = r.imageData.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i)
    if (m) {
      const mime = `image/${m[1].toLowerCase() === "jpg" ? "jpeg" : m[1].toLowerCase()}`
      const buf = Buffer.from(m[2], "base64")
      return new NextResponse(new Uint8Array(buf), {
        headers: { "Content-Type": mime, "Cache-Control": "private, max-age=3600" },
      })
    }
  }

  return NextResponse.json({ error: "Foto no encontrada" }, { status: 404 })
}
