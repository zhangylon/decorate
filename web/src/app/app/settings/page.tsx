import { getSession } from "@/lib/cached-auth";
import { CreateProjectForm } from "@/components/create-project-form";
import { InviteMemberForm } from "@/components/invite-member-form";
import { InvitationList } from "@/components/invitation-list";
import { ProjectNameForm } from "@/components/project-name-form";
import { RestartOnboardingButton } from "@/components/restart-onboarding-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { canAdmin, requireProjectAccess } from "@/lib/project-access";
import { prisma } from "@/lib/db";
import { signOut } from "@/lib/auth";

export default async function SettingsPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const members = await prisma.projectMember.findMany({
    where: { projectId: membership.projectId },
    include: { user: { select: { email: true, name: true } } },
  });

  const invitations = await prisma.invitation.findMany({
    where: { projectId: membership.projectId, status: "pending" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">项目设置</h2>
        <p className="text-slate-600">管理项目信息与协作成员</p>
      </div>

      <ProjectNameForm
        initialName={membership.project.name}
        initialDescription={membership.project.description}
        canEdit={canAdmin(membership.role)}
      />

      {canAdmin(membership.role) && <CreateProjectForm />}

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">账号</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-medium text-slate-900">{session?.user?.name}</p>
            <p className="text-sm text-slate-600">{session?.user?.email}</p>
            <p className="text-sm text-slate-500">角色：{membership.role}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <RestartOnboardingButton />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button type="submit" variant="outline" className="cursor-pointer">
                退出登录
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">项目成员</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3"
            >
              <div>
                <p className="font-medium text-slate-900">
                  {member.user.name ?? member.user.email}
                </p>
                <p className="text-sm text-slate-500">{member.user.email}</p>
              </div>
              <span className="text-sm font-medium text-teal-700">
                {member.role}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {canAdmin(membership.role) && (
        <>
          <InviteMemberForm />
          <InvitationList invitations={invitations} />
        </>
      )}
    </div>
  );
}
