"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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

type Phase = { id: string; name: string };

function toDateInput(value?: string | null) {
  if (!value) return new Date().toISOString().slice(0, 10);
  return value.slice(0, 10);
}

function dateToIso(date: string) {
  return new Date(`${date}T12:00:00`).toISOString();
}

export function ConstructionLogForm({
  phases,
  initial,
}: {
  phases: Phase[];
  initial?: {
    id: string;
    phaseId: string | null;
    logDate: string;
    title: string | null;
    content: string;
    workers: string | null;
    weather: string | null;
    photoUrls: string[];
  };
}) {
  const router = useRouter();
  const [phaseId, setPhaseId] = useState(initial?.phaseId ?? "none");
  const [logDate, setLogDate] = useState(toDateInput(initial?.logDate));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [workers, setWorkers] = useState(initial?.workers ?? "");
  const [weather, setWeather] = useState(initial?.weather ?? "");
  const [photos, setPhotos] = useState<File[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<string[]>(
    initial?.photoUrls ?? [],
  );
  const [loading, setLoading] = useState(false);

  async function uploadPhotos(files: File[]) {
    const urls: string[] = [];
    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "logs");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) throw new Error("上传失败");
      const data = await res.json();
      urls.push(data.url);
    }
    return urls;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!content.trim()) {
      toast.error("请填写施工内容");
      return;
    }

    setLoading(true);
    try {
      const uploaded = photos.length > 0 ? await uploadPhotos(photos) : [];
      const photoUrls = [...existingPhotos, ...uploaded];
      const payload = {
        phaseId: phaseId === "none" ? null : phaseId,
        logDate: dateToIso(logDate),
        title: title || undefined,
        content: content.trim(),
        workers: workers || undefined,
        weather: weather || undefined,
        photoUrls,
      };

      const url = initial
        ? `/api/construction-logs/${initial.id}`
        : "/api/construction-logs";
      const res = await fetch(url, {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "保存失败");
      }

      toast.success(initial ? "日志已更新" : "日志已记录");
      router.push("/app/logs");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "保存失败");
    } finally {
      setLoading(false);
    }
  }

  function removeExistingPhoto(url: string) {
    setExistingPhotos((prev) => prev.filter((item) => item !== url));
  }

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-slate-900">
          {initial ? "编辑施工日志" : "新建施工日志"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="logDate">日期</Label>
              <Input
                id="logDate"
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>关联工序</Label>
              <Select value={phaseId} onValueChange={(v) => v && setPhaseId(v)}>
                <SelectTrigger className="cursor-pointer">
                  <SelectValue
                    placeholder="选择工序"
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">标题（可选）</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="如：水电开槽完成"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="content">施工内容</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="今日施工进展、材料到场、注意事项…"
              rows={5}
              required
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="workers">施工人员（可选）</Label>
              <Input
                id="workers"
                value={workers}
                onChange={(e) => setWorkers(e.target.value)}
                placeholder="如：张师傅、李师傅"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weather">天气（可选）</Label>
              <Input
                id="weather"
                value={weather}
                onChange={(e) => setWeather(e.target.value)}
                placeholder="如：晴，25°C"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="photos">现场照片</Label>
            <Input
              id="photos"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
            />
            {existingPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {existingPhotos.map((url) => (
                  <div key={url} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt="现场照片"
                      className="h-20 w-20 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingPhoto(url)}
                      className="absolute -right-1 -top-1 cursor-pointer rounded-full bg-red-500 px-1.5 text-xs text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={loading}
              className="cursor-pointer bg-teal-600 hover:bg-teal-700"
            >
              {loading ? "保存中…" : "保存"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="cursor-pointer"
            >
              取消
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
