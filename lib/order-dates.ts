const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Yerevan" });

export function orderDate(days = 0, now = Date.now()) {
  return calendar.format(now + days * 86400000);
}

export function allowsSameDay(items: {ingredient?: string | null; options?: {holidayBox?: boolean; productKind?: string} | null}[], today = orderDate()) {
  return items.some(item => !!item.ingredient || item.options?.holidayBox === true ||
    (today === "2026-12-30" && item.options?.productKind === "DONUT_BOX"));
}
