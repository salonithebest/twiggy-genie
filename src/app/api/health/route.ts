import { NextResponse } from "next/server";
import { resolveLLM } from "@/lib/agent";
import { ensureInitialized, getDataModeInfo } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureInitialized();
  const data = getDataModeInfo();
  const llm = resolveLLM();
  return NextResponse.json({
    ok: true,
    service: "twiggy-genie",
    storage: data.mode,
    restaurants: data.restaurants,
    dishes: data.dishes,
    llm_configured: Boolean(llm),
    llm_provider: llm?.provider ?? null,
    llm_model: llm?.modelId ?? null,
    timestamp: new Date().toISOString(),
  });
}
