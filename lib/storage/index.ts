import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Fotos de producto subidas desde el admin.
 * - "supabase": bucket público "productos" de Supabase Storage (producción).
 * - "local": carpeta .uploads/ servida por /api/archivos/… (desarrollo y pruebas E2E). En Vercel
 *   el disco no es persistente: allí se usa siempre Supabase.
 * STORAGE_DRIVER lo fuerza; por defecto: Supabase si hay DATABASE_URL y clave de servicio.
 * Toda foto se optimiza en el servidor: orientación, máx. 1600 px y WebP.
 */
export type StoredImage = { url: string; width: number; height: number };

const BUCKET = "productos";
const LOCAL_DIR = path.join(process.cwd(), ".uploads");
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export function storageDriver(): "supabase" | "local" {
  const forced = process.env.STORAGE_DRIVER;
  if (forced === "supabase" || forced === "local") return forced;
  return process.env.DATABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "local";
}

export class UploadError extends Error {}

export async function saveProductImage(file: File): Promise<StoredImage> {
  if (!ALLOWED.includes(file.type)) throw new UploadError("Sube una foto JPG, PNG, WebP o AVIF.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("La foto pesa más de 8 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  let width: number;
  let height: number;
  try {
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    output = data;
    width = info.width;
    height = info.height;
  } catch {
    throw new UploadError("No pudimos leer esa imagen.");
  }
  const name = `${new Date().getFullYear()}/${randomUUID()}.webp`;

  if (storageDriver() === "supabase") {
    const admin = supabaseAdmin();
    if (!admin) throw new UploadError("Falta SUPABASE_SERVICE_ROLE_KEY para subir fotos.");
    const { data: bucket } = await admin.storage.getBucket(BUCKET);
    if (!bucket)
      await admin.storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_UPLOAD_BYTES });
    const { error } = await admin.storage
      .from(BUCKET)
      .upload(name, output, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
    if (error) throw new UploadError("No pudimos guardar la foto. Intenta de nuevo.");
    const { data } = admin.storage.from(BUCKET).getPublicUrl(name);
    return { url: data.publicUrl, width, height };
  }

  const target = path.join(LOCAL_DIR, BUCKET, name);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, output);
  return { url: `/api/archivos/${BUCKET}/${name}`, width, height };
}

/** Lee una foto local (solo almacenamiento "local"). Nunca sale de .uploads/. */
export async function readLocalFile(parts: string[]): Promise<Buffer | null> {
  const target = path.normalize(path.join(LOCAL_DIR, ...parts));
  if (!target.startsWith(LOCAL_DIR + path.sep)) return null;
  try {
    return await readFile(target);
  } catch {
    return null;
  }
}
