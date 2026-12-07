"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, SlidersHorizontal, Map, Star } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { localDb } from "@/lib/localdb";

const cats = ["All", "Cafe", "Restaurant", "Study space", "Shopping", "Sports", "Culture", "Entertainment", "Beauty", "Workshop"];
const PIN: Record<string, string> = { Cafe: "#b4783a", Restaurant: "#d1553d", "Study space": "#2f6fb5", Shopping: "#8a55b8", Sports: "#2e9a5b", Culture: "#c0964a", Entertainment: "#d6459a", Beauty: "#d97a9a", Workshop: "#5f7b86" };

export default function Explore() {
  const router = useRouter();
  const [q, setQ] = useState(""), [cat, setCat] = useState("All"), [sort, setSort] = useState("name");
  const [items, setItems] = useState<any[]>([]), [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"list" | "map">("list");
  const [ratings, setRatings] = useState<Record<string, { avg: number; count: number }>>({});

  useEffect(() => {
    (async () => {
      const { data } = await localDb().from("reviews").select("business_id,rating").eq("status", "published");
      const acc: Record<string, { sum: number; count: number }> = {};
      (data || []).forEach((r: any) => { const a = (acc[r.business_id] ||= { sum: 0, count: 0 }); a.sum += r.rating; a.count++; });
      setRatings(Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, { avg: v.sum / v.count, count: v.count }])));
    })();
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        let req = localDb().from("businesses").select("*").eq("status", "published").order("name").limit(200);
        if (q.trim()) req = req.or(`name.ilike.%${q.trim().replace(/,/g, " ")}%,description.ilike.%${q.trim().replace(/,/g, " ")}%,address.ilike.%${q.trim().replace(/,/g, " ")}%,category.ilike.%${q.trim().replace(/,/g, " ")}%,area.ilike.%${q.trim().replace(/,/g, " ")}%`);
        if (cat !== "All") req = req.ilike("category", cat);
        const { data } = await req;
        setItems(data || []);
      } catch { setItems([]); } finally { setLoading(false); }
    }, 200);
    return () => clearTimeout(t);
  }, [q, cat]);

  const sorted = useMemo(() => {
    const a = [...items];
    if (sort === "rating") a.sort((x, y) => (ratings[y.id]?.avg || 0) - (ratings[x.id]?.avg || 0));
    else if (sort === "price") a.sort((x, y) => (x.price_level || 9) - (y.price_level || 9));
    return a;
  }, [items, sort, ratings]);

  const bounds = useMemo(() => {
    const pts = sorted.filter((b) => b.latitude != null && b.longitude != null);
    if (!pts.length) return null;
    const lats = pts.map((p) => p.latitude), lngs = pts.map((p) => p.longitude);
    const pad = 0.004;
    return { minLat: Math.min(...lats) - pad, maxLat: Math.max(...lats) + pad, minLng: Math.min(...lngs) - pad, maxLng: Math.max(...lngs) + pad, pts };
  }, [sorted]);

  return (
    <>
      <PageHeading eyebrow="LOCAL DISCOVERY" title="Explore your neighborhood" description="Find cafés, places to study, food, activities and local services." />
      <div className="card p-3 mb-5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input style={{ paddingLeft: 40 }} className="field border-0 bg-sand" placeholder="Search places, categories or neighborhoods…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="field md:w-44" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="name">Sort: name</option><option value="rating">Sort: top rated</option><option value="price">Sort: lowest price</option>
          </select>
          <div className="flex gap-2">
            <button onClick={() => setMode("list")} className={`btn ${mode === "list" ? "btn-primary" : "btn-secondary"}`}><SlidersHorizontal size={16} /> List</button>
            <button onClick={() => setMode("map")} className={`btn ${mode === "map" ? "btn-primary" : "btn-secondary"}`}><Map size={16} /> Map</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`pill ${cat === c ? "bg-teal text-white" : "bg-sand text-slate-600"}`}>{c}</button>)}
        </div>
      </div>

      {mode === "map" && (
        <div className="card p-3 mb-5">
          {bounds ? (
            <>
              <svg viewBox="0 0 800 420" className="w-full rounded-xl map-grid" role="img" aria-label="Map of listings">
                {bounds.pts.map((b: any) => {
                  const x = 30 + ((b.longitude - bounds.minLng) / (bounds.maxLng - bounds.minLng || 1)) * 740;
                  const y = 390 - ((b.latitude - bounds.minLat) / (bounds.maxLat - bounds.minLat || 1)) * 360;
                  return (
                    <g key={b.id} className="cursor-pointer" onClick={() => router.push(`/business/${b.id}`)}>
                      <title>{b.name} — {b.category}</title>
                      <circle cx={x} cy={y} r="9" fill={PIN[b.category] || "#087f70"} stroke="white" strokeWidth="2.5" />
                    </g>
                  );
                })}
              </svg>
              <div className="flex flex-wrap gap-3 mt-3 text-xs muted">
                {Object.entries(PIN).map(([k, c]) => <span key={k} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: c }} />{k}</span>)}
              </div>
              <p className="text-xs muted mt-2">Pins are positioned from each listing&apos;s coordinates. Click a pin to open the place. Works fully offline.</p>
            </>
          ) : <div className="p-6 text-sm muted text-center">No places with coordinates match your filters.</div>}
        </div>
      )}

      <div className="flex justify-between items-center mb-3">
        <div className="font-bold">{sorted.length} places</div>
        <div className="text-xs muted">Only published business listings</div>
      </div>
      {loading ? <div className="card p-8 text-sm muted">Searching local places…</div> : sorted.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sorted.map((b) => (
            <article key={b.id} className="card p-4">
              <div className="h-32 rounded-xl bg-gradient-to-br from-[#dcefe4] via-[#e7efe6] to-[#f8e8d3] p-3 flex items-end justify-between">
                <span className="pill">{b.category}</span>
                {ratings[b.id] && <span className="pill flex items-center gap-1"><Star size={12} fill="currentColor" />{ratings[b.id].avg.toFixed(1)} <span className="font-normal">({ratings[b.id].count})</span></span>}
              </div>
              <div className="flex justify-between mt-3">
                <div className="font-bold">{b.name}</div>
                {b.price_level && <span className="text-xs muted">{"₩".repeat(b.price_level)}</span>}
              </div>
              <p className="text-xs muted mt-1 flex gap-1"><MapPin size={13} />{b.address}</p>
              <p className="text-sm text-slate-600 mt-3 line-clamp-2">{b.description || "A local place listed on NearU."}</p>
              {b.amenities?.length > 0 && <div className="flex flex-wrap gap-1 mt-3">{b.amenities.slice(0, 3).map((a: string) => <span key={a} className="text-[11px] bg-sand text-slate-600 rounded-full px-2 py-0.5">{a}</span>)}</div>}
              <div className="flex gap-2 mt-4">
                <Link className="btn btn-secondary text-xs flex-1" href={`/business/${b.id}`}>View details</Link>
                <a className="btn btn-ghost text-xs" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`}>Directions ↗</a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card p-10 text-center">
          <div className="font-bold">No matching places yet</div>
          <p className="text-sm muted mt-2">Try a different category or search.</p>
        </div>
      )}
    </>
  );
}
