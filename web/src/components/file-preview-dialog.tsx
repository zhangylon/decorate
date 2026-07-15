"use client";

import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isImageMime, isPdfMime } from "@/lib/file-preview";

type FilePreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  title?: string;
};

export function FilePreviewDialog({
  open,
  onOpenChange,
  fileUrl,
  fileName,
  mimeType,
  title,
}: FilePreviewDialogProps) {
  const isPdf = isPdfMime(mimeType, fileName);
  const isImage = isImageMime(mimeType);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="flex h-[90vh] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        <DialogHeader className="shrink-0 flex-row items-center justify-between gap-4 border-b border-slate-200 px-4 py-3">
          <DialogTitle className="truncate pr-8 text-base text-slate-900">
            {title ?? fileName}
          </DialogTitle>
          <Link
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "shrink-0 cursor-pointer",
            )}
          >
            新窗口打开
          </Link>
        </DialogHeader>

        <div className="min-h-0 flex-1 bg-slate-100">
          {isPdf ? (
            <iframe
              src={`${fileUrl}#view=FitH`}
              title={fileName}
              className="h-full w-full border-0 bg-white"
            />
          ) : isImage ? (
            <div className="flex h-full items-center justify-center overflow-auto p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl}
                alt={fileName}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-500">
              <p>该文件类型暂不支持在线预览</p>
              <Link
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants(), "cursor-pointer")}
              >
                下载查看
              </Link>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
