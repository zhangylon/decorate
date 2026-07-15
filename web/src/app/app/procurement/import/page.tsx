"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type PreviewRow = {
  name: string;
  spec: string;
  quantity: number;
  unit: string;
  estimatedUnitPrice: number;
  phase: string;
  budgetCategory: string;
  action: string;
  existingId?: string;
};

export default function ProcurementImportPage() {
  const router = useRouter();
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    setLoading(true);
    try {
      const res = await fetch("/api/procurement/import", {
        method: "PUT",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "解析失败");
      setPreview(data.preview ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "解析失败");
    } finally {
      setLoading(false);
    }
  }

  async function confirmImport() {
    setLoading(true);
    try {
      const res = await fetch("/api/procurement/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_import", items: preview }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "导入失败");
      toast.success(`已导入 ${data.imported} 项`);
      router.push("/app/procurement");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "导入失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">导入采购清单</h2>
        <p className="text-slate-600">支持 Excel (.xlsx) 文件</p>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">上传文件</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleUpload}
            disabled={loading}
          />
        </CardContent>
      </Card>

      {preview.length > 0 && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">导入预览</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="px-2 py-2">名称</th>
                    <th className="px-2 py-2">数量</th>
                    <th className="px-2 py-2">单价</th>
                    <th className="px-2 py-2">工序</th>
                    <th className="px-2 py-2">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, index) => (
                    <tr key={`${row.name}-${index}`} className="border-b border-slate-100">
                      <td className="px-2 py-2">{row.name}</td>
                      <td className="px-2 py-2">
                        {row.quantity}
                        {row.unit}
                      </td>
                      <td className="px-2 py-2">¥{row.estimatedUnitPrice}</td>
                      <td className="px-2 py-2">{row.phase || "-"}</td>
                      <td className="px-2 py-2">{row.action === "update" ? "更新" : "新增"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button
              onClick={confirmImport}
              disabled={loading}
              className="cursor-pointer bg-teal-600 hover:bg-teal-700"
            >
              确认导入
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
