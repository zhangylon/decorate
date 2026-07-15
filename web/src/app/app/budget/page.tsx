import { getSession } from "@/lib/cached-auth";
import { formatCurrency } from "@/lib/format";
import { BudgetEditor } from "@/components/budget-editor";
import { getBudgetSummary } from "@/lib/budget-service";
import { requireProjectAccess, canWrite } from "@/lib/project-access";

export default async function BudgetPage() {
  const session = await getSession();
  const membership = await requireProjectAccess(session!.user!.id, "read");
  if (!membership) return null;

  const summary = await getBudgetSummary(membership.projectId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">预算管理</h2>
        <p className="text-slate-600">
          总预算 {formatCurrency(summary.totalEstimated)}，剩余{" "}
          {formatCurrency(summary.totalRemaining)}
        </p>
      </div>
      <BudgetEditor
        categories={summary.categories}
        canEdit={canWrite(membership.role)}
      />
    </div>
  );
}
