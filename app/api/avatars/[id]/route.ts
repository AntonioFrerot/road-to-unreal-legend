import { connection, NextResponse } from "next/server"
import { avatarFile } from "@/lib/accounts"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await context.params
  const file = await avatarFile(id)
  if (!file) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
  }
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, max-age=300",
    },
  })
}
