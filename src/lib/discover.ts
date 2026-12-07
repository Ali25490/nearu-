// NearU discovery: turns a natural-language request into structured filters (extractFilters),
// then ranks the published listings in the local database (rankBusinesses).
// Works with no AI key. If AI_API_KEY is set, /api/ai/discover can refine the filters.

export type Filters = {
  categories?: string[];
  area?: string | null;
  budget_krw?: number | null;
  max_price_level?: number | null;
  duration_hours?: number | null;
  amenities?: string[];
  late_night?: boolean;
  purpose?: string | null;
};

const CATEGORY_RULES: [RegExp, string][] = [
  [/caf[eé]|coffee|latte|espresso|dessert|bakery/, "Cafe"],
  [/restaurant|lunch|dinner|food|eat|meal|ramen|dumpling|noodle|grill|seafood|gimbap|tofu|hungry/, "Restaurant"],
  [/study|quiet|\bwork\b|desk|library|focus|exam|cowork|co-work/, "Study space"],
  [/shop|buy|vintage|book|stationery|gift|clothes/, "Shopping"],
  [/gym|climb|boulder|workout|fitness|sport|bike|run|exercise/, "Sports"],
  [/museum|gallery|culture|tea|exhibit|theatre|theater|concert|hall/, "Culture"],
  [/arcade|escape|game|karaoke|fun|entertain/, "Entertainment"],
  [/hair|nail|salon|beauty|haircut/, "Beauty"],
  [/workshop|pottery|ceramic|class|makers/, "Workshop"],
];
const AREA_RULES: [RegExp, string][] = [
  [/inha|michuhol/, "inha"], [/songdo|yeonsu/, "songdo"], [/bupyeong/, "bupyeong"],
  [/chinatown|jung-gu|jemulpo/, "chinatown"], [/sinpo/, "sinpo"], [/juan/, "juan"], [/yonghyeon/, "yonghyeon"], [/guwol|namdong/, "guwol"],
];
const AMENITY_RULES: [RegExp, string][] = [
  [/wi-?fi|internet/, "Wi-Fi"], [/outlet|plug|charge|power/, "Power outlets"], [/quiet|silent|silence/, "Quiet zone"],
  [/24\s*(hour|hr|h)|all night|overnight/, "24 hours"], [/takeaway|take-away|to go|grab/, "Takeaway"],
  [/vegetarian|vegan|veggie/, "Vegetarian option"], [/pet|dog|cat/, "Pet friendly"], [/group|friends|team/, "Group tables"],
  [/student (menu|discount)|cheap|affordable|budget/, "Student menu"], [/view|sea|harbor|harbour/, "Sea view"],
];

export function extractFilters(query: string): Filters {
  const q = query.toLowerCase().replace(/work\s*-?\s*out/g, "workout");
  const f: Filters = {};
  const cats = CATEGORY_RULES.filter(([re]) => re.test(q)).map(([, c]) => c);
  if (cats.length) f.categories = Array.from(new Set(cats));
  const area = AREA_RULES.find(([re]) => re.test(q));
  if (area) f.area = area[1];
  const budget = q.match(/(?:₩|krw|won)\s?([\d,]+)|([\d,]+)\s?(?:won|원|krw)/) || q.match(/under\s+([\d,]{4,})/);
  const raw = budget && (budget[1] || budget[2]);
  if (raw) {
    const n = Number(raw.replace(/,/g, ""));
    if (n > 0) { f.budget_krw = n; f.max_price_level = n <= 8000 ? 1 : n <= 18000 ? 2 : n <= 40000 ? 3 : 4; }
  }
  if (/cheap|affordable|budget|student/.test(q) && !f.max_price_level) f.max_price_level = 1;
  const dur = q.match(/(\d+)\s*(?:hour|hr|h)\b/);
  if (dur) f.duration_hours = Number(dur[1]);
  const am = AMENITY_RULES.filter(([re]) => re.test(q)).map(([, a]) => a);
  if (am.length) f.amenities = Array.from(new Set(am));
  if (/late|night|midnight|after (9|10|11)/.test(q)) f.late_night = true;
  if (/study|exam|homework|assignment|\bwork\b/.test(q)) f.purpose = "study";
  else if (/date|friends|group|party/.test(q)) f.purpose = "social";
  else if (/eat|lunch|dinner|hungry/.test(q)) f.purpose = "meal";
  return f;
}

type Biz = { id: string; name: string; category: string; address: string; description?: string | null; price_level?: number | null; amenities?: string[]; area?: string; business_hours?: any[] };

export function rankBusinesses(filters: Filters, businesses: Biz[], ratings: Record<string, { avg: number; count: number }> = {}) {
  const wantCats = (filters.categories || []).map((c) => c.toLowerCase());
  const scored = businesses.map((b) => {
    let score = 0.35; const why: string[] = [];
    if (wantCats.length) {
      if (wantCats.includes(b.category.toLowerCase())) { score += 0.28; why.push(`it's a ${b.category.toLowerCase()}`); }
      else score -= 0.2;
    }
    if (filters.area) {
      const hay = `${b.address} ${b.area || ""}`.toLowerCase();
      const needle = { inha: "inha", songdo: "songdo", bupyeong: "bupyeong", chinatown: "chinatown", sinpo: "sinpo", juan: "juan", yonghyeon: "yonghyeon", guwol: "guwol" }[filters.area as string] || filters.area;
      if (hay.includes(needle)) { score += 0.17; why.push(`it's in the ${b.area || filters.area} area`); }
      else if (filters.area === "inha" && /michuhol/.test(hay)) { score += 0.06; why.push("it's in the same district"); }
      else score -= 0.1;
    }
    if (filters.max_price_level && b.price_level) {
      if (b.price_level <= filters.max_price_level) { score += 0.08; if (b.price_level === 1) why.push("it's budget-friendly"); else why.push("it fits your budget"); }
      else score -= 0.12;
    }
    const have = (b.amenities || []).map((a) => a.toLowerCase());
    let hits = 0;
    for (const a of filters.amenities || []) if (have.includes(a.toLowerCase())) { hits++; why.push(`has ${a.toLowerCase()}`); }
    score += Math.min(hits, 3) * 0.06;
    if (filters.purpose === "study" && (b.category === "Study space" || have.includes("study seating") || have.includes("quiet zone"))) { score += 0.08; }
    if (filters.late_night) {
      const late = have.includes("late hours") || have.includes("24 hours") || (b.business_hours || []).some((h: any) => h.close_time && (h.close_time < "05:00" || h.close_time >= "23:00"));
      if (late) { score += 0.08; why.push("stays open late"); } else score -= 0.05;
    }
    const r = ratings[b.id];
    if (r && r.count) { score += (r.avg - 3.5) * 0.04; if (r.avg >= 4.5) why.push(`is rated ${r.avg.toFixed(1)}★`); }
    const reason = why.length ? `Matches because ${why.slice(0, 4).join(", ")}.` : "A published NearU listing in your discovery area.";
    return { ...b, score: Math.max(0.05, Math.min(score, 0.99)), reason, rating: r?.avg ?? null };
  });
  scored.sort((a, b) => b.score - a.score);
  const strong = scored.filter((s) => s.score >= 0.5);
  return (strong.length ? strong : scored.filter((s) => s.score >= 0.35)).slice(0, 12);
}
