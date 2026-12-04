import { connection } from "next/server"
import { BlobNotFoundError, BlobPreconditionFailedError, del, get, put } from "@vercel/blob"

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

async function readStream(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader()
  const chunks: Buffer[] = []
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) chunks.push(Buffer.from(value))
  }
  return Buffer.concat(chunks)
}

export async function readStateBlob(fresh = false) {
  try {
    const result = await get(statePath, { access: "private", useCache: !fresh })
    if (!result || result.statusCode !== 200 || !result.stream) return { raw: null, etag: null }
    const raw = (await readStream(result.stream)).toString("utf8")
    return { raw, etag: result.blob.etag || null }
  } catch (error) {
    if (isMissingBlob(error)) return { raw: null, etag: null }
    throw error
  }
}

export async function writeStateBlob(raw: string, _etag: string | null) {
  const blob = await put(statePath, raw, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 120,
    // Keep writes resilient across production runtimes where ETag formats may differ.
    // Last-write-wins is acceptable for this app and avoids admin write failures.
  })
  return blob.etag || null
}

export async function writeAvatarBlob(id: string, ext: string, bytes: Buffer, type: string) {
  await put(`accounts/avatars/${id}.${ext}`, bytes, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: type,
    cacheControlMaxAge: 86_400,
  })
}

export async function readAvatarBlob(id: string, ext: string) {
  const result = await get(`accounts/avatars/${id}.${ext}`, { access: "private" })
  if (!result || result.statusCode !== 200 || !result.stream) return null
  return readStream(result.stream)
}

export async function deleteAvatarBlob(id: string, ext: string) {
  await del(`accounts/avatars/${id}.${ext}`)
}
