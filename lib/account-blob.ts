import { connection } from "next/server"
import { BlobPreconditionFailedError, del, get, put } from "@vercel/blob"

const statePath = "accounts/state.json"

export async function usesRemoteStore() {
  await connection()
  return process.env.VERCEL === "1"
}

export function isStateConflict(error: unknown) {
  if (error instanceof BlobPreconditionFailedError) return true
  if (!error || typeof error !== "object") return false
  const name = "name" in error ? String(error.name) : ""
  const message = "message" in error ? String(error.message) : ""
  return name === "BlobPreconditionFailedError" || message.includes("ETag mismatch") || message.includes("Precondition failed")
}

export async function readStateBlob() {
  const result = await get(statePath, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200 || !result.stream) return { raw: null, etag: null }
  return { raw: await new Response(result.stream).text(), etag: result.blob.etag }
}

export async function writeStateBlob(raw: string, etag: string | null) {
  await put(statePath, raw, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
    ...(etag ? { ifMatch: etag } : {}),
  })
}

export async function writeAvatarBlob(id: string, ext: string, bytes: Buffer, type: string) {
  await put(`accounts/avatars/${id}.${ext}`, bytes, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: type,
    cacheControlMaxAge: 0,
  })
}

export async function readAvatarBlob(id: string, ext: string) {
  const result = await get(`accounts/avatars/${id}.${ext}`, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200 || !result.stream) return null
  return Buffer.from(await new Response(result.stream).arrayBuffer())
}

export async function deleteAvatarBlob(id: string, ext: string) {
  await del(`accounts/avatars/${id}.${ext}`)
}
