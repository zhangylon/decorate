"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DRAWING_CATEGORY_LABELS } from "@/lib/templates/drawing-template";

type Phase = { id: string; name: string };

export function DrawingUploadForm({
  phases,
  onSuccess,
}: {
  phases: Phase[];
  onSuccess: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("other");
  const [phaseId, setPhaseId] = useState("none");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast.error("请选择文件");
      return;
    }
    if (!name.trim()) {
      toast.error("请填写图纸名称");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "drawings");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) {
        const data = await uploadRes.json();
        throw new Error(data.error ?? "上传失败");
      }
      const uploadData = await uploadRes.json();

      const res = await fetch("/api/drawings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          category,
          fileUrl: uploadData.url,
          fileName: uploadData.fileName ?? file.name,
          mimeType: uploadData.mimeType ?? file.type,
          fileSize: uploadData.fileSize ?? file.size,
          phaseId: phaseId === "none" ? null : phaseId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "保存失败");
      }

      toast.success("图纸已上传");
      setName("");
      setDescription("");
      setCategory("other");
      setPhaseId("none");
      setFile(null);
      onSuccess();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "上传失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-teal-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-slate-900">上传图纸</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="drawing-file">文件</Label>
            <Input
              id="drawing-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                const selected = e.target.files?.[0] ?? null;
                setFile(selected);
                if (selected && !name) {
                  setName(selected.name.replace(/\.[^.]+$/, ""));
                }
              }}
              required
            />
            <p className="text-xs text-slate-500">支持 JPG、PNG、PDF，最大 20MB</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="drawing-name">名称</Label>
              <Input
                id="drawing-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如：客厅平面图"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>分类</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v)}>
                <SelectTrigger className="cursor-pointer">
                  <SelectValue labels={DRAWING_CATEGORY_LABELS} />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(DRAWING_CATEGORY_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>关联工序（可选）</Label>
            <Select value={phaseId} onValueChange={(v) => v && setPhaseId(v)}>
              <SelectTrigger className="cursor-pointer">
                <SelectValue
                  labels={{ none: "不关联" }}
                  getLabel={(id) => phases.find((p) => p.id === id)?.name}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">不关联</SelectItem>
                {phases.map((phase) => (
                  <SelectItem key={phase.id} value={phase.id}>
                    {phase.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="drawing-desc">备注（可选）</Label>
            <Textarea
              id="drawing-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="版本说明、注意事项等"
              rows={2}
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="cursor-pointer bg-teal-600 hover:bg-teal-700"
          >
            {loading ? "上传中…" : "确认上传"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
