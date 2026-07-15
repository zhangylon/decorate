export function getNotificationHref(
  type: string,
  relatedEntityType?: string | null,
  relatedEntityId?: string | null,
): string | null {
  if (relatedEntityType && relatedEntityId) {
    switch (relatedEntityType) {
      case "ProcurementItem":
        return "/app/procurement";
      case "ProjectPhase":
        return "/app/phases";
      case "Inspection":
        return `/app/inspections/${relatedEntityId}`;
      case "BudgetCategory":
        return "/app/budget";
      default:
        break;
    }
  }

  switch (type) {
    case "budget_overrun":
      return "/app/budget";
    case "procurement_reminder":
      return "/app/procurement";
    case "phase_reminder":
      return "/app/phases";
    case "inspection_reminder":
      return "/app/inspections";
    default:
      return null;
  }
}
