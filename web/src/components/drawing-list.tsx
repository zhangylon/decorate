"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, FileText, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DrawingUploadForm } from "@/components/drawing-upload-form";
import { FilePreviewDialog } from "@/components/file-preview-dialog";
import { isImageMime, isPdfMime } from "@/lib/file-preview";
import { DRAWING_CATEGORY_LABELS } from "@/lib/templates/drawing-template";
import { cn } from "@/lib/utils";

type Phase = { id: string; name: string };

type Drawing = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number | null;
  createdAt: string;
  phase: { id: string; name: string } | null;
};

function formatFileSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DrawingList({
  drawings,
  phases,
  canEdit,
}: {
  drawings: Drawing[];
  phases: Phase[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showUpload, setShowUpload] = useState(false);
  const [previewDrawing, setPreviewDrawing] = useState<Drawing | null>(null);

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return drawings;
    return drawings.filter((d) => d.category === categoryFilter);
  }, [drawings, categoryFilter]);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`确定删除图纸「${name}」？`)) return;
    const res = await fetch(`/api/drawings/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("删除失败");
      return;
    }
    toast.success("已删除");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">图纸管理</h2>
          <p className="text-slate-600">
            平面图、水电图、效果图等，共 {drawings.length} 份
          </p>
        </div>
        {canEdit && (
          <Button
            onClick={() => setShowUpload((v) => !v)}
            className="cursor-pointer bg-teal-600 hover:bg-teal-700"
          >
            {showUpload ? "取消上传" : "上传图纸"}
          </Button>
        )}
      </div>

      {showUpload && canEdit && (
        <DrawingUploadForm
          phases={phases}
          onSuccess={() => {
            setShowUpload(false);
            router.refresh();
          }}
        />
      )}

      <Select
        value={categoryFilter}
        onValueChange={(v) => v && setCategoryFilter(v)}
      >
        <SelectTrigger className="w-full max-w-xs cursor-pointer">
          <SelectValue
            placeholder="筛选分类"
            labels={{
              all: "全部分类",
              ...DRAWING_CATEGORY_LABELS,
            }}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部分类</SelectItem>
          {Object.entries(DRAWING_CATEGORY_LABELS).map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {filtered.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="py-12 text-center text-slate-500">
            {drawings.length === 0
              ? "还没有上传图纸，支持 JPG、PNG、PDF"
              : "该分类下暂无图纸"}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((drawing) => {
            const isImage = isImageMime(drawing.mimeType);
            const isPdf = isPdfMime(drawing.mimeType, drawing.fileName);

            return (
              <Card
                key={drawing.id}
                className="overflow-hidden border-slate-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setPreviewDrawing(drawing)}
                  className="relative block aspect-[4/3] w-full cursor-pointer bg-slate-100 transition-opacity hover:opacity-95"
                >
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={drawing.fileUrl}
                      alt={drawing.name}
                      className="h-full w-full object-cover"
                    />
                  ) : isPdf ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-200 text-slate-600">
                      <FileText className="h-12 w-12" />
                      <span className="text-sm font-medium">PDF · 点击预览</span>
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
                      <FileText className="h-12 w-12" />
                      <span className="text-sm">点击查看</span>
                    </div>
                  )}
                </button>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-1 text-base text-slate-900">
                      {drawing.name}
                    </CardTitle>
                    <Badge variant="outline" className="shrink-0">
                      {DRAWING_CATEGORY_LABELS[drawing.category]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {drawing.description && (
                    <p className="line-clamp-2 text-sm text-slate-600">
                      {drawing.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                    {drawing.phase && <span>工序：{drawing.phase.name}</span>}
                    {drawing.fileSize && (
                      <span>{formatFileSize(drawing.fileSize)}</span>
                    )}
                    <span>
                      {new Date(drawing.createdAt).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewDrawing(drawing)}
                      className="cursor-pointer"
                    >
                      <Eye className="mr-1 h-4 w-4" />
                      预览
                    </Button>
                    {canEdit && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(drawing.id, drawing.name)}
                        className={cn(
                          "cursor-pointer text-red-600 hover:text-red-700",
                        )}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {previewDrawing && (
        <FilePreviewDialog
          open={Boolean(previewDrawing)}
          onOpenChange={(open) => !open && setPreviewDrawing(null)}
          fileUrl={previewDrawing.fileUrl}
          fileName={previewDrawing.fileName}
          mimeType={previewDrawing.mimeType}
          title={previewDrawing.name}
        />
      )}
    </div>
  );
}
