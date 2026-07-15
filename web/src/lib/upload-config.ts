export const ALLOWED_UPLOAD_FOLDERS = ["receipts", "logs", "drawings"] as const;
export type UploadFolder = (typeof ALLOWED_UPLOAD_FOLDERS)[number];

const MB = 1024 * 1024;

export const FOLDER_MAX_BYTES: Record<UploadFolder, number> = {
  receipts: 5 * MB,
  logs: 10 * MB,
  drawings: 20 * MB,
};

export const FOLDER_ALLOWED_MIMES: Record<UploadFolder, string[]> = {
  receipts: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  logs: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  drawings: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ],
};

export function isAllowedFolder(folder: string): folder is UploadFolder {
  return (ALLOWED_UPLOAD_FOLDERS as readonly string[]).includes(folder);
}

export function validateUploadFile(file: File, folder: UploadFolder) {
  const maxBytes = FOLDER_MAX_BYTES[folder];
  if (file.size > maxBytes) {
    return `文件大小不能超过 ${Math.round(maxBytes / MB)}MB`;
  }

  const allowed = FOLDER_ALLOWED_MIMES[folder];
  const mime = file.type || "application/octet-stream";
  if (!allowed.includes(mime)) {
    return `不支持的文件类型：${mime || "未知"}`;
  }

  return null;
}
