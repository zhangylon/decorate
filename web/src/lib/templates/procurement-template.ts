export type ProcurementTemplateItem = {
  name: string;
  phase: string;
  budgetCategoryName: string;
  unit: string;
  quantity: number;
  estimatedUnitPrice: number;
};

export const PROCUREMENT_TEMPLATE: ProcurementTemplateItem[] = [
  { name: "拆除工具租赁", phase: "拆除", budgetCategoryName: "拆除清运", unit: "项", quantity: 1, estimatedUnitPrice: 500 },
  { name: "垃圾清运", phase: "拆除", budgetCategoryName: "拆除清运", unit: "车", quantity: 2, estimatedUnitPrice: 800 },
  { name: "电线管", phase: "水电", budgetCategoryName: "辅材", unit: "卷", quantity: 10, estimatedUnitPrice: 35 },
  { name: "网线", phase: "水电", budgetCategoryName: "辅材", unit: "米", quantity: 100, estimatedUnitPrice: 3 },
  { name: "开关插座", phase: "水电", budgetCategoryName: "主材", unit: "个", quantity: 40, estimatedUnitPrice: 15 },
  { name: "防水涂料", phase: "防水", budgetCategoryName: "辅材", unit: "桶", quantity: 3, estimatedUnitPrice: 280 },
  { name: "瓷砖", phase: "泥瓦", budgetCategoryName: "主材", unit: "片", quantity: 200, estimatedUnitPrice: 45 },
  { name: "水泥", phase: "泥瓦", budgetCategoryName: "辅材", unit: "袋", quantity: 30, estimatedUnitPrice: 25 },
  { name: "橱柜", phase: "木工", budgetCategoryName: "主材", unit: "延米", quantity: 5, estimatedUnitPrice: 1200 },
  { name: "乳胶漆", phase: "油漆", budgetCategoryName: "辅材", unit: "桶", quantity: 4, estimatedUnitPrice: 380 },
  { name: "室内门", phase: "安装", budgetCategoryName: "主材", unit: "樘", quantity: 4, estimatedUnitPrice: 1200 },
  { name: "洁具套装", phase: "安装", budgetCategoryName: "主材", unit: "套", quantity: 2, estimatedUnitPrice: 2500 },
];

export const PROCUREMENT_PHASES = [
  "拆除",
  "水电",
  "防水",
  "泥瓦",
  "木工",
  "油漆",
  "安装",
] as const;

export const PROCUREMENT_STATUS_LABELS: Record<string, string> = {
  pending: "待选购",
  ordered: "已下单",
  in_transit: "运输中",
  received: "已到货",
  accepted: "已验收",
};
