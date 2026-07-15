export function toNumber(value: number | string | { toString(): string } | null | undefined) {
  if (value == null) return 0;
  return typeof value === "number" ? value : Number(value);
}

export function getProcurementCommittedAmount(
  quantity: number | string | { toString(): string },
  unitPrice: number | string | { toString(): string },
  isPaid: boolean,
) {
  if (isPaid) return 0;
  return toNumber(quantity) * toNumber(unitPrice);
}
