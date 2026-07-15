export const BUDGET_TEMPLATE = [
  {
    name: "拆除清运",
    estimatedAmount: 5000,
    minPrice: 3000,
    maxPrice: 8000,
    sortOrder: 1,
  },
  {
    name: "硬装人工-水电",
    estimatedAmount: 8000,
    minPrice: 6000,
    maxPrice: 12000,
    sortOrder: 2,
  },
  {
    name: "硬装人工-泥瓦",
    estimatedAmount: 12000,
    minPrice: 8000,
    maxPrice: 18000,
    sortOrder: 3,
  },
  {
    name: "硬装人工-木工",
    estimatedAmount: 8000,
    minPrice: 5000,
    maxPrice: 15000,
    sortOrder: 4,
  },
  {
    name: "硬装人工-油漆",
    estimatedAmount: 6000,
    minPrice: 4000,
    maxPrice: 10000,
    sortOrder: 5,
  },
  {
    name: "主材",
    estimatedAmount: 50000,
    minPrice: 30000,
    maxPrice: 80000,
    sortOrder: 6,
  },
  {
    name: "辅材",
    estimatedAmount: 8000,
    minPrice: 5000,
    maxPrice: 15000,
    sortOrder: 7,
  },
  {
    name: "软装家电",
    estimatedAmount: 30000,
    minPrice: 15000,
    maxPrice: 60000,
    sortOrder: 8,
  },
  {
    name: "不可预见费",
    estimatedAmount: 15000,
    minPrice: 10000,
    maxPrice: 25000,
    sortOrder: 9,
  },
] as const;

export type BudgetTemplateItem = (typeof BUDGET_TEMPLATE)[number];
