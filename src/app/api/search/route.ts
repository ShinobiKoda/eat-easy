import { NextResponse, type NextRequest } from "next/server";
import { getCatalogIndex } from "@/features/catalog/data";
import { searchCatalog, type SearchKind } from "@/features/search/search-catalog";
import { parsePage } from "@/lib/pagination";
import { byIp, rateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const limit = await rateLimit("api.search", [byIp()], { limit: 60, windowSeconds: 60 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: limit.message },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const sp = request.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim().slice(0, 80);
  const rawType = sp.get("type");
  const type: SearchKind = rawType === "dishes" || rawType === "restaurants" ? rawType : "all";
  const page = parsePage(sp.get("page") ?? undefined);
  const rawSize = Number.parseInt(sp.get("pageSize") ?? "10", 10);
  const pageSize = Number.isFinite(rawSize) ? Math.min(Math.max(1, rawSize), 24) : 10;

  try {
    const index = await getCatalogIndex();
    const results = searchCatalog(index, { query, type, page, pageSize });
    return NextResponse.json(results, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    console.error("[api/search] failed", err);
    return NextResponse.json(
      { error: "Search is temporarily unavailable. Please try again." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

