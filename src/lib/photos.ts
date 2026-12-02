import fs from "fs"
import path from "path"
import os from "os"

export function getPhotosDir(): string {
  const base = process.env.ROYSC_DATA_DIR || path.join(os.homedir(), "AppData", "Roaming", "roysc-receipt")
  const dir = path.join(base, "photos")
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function savePhotoToLocalDisk(receiptId: string, dataUrl: string): boolean {
  try {
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i)
    if (!match) return false
    const ext = match[1].toLowerCase() === "png" ? "png" : match[1].toLowerCase() === "webp" ? "webp" : "jpg"
    const buf = Buffer.from(match[2], "base64")
    const dir = getPhotosDir()
    fs.writeFileSync(path.join(dir, `${receiptId}.${ext}`), buf)
    return true
  } catch {
    return false
  }
}

export function readPhotoFromLocalDisk(receiptId: string): { buf: Buffer; mime: string } | null {
  try {
    const dir = getPhotosDir()
    for (const [ext, mime] of [["jpg", "image/jpeg"], ["webp", "image/webp"], ["png", "image/png"]] as const) {
      const p = path.join(dir, `${receiptId}.${ext}`)
      if (fs.existsSync(p)) {
        return { buf: fs.readFileSync(p), mime }
      }
    }
    return null
  } catch {
    return null
  }
}
