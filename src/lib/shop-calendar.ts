import holidays from "@/data/holidays.json";
import { createCalendar } from "@/lib/business-days";

// data/holidays.jsonの休業日（祝日・年末年始）を使う、ショップのカレンダー
export const shopCalendar = createCalendar(
  holidays.closedDays.map((day) => day.date),
);
