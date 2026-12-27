import type { ReactNode } from "react";
import { notFound } from "next/navigation";

// Keep the implementation while the holiday box is being prepared.
const HOLIDAY_BOX_ENABLED = false;

export default function HolidayBoxLayout({ children }: { children: ReactNode }) {
  if (!HOLIDAY_BOX_ENABLED) notFound();
  return children;
}
