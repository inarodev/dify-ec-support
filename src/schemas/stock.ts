import { z } from "zod";
import { optionalText } from "@/schemas/fields";

export const stockQuerySchema = z.object({
  product: z.string().trim().min(1).max(100),
  color: optionalText(30),
  size: optionalText(10),
});

export type StockQuery = z.infer<typeof stockQuerySchema>;
