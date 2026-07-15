import { getSession } from "@/lib/cached-auth";
import { RoomEditor } from "@/components/room-editor";
import { canWrite, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";

export default async function RoomsPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const rooms = await prisma.room.findMany({
    where: { projectId: membership.projectId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, sortOrder: true, notes: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">房间管理</h2>
        <p className="text-slate-600">
          自定义项目房间，填写预算与支出时可关联到具体房间
        </p>
      </div>
      <RoomEditor rooms={rooms} canEdit={canWrite(membership.role)} />
    </div>
  );
}
