import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { auth } from "@/lib/auth";
import { requireProjectAccess, applyProcurementTemplate } from "@/lib/project-access";
import { prisma } from "@/lib/db";
import { PROCUREMENT_TEMPLATE } from "@/lib/templates/procurement-template";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();

  if (body.action === "apply_template") {
    await applyProcurementTemplate(membership.projectId);
    const items = await prisma.procurementItem.findMany({
      where: { projectId: membership.projectId },
    });
    return NextResponse.json({ imported: items.length });
  }

  if (body.action === "confirm_import" && Array.isArray(body.items)) {
    const categories = await prisma.budgetCategory.findMany({
      where: { projectId: membership.projectId },
    });
    const categoryByName = new Map(categories.map((c) => [c.name, c.id]));
    const defaultCategoryId = categories[0]?.id;

    let imported = 0;
    for (const row of body.items as Array<Record<string, string | number>>) {
      if (row.action === "skip") continue;

      const name = String(row.name ?? "").trim();
      if (!name) continue;

      const budgetCategoryId =
        categoryByName.get(String(row.budgetCategory ?? "")) ??
        defaultCategoryId;
      if (!budgetCategoryId) continue;

      const data = {
        name,
        spec: row.spec ? String(row.spec) : undefined,
        quantity: Number(row.quantity ?? 1),
        unit: String(row.unit ?? "个"),
        estimatedUnitPrice: Number(row.estimatedUnitPrice ?? 0),
        phase: row.phase ? String(row.phase) : undefined,
        budgetCategoryId,
      };

      if (row.action === "update" && row.existingId) {
        await prisma.procurementItem.update({
          where: { id: String(row.existingId) },
          data,
        });
      } else {
        await prisma.procurementItem.create({
          data: { projectId: membership.projectId, ...data },
        });
      }
      imported += 1;
    }

    return NextResponse.json({ imported });
  }

  return NextResponse.json({ error: "未知操作" }, { status: 400 });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const membership = await requireProjectAccess(session.user.id, "write");
  if (!membership) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "请上传文件" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  const existingItems = await prisma.procurementItem.findMany({
    where: { projectId: membership.projectId },
  });
  const existingByName = new Map(
    existingItems.map((item) => [item.name.toLowerCase(), item]),
  );

  const preview = rows.map((row) => {
    const name = String(row["名称"] ?? row["name"] ?? row["Name"] ?? "").trim();
    const match = existingByName.get(name.toLowerCase());
    return {
      name,
      spec: String(row["规格"] ?? row["spec"] ?? ""),
      quantity: Number(row["数量"] ?? row["quantity"] ?? 1),
      unit: String(row["单位"] ?? row["unit"] ?? "个"),
      estimatedUnitPrice: Number(
        row["单价"] ?? row["estimatedUnitPrice"] ?? row["price"] ?? 0,
      ),
      phase: String(row["工序"] ?? row["phase"] ?? ""),
      budgetCategory: String(row["分类"] ?? row["budgetCategory"] ?? ""),
      action: match ? "update" : "add",
      existingId: match?.id,
    };
  });

  return NextResponse.json({ preview });
}

export async function GET() {
  const headers = ["名称", "规格", "数量", "单位", "单价", "工序", "分类"];
  const sampleRows = PROCUREMENT_TEMPLATE.slice(0, 3).map((item) => [
    item.name,
    "",
    item.quantity,
    item.unit,
    item.estimatedUnitPrice,
    item.phase,
    item.budgetCategoryName,
  ]);

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "采购清单");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="procurement-template.xlsx"',
    },
  });
}
