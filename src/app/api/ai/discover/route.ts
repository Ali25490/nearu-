import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractFilters, type Filters } from "@/lib/discover";

// Server side only extracts structured filters from the request text. The listings themselves live in
// the browser's local database, so the client ranks results (see src/lib/discover.ts).
const schema = z.object({ query: z.string().min(3).max(1000) });

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    let filters: Filters = extractFilters(body.query);
    let aiUsed = false;

    // Optional AI refinement. Leave AI_API_KEY blank to use the built-in extraction only.
    if (process.env.AI_API_KEY) {
      try {
        const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
        const ai = await fetch(`${base}/chat/completions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.AI_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: process.env.AI_MODEL || "gpt-4o-mini", temperature: 0.1, response_format: { type: "json_object" },
            messages: [
              { role: "system", content: 'Extract local discovery filters as JSON only: {"categories":string[],"area":string|null,"budget_krw":number|null,"duration_hours":number|null,"amenities":string[],"late_night":boolean,"purpose":string|null}. Categories must come from: Cafe, Restaurant, Study space, Shopping, Sports, Culture, Entertainment, Beauty, Workshop. Do not invent facts.' },
              { role: "user", content: body.query },
            ],
          }),
        });
        if (ai.ok) {
          const a = await ai.json();
          const parsed = JSON.parse(a.choices?.[0]?.message?.content || "{}");
          const clean = Object.fromEntries(Object.entries(parsed).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)));
          filters = { ...filters, ...clean };
          aiUsed = true;
        }
      } catch { /* built-in extraction remains available */ }
    }
    return NextResponse.json({ filters, aiUsed });
  } catch (e: any) {
    return NextResponse.json({ error: e?.issues ? "Please enter a few more words about what you're looking for." : e.message || "Unable to process discovery request." }, { status: 400 });
  }
}
