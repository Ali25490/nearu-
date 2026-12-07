"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MapPin, Heart, ArrowUpRight, Star, Phone, Ticket } from "lucide-react";
import { localDb } from "@/lib/localdb";
import { useAuth } from "@/components/providers";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function BusinessDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [b, setB] = useState<any>(null), [err, setErr] = useState(""), [saved, setSaved] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]), [offers, setOffers] = useState<any[]>([]);
  const [rating, setRating] = useState(5), [text, setText] = useState(""), [msg, setMsg] = useState("");

  const loadReviews = async () => {
    const { data } = await localDb().from("reviews").select("*,profiles(full_name)").eq("business_id", id).eq("status", "published").order("created_at", { ascending: false });
    setReviews(data || []);
  };

  useEffect(() => {
    (async () => {
      try {
        const s = localDb();
        const { data, error } = await s.from("businesses").select("*,business_hours(*),business_images(*)").eq("id", id).eq("status", "published").single();
        if (error) throw error;
        setB(data);
        await s.from("business_analytics").insert({ business_id: id, event_type: "profile_view", user_id: user?.id || null });
        const { data: o } = await s.from("offers").select("*").eq("business_id", id).eq("status", "active").gte("ends_at", new Date().toISOString());
        setOffers(o || []);
        await loadReviews();
        if (user) {
          const { data: f } = await s.from("favorites").select("id").eq("user_id", user.id).eq("target_id", id).eq("target_type", "business").maybeSingle();
          setSaved(!!f);
        }
      } catch { setErr("Business not found"); }
    })();
  }, [id, user]);

  const toggle = async () => {
    if (!user) { location.href = "/login"; return; }
    const s = localDb();
    if (saved) await s.from("favorites").delete().eq("user_id", user.id).eq("target_id", id).eq("target_type", "business");
    else await s.from("favorites").insert({ user_id: user.id, target_id: id, target_type: "business" });
    setSaved(!saved);
  };
  const submitReview = async (e: any) => {
    e.preventDefault();
    if (!user) { location.href = "/login"; return; }
    const { error } = await localDb().from("reviews").insert({ user_id: user.id, business_id: id, rating, content: text });
    if (error) return setMsg("You have already reviewed this place.");
    setText(""); setMsg("Thanks for your review!"); loadReviews();
  };

  if (err) return <div className="card p-8">{err}<Link href="/explore" className="text-teal ml-2">Back to Explore</Link></div>;
  if (!b) return <div className="muted">Loading business…</div>;
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  return (
    <>
      <Link href="/explore" className="text-sm text-teal font-bold">← Back to Explore</Link>
      <div className="card overflow-hidden mt-4">
        <div className="h-56 bg-gradient-to-br from-[#cfe9dc] to-[#f2e6d4] p-6 flex items-end gap-2">
          <span className="pill">{b.category}</span>
          {b.area && <span className="pill">{b.area}</span>}
        </div>
        <div className="p-6 md:p-8">
          <div className="flex justify-between gap-3">
            <div>
              <h1 className="text-3xl font-extrabold">{b.name}</h1>
              <p className="text-sm muted mt-2 flex gap-2"><MapPin size={16} />{b.address}</p>
              <div className="text-sm mt-2 flex items-center gap-3 flex-wrap">
                {reviews.length > 0 && <span className="flex items-center gap-1 font-semibold"><Star size={15} className="text-amber-500" fill="currentColor" />{avg.toFixed(1)} <span className="muted font-normal">({reviews.length} reviews)</span></span>}
                {b.price_level && <span className="muted">{"₩".repeat(b.price_level)}</span>}
                {b.phone && <span className="muted flex items-center gap-1"><Phone size={14} />{b.phone}</span>}
              </div>
            </div>
            <button onClick={toggle} className="btn btn-secondary h-11 shrink-0"><Heart size={17} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}</button>
          </div>
          <p className="mt-6 leading-7 text-slate-600">{b.description || "No description has been added yet."}</p>
          {b.amenities?.length > 0 && <div className="flex flex-wrap gap-2 mt-4">{b.amenities.map((a: string) => <span key={a} className="pill">{a}</span>)}</div>}

          <div className="grid sm:grid-cols-2 gap-4 mt-7">
            <div className="bg-sand rounded-xl p-4">
              <div className="text-xs muted">Opening hours</div>
              {b.business_hours?.length ? b.business_hours.map((h: any) => (
                <div key={h.id} className="text-sm mt-2 flex justify-between"><span>{DAYS[h.day_of_week]}</span><span>{h.is_closed ? "Closed" : `${h.open_time} – ${h.close_time}`}</span></div>
              )) : <div className="text-sm mt-2">Hours not provided</div>}
            </div>
            <div className="bg-sand rounded-xl p-4">
              <div className="text-xs muted">Visit this place</div>
              <a target="_blank" rel="noreferrer" onClick={() => localDb().from("business_analytics").insert({ business_id: id, event_type: "direction_click", user_id: user?.id || null })} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`} className="btn btn-primary mt-3">Open directions <ArrowUpRight size={16} /></a>
            </div>
          </div>

          {offers.length > 0 && (
            <div className="mt-8">
              <div className="section-title mb-3">Current offers</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {offers.map((o) => (
                  <Link href="/offers" key={o.id} className="border border-line rounded-xl p-4 flex gap-3 hover:border-teal">
                    <div className="w-10 h-10 rounded-xl bg-[#fff1d9] text-[#a66d1e] grid place-items-center shrink-0"><Ticket size={18} /></div>
                    <div><div className="font-bold text-sm">{o.title}</div><div className="text-xs muted mt-1">{o.discount_text} · until {new Date(o.ends_at).toLocaleDateString()}</div></div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8">
            <div className="section-title mb-3">Reviews</div>
            <form onSubmit={submitReview} className="border border-line rounded-xl p-4 mb-4">
              <div className="flex items-center gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}><Star size={22} className={n <= rating ? "text-amber-500" : "text-slate-300"} fill="currentColor" /></button>)}
              </div>
              <textarea className="field min-h-20" required maxLength={800} placeholder={user ? "Share what it was like…" : "Sign in to leave a review"} value={text} onChange={(e) => setText(e.target.value)} />
              <div className="flex items-center justify-between mt-3"><span className="text-xs muted">{msg}</span><button className="btn btn-primary text-sm">Post review</button></div>
            </form>
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="border border-line rounded-xl p-4">
                  <div className="flex justify-between text-sm"><span className="font-bold">{r.profiles?.full_name || "NearU member"}</span><span className="text-xs muted">{new Date(r.created_at).toLocaleDateString()}</span></div>
                  <div className="flex gap-0.5 mt-1">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={13} className={n <= r.rating ? "text-amber-500" : "text-slate-300"} fill="currentColor" />)}</div>
                  <p className="text-sm text-slate-600 mt-2">{r.content}</p>
                </div>
              ))}
              {!reviews.length && <div className="text-sm muted">No reviews yet. Be the first to share your experience.</div>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
