import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { saveUpload } from "@/lib/storage";
import { requireProjectAccess } from "@/lib/project-access";
import { isAllowedFolder, validateUploadFile } from "@/lib/upload-config";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "未找到文件" }, { status: 400 });
  }

  const folderParam = formData.get("folder");
  const folder =
    typeof folderParam === "string" && folderParam ? folderParam : "receipts";

  if (!isAllowedFolder(folder)) {
    return NextResponse.json({ error: "无效的上传目录" }, { status: 400 });
  }

  const validationError = validateUploadFile(file, folder);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const url = await saveUpload(file, folder);
  return NextResponse.json({
    url,
    fileName: file.name,
    mimeType: file.type,
    fileSize: file.size,
  });
}
