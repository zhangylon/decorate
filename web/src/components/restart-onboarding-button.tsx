"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function RestartOnboardingButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRestart() {
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding", { method: "DELETE" });
      if (!res.ok) throw new Error("操作失败");
      toast.success("即将重新开始引导");
      router.push("/app");
      router.refresh();
    } catch {
      toast.error("无法重新开始引导");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={loading}
      onClick={handleRestart}
      className="cursor-pointer"
    >
      {loading ? "准备中..." : "重新观看引导"}
    </Button>
  );
}
