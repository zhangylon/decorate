import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatCurrency } from "@/lib/format";

type CategorySummary = {
  id: string;
  name: string;
  roomName?: string | null;
  estimated: number;
  spent: number;
  committed: number;
  remaining: number;
  usagePercent: number;
};

export function KpiCards({
  totalEstimated,
  totalSpent,
  totalCommitted,
  totalRemaining,
}: {
  totalEstimated: number;
  totalSpent: number;
  totalCommitted: number;
  totalRemaining: number;
}) {
  const cards = [
    { label: "总预算", value: totalEstimated, tone: "text-slate-900" },
    { label: "已支出", value: totalSpent, tone: "text-teal-700" },
    { label: "已承诺", value: totalCommitted, tone: "text-amber-600" },
    { label: "剩余可用", value: totalRemaining, tone: "text-slate-900" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              {card.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold ${card.tone}`}>
              {formatCurrency(card.value)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function CategoryProgressList({
  categories,
}: {
  categories: CategorySummary[];
}) {
  if (categories.length === 0) {
    return (
      <Card className="border-slate-200 bg-white">
        <CardContent className="py-10 text-center text-slate-500">
          暂无预算分项，请先在预算页添加。
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-slate-900">分项进度</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {categories.map((category) => {
          const tone =
            category.usagePercent >= 100
              ? "text-red-600"
              : category.usagePercent >= 90
                ? "text-amber-600"
                : "text-teal-700";

          return (
            <div key={category.id} className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900">{category.name}</p>
                  <p className="text-sm text-slate-500">
                    {category.roomName ? (
                      <span className="mr-2 text-teal-700">{category.roomName}</span>
                    ) : null}
                    已花 {formatCurrency(category.spent)} · 已承诺{" "}
                    {formatCurrency(category.committed)}
                  </p>
                </div>
                <p className={`text-sm font-semibold ${tone}`}>
                  {category.usagePercent.toFixed(0)}%
                </p>
              </div>
              <Progress value={Math.min(category.usagePercent, 100)} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
