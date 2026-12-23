import { authorize, errorResponse } from "@/lib/api";
import { findProducts } from "@/lib/product-match";
import { describeCandidates, describeStock } from "@/lib/stock";
import { issuesOf } from "@/lib/zod-errors";
import { listProducts, listStocks } from "@/queries/stock";
import { stockQuerySchema } from "@/schemas/stock";

export async function GET(request: Request) {
  const unauthorized = await authorize(request);
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  const parsed = stockQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    return errorResponse(400, "invalid_query", issuesOf(parsed.error));
  }
  const query = parsed.data;

  const matches = findProducts(await listProducts(), query.product);
  if (matches.length !== 1) {
    return Response.json(describeCandidates(query, matches));
  }
  const [product] = matches;
  return Response.json(
    describeStock(product, await listStocks(product.id), query),
  );
}
