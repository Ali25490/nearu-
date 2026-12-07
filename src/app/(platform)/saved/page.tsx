"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, CalendarDays } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { localDb } from "@/lib/localdb";
import { useAuth } from "@/components/providers";

export default function Saved() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const s = localDb();
      const { data: f } = await s.from("favorites").select("id,target_id,target_type").eq("user_id", user.id);
      const ids = (type: string) => (f || []).filter((x: any) => x.target_type === type).map((x: any) => x.target_id);
      const bIds = ids("business"), eIds = ids("event");
      setItems(bIds.length ? (await s.from("businesses").select("id,name,category,address").in("id", bIds)).data || [] : []);
      setEvents(eIds.length ? (await s.from("events").select("*").in("id", eIds).order("starts_at")).data || [] : []);
    })();
  }, [user]);

  return (
    <>
      <PageHeading eyebrow="YOUR COLLECTION" title="Saved places" description="Keep the places and events you want to come back to." />
      <div className="grid md:grid-cols-2 gap-3">
        {items.map((x) => (
          <Link href={`/business/${x.id}`} key={x.id} className="card p-4 flex gap-3">
            <div className="w-12 h-12 rounded-xl bg-mint text-teal grid place-items-center"><Heart /></div>
            <div><div className="font-bold">{x.name}</div><div className="text-xs muted mt-1">{x.category} · {x.address}</div></div>
          </Link>
        ))}
      </div>
      {!items.length && <div className="card p-8 text-sm muted text-center">{user ? "Your saved places will appear here." : "Sign in to see your saved places."}</div>}
      {events.length > 0 && (
        <>
          <div className="section-title mt-8 mb-3">Saved events</div>
          <div className="grid md:grid-cols-2 gap-3">
            {events.map((e) => (
              <Link href="/events" key={e.id} className="card p-4 flex gap-3">
                <div className="w-12 h-12 rounded-xl bg-mint text-teal grid place-items-center"><CalendarDays /></div>
                <div><div className="font-bold">{e.title}</div><div className="text-xs muted mt-1">{new Date(e.starts_at).toLocaleString()} · {e.venue}</div></div>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
