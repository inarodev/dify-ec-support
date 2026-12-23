import holidays from "@/data/holidays.json";
import { createCalendar } from "@/lib/business-days";

export const shopCalendar = createCalendar(
  holidays.closedDays.map((day) => day.date),
);
