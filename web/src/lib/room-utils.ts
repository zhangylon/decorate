import { prisma } from "@/lib/db";

/** Returns true if roomId is null/undefined, or a room in the given project. */
export async function assertRoomInProject(
  projectId: string,
  roomId: string | null | undefined,
): Promise<boolean> {
  if (roomId == null) return true;
  const room = await prisma.room.findFirst({
    where: { id: roomId, projectId },
    select: { id: true },
  });
  return Boolean(room);
}
