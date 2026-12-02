import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { COOKIE_NAME } from "@/lib/auth"

export async function GET(req: Request) {
  cookies().delete(COOKIE_NAME)
  return NextResponse.redirect(new URL("/login", req.url))
}
