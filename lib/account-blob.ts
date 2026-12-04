import { connection } from "next/server"
import { BlobNotFoundError, BlobPreconditionFailedError, del, get, head, put } from "@vercel/blob"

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

function isMissingBlob(error: unknown) {
  if (error instanceof BlobNotFoundError) return true
  if (!error || typeof error !== "object") return false
  const message = "message" in error ? String(error.message) : ""
  return message.includes("does not exist")
}

export async function readStateBlob() {
  let etag: string | null = null
  try {
    etag = (await head(statePath)).etag || null
  } catch (error) {
    if (!isMissingBlob(error)) throw error
  }
  const result = await get(statePath, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200 || !result.stream) {
    if (etag) throw new BlobPreconditionFailedError()
    return { raw: null, etag: null }
  }
  try {
    const current = (await head(statePath)).etag || null
    if (current !== etag) throw new BlobPreconditionFailedError()
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError || isStateConflict(error)) throw error
    if (!isMissingBlob(error)) throw error
  }
  return { raw: await new Response(result.stream).text(), etag }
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
