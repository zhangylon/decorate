import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

export interface StorageAdapter {
  save(file: File, folder: string): Promise<string>;
}

function getUploadDir() {
  return process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
}

export const localStorage: StorageAdapter = {
  async save(file: File, folder: string) {
    const ext = path.extname(file.name) || ".bin";
    const filename = `${randomUUID()}${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(dir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    const fullPath = path.join(dir, filename);
    await writeFile(fullPath, buffer);
    return `/uploads/${folder}/${filename}`;
  },
};

export async function saveUpload(file: File, folder = "receipts") {
  return localStorage.save(file, folder);
}
