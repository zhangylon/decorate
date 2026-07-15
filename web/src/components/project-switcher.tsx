"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ProjectOption = {
  id: string;
  name: string;
  role: string;
};

export function ProjectSwitcher({
  projects,
  activeProjectId,
}: {
  projects: ProjectOption[];
  activeProjectId: string;
}) {
  const router = useRouter();

  if (projects.length <= 1) {
    const current = projects[0];
    if (!current) return null;
    return (
      <p className="truncate text-sm font-medium text-slate-700">
        {current.name}
      </p>
    );
  }

  async function handleSwitch(projectId: string | null) {
    if (!projectId || projectId === activeProjectId) return;

    const res = await fetch("/api/projects/active", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    });

    if (!res.ok) {
      toast.error("切换项目失败");
      return;
    }

    toast.success("已切换项目");
    router.refresh();
  }

  return (
    <Select
      value={activeProjectId}
      onValueChange={(value) => handleSwitch(value)}
    >
      <SelectTrigger className="h-9 w-full max-w-[220px] cursor-pointer border-slate-200 bg-slate-50">
        <SelectValue
          placeholder="选择项目"
          getLabel={(id) => projects.find((p) => p.id === id)?.name}
        />
      </SelectTrigger>
      <SelectContent>
        {projects.map((project) => (
          <SelectItem key={project.id} value={project.id}>
            {project.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
