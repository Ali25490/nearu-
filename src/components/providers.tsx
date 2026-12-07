"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { localDb } from "@/lib/localdb";

type Ctx = { user: any; profile: any; loading: boolean; refresh: () => Promise<void>; signOut: () => Promise<void> };
const Context = createContext<Ctx>({ user: null, profile: null, loading: true, refresh: async () => {}, signOut: async () => {} });

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const db = localDb();
      const { data: { user: u } } = await db.auth.getUser();
      setUser(u);
      if (u) {
        const { data } = await db.from("profiles").select("*").eq("id", u.id).maybeSingle();
        setProfile(data);
      } else setProfile(null);
    } catch {
      setUser(null); setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const { data } = localDb().auth.onAuthStateChange(() => { refresh(); });
    return () => data.subscription.unsubscribe();
  }, []);

  const signOut = async () => { await localDb().auth.signOut(); setUser(null); setProfile(null); };
  return <Context.Provider value={{ user, profile, loading, refresh, signOut }}>{children}</Context.Provider>;
}
export const useAuth = () => useContext(Context);
