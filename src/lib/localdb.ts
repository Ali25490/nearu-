// NearU local database — runs entirely in the browser (localStorage). No server, no Supabase.
// It implements the small subset of the Supabase client API this app uses (from().select().eq()…,
// rpc(), auth.*) so the pages stay simple. Data is seeded on first load from ./seed.

import { buildSeed, hashPassword, SEED_VERSION, DEMO_USER_ID, type DB, type Row } from "./seed";

const KEY = "nearu.local.db";
const SESSION = "nearu.local.session";
const RECOVERY = "nearu.local.recovery";

type Result = { data: any; error: { message: string } | null; count?: number | null };
const fail = (message: string): Result => ({ data: null, error: { message }, count: null });

let cache: DB | null = null;

function persist() {
  if (typeof window === "undefined" || !cache) return;
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage full or blocked */ }
}

function load(): DB {
  if (cache) return cache;
  if (typeof window === "undefined") { cache = buildSeed(Date.now()); return cache; }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed?.version === SEED_VERSION && parsed.tables) { cache = parsed; return cache; }
    }
  } catch { /* fall through and reseed */ }
  cache = buildSeed(Date.now());
  persist();
  return cache;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY || e.key === SESSION) { cache = null; window.dispatchEvent(new Event("nearu-auth")); }
  });
}

const emitAuth = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event("nearu-auth")); };
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36));
const norm = (s: any) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const isDate = (v: any) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);
const cmp = (a: any, b: any) => (isDate(a) || isDate(b) ? Date.parse(a) - Date.parse(b) : a < b ? -1 : a > b ? 1 : 0);

// ---- relations used by embedded selects, e.g. select("*, businesses(name)") -------------------
const REL: Record<string, Record<string, [fk: string, kind: "one" | "many", order?: string]>> = {
  offers: { businesses: ["business_id", "one"] },
  offer_claims: { offers: ["offer_id", "one"], businesses: ["business_id", "one"] },
  community_posts: { profiles: ["author_id", "one"] },
  reviews: { profiles: ["user_id", "one"], businesses: ["business_id", "one"] },
  events: { profiles: ["organizer_id", "one"] },
  businesses: {
    business_hours: ["business_id", "many", "day_of_week"], business_images: ["business_id", "many", "sort_order"],
    reviews: ["business_id", "many", "created_at"], offers: ["business_id", "many", "ends_at"],
  },
};

function splitTop(s: string) {
  const out: string[] = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function project(db: DB, table: string, row: Row, cols: string): Row {
  const tokens = splitTop(cols);
  const out: Row = tokens.includes("*") ? { ...row } : {};
  for (const t of tokens) {
    if (t === "*") continue;
    const m = t.match(/^(\w+)\(([\s\S]*)\)$/);
    if (!m) { if (t in row) out[t] = row[t]; continue; }
    const rel = REL[table]?.[m[1]];
    if (!rel) { out[m[1]] = null; continue; }
    const [fk, kind, order] = rel;
    const target = db.tables[m[1]] || [];
    if (kind === "one") {
      const p = target.find((r) => r.id === row[fk]);
      out[m[1]] = p ? project(db, m[1], p, m[2]) : null;
    } else {
      let list = target.filter((r) => r[fk] === row.id);
      if (order) list = [...list].sort((a, b) => cmp(a[order], b[order]));
      out[m[1]] = list.map((r) => project(db, m[1], r, m[2]));
    }
  }
  return out;
}

// ---- defaults / constraints for inserts ---------------------------------------------------------
const DEFAULTS: Record<string, () => Row> = {
  businesses: () => ({ status: "pending", verification_status: "pending", is_demo: false, amenities: [], price_level: null, latitude: null, longitude: null }),
  offers: () => ({ status: "draft", is_demo: false }),
  offer_claims: () => ({ status: "claimed", is_demo: false }),
  events: () => ({ status: "draft", is_demo: false }),
  reviews: () => ({ status: "published", verified_visit: false, is_demo: false }),
  community_posts: () => ({ status: "published", is_demo: false }),
  reports: () => ({ status: "open", is_demo: false }),
  business_analytics: () => ({ metadata: {}, is_demo: false }),
  notifications: () => ({ read_at: null, is_demo: false }),
  favorites: () => ({ is_demo: false }),
};
const UNIQUE: Record<string, string[]> = {
  favorites: ["user_id", "target_id", "target_type"], offer_claims: ["offer_id", "user_id"], reviews: ["user_id", "business_id"], business_hours: ["business_id", "day_of_week"],
};

class Query implements PromiseLike<Result> {
  private filters: ((r: Row) => boolean)[] = [];
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private payload: any = null;
  private cols = "*";
  private head = false;
  private wantCount = false;
  private returning = false;
  private orders: { c: string; asc: boolean }[] = [];
  private lim: number | null = null;
  private mode: "many" | "single" | "maybe" = "many";
  constructor(private table: string) {}

  select(cols = "*", opts: { count?: string; head?: boolean } = {}) {
    this.cols = cols; this.returning = true;
    if (opts.count) this.wantCount = true;
    if (opts.head) this.head = true;
    return this;
  }
  insert(v: Row | Row[]) { this.op = "insert"; this.payload = v; return this; }
  update(v: Row) { this.op = "update"; this.payload = v; return this; }
  upsert(v: Row | Row[]) { this.op = "upsert"; this.payload = v; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c: string, v: any) { this.filters.push((r) => (v === null ? r[c] == null : r[c] === v)); return this; }
  neq(c: string, v: any) { this.filters.push((r) => r[c] !== v); return this; }
  in(c: string, vals: any[]) { this.filters.push((r) => vals.includes(r[c])); return this; }
  gte(c: string, v: any) { this.filters.push((r) => r[c] != null && cmp(r[c], v) >= 0); return this; }
  gt(c: string, v: any) { this.filters.push((r) => r[c] != null && cmp(r[c], v) > 0); return this; }
  lte(c: string, v: any) { this.filters.push((r) => r[c] != null && cmp(r[c], v) <= 0); return this; }
  lt(c: string, v: any) { this.filters.push((r) => r[c] != null && cmp(r[c], v) < 0); return this; }
  is(c: string, v: any) { this.filters.push((r) => (v === null ? r[c] == null : r[c] === v)); return this; }
  ilike(c: string, pattern: string) { this.filters.push(likeFilter(c, pattern)); return this; }
  or(expr: string) {
    // "name.ilike.%q%,description.ilike.%q%" — split only on commas that start a new "col.op." clause
    const clauses = expr.split(/,(?=\w+\.(?:ilike|eq|neq|gte|lte|gt|lt)\.)/);
    const fns = clauses.map((cl) => {
      const m = cl.match(/^(\w+)\.(ilike|eq|neq|gte|lte|gt|lt)\.([\s\S]*)$/);
      if (!m) return () => false;
      const [, c, op, v] = m;
      if (op === "ilike") return likeFilter(c, v);
      if (op === "eq") return (r: Row) => String(r[c]) === v;
      if (op === "neq") return (r: Row) => String(r[c]) !== v;
      if (op === "gte") return (r: Row) => cmp(r[c], v) >= 0;
      if (op === "lte") return (r: Row) => cmp(r[c], v) <= 0;
      if (op === "gt") return (r: Row) => cmp(r[c], v) > 0;
      return (r: Row) => cmp(r[c], v) < 0;
    });
    this.filters.push((r) => fns.some((f) => f(r)));
    return this;
  }
  order(c: string, o: { ascending?: boolean } = {}) { this.orders.push({ c, asc: o.ascending !== false }); return this; }
  limit(n: number) { this.lim = n; return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybe"; return this; }

  then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.exec()).then(ok, bad);
  }

  private shape(db: DB, rows: Row[]): Result {
    const out = rows.map((r) => project(db, this.table, r, this.cols));
    if (this.mode === "many") return { data: out, error: null, count: out.length };
    if (out.length === 1) return { data: out[0], error: null };
    if (out.length === 0 && this.mode === "maybe") return { data: null, error: null };
    return fail(out.length === 0 ? "Record not found" : "Multiple records found");
  }

  private exec(): Result {
    const db = load();
    const rows = db.tables[this.table];
    if (!rows) return fail(`Unknown table: ${this.table}`);
    const match = (r: Row) => this.filters.every((f) => f(r));
    const sess = sessionUserId();

    if (this.op === "select") {
      let m = rows.filter(match);
      const count = m.length;
      for (const o of [...this.orders].reverse()) m = [...m].sort((a, b) => (o.asc ? 1 : -1) * cmp(a[o.c] ?? "", b[o.c] ?? ""));
      if (this.lim != null) m = m.slice(0, this.lim);
      if (this.head) return { data: null, error: null, count };
      const res = this.shape(db, m);
      if (this.wantCount) res.count = count;
      return res;
    }

    if (this.op === "insert" || this.op === "upsert") {
      const list: Row[] = Array.isArray(this.payload) ? this.payload : [this.payload];
      const created: Row[] = [];
      for (const v of list) {
        const now = new Date().toISOString();
        let existing: Row | undefined;
        if (this.op === "upsert" && v.id) existing = rows.find((r) => r.id === v.id);
        if (existing) { Object.assign(existing, v); created.push(existing); continue; }
        const row: Row = { id: uid(), created_at: now, ...(DEFAULTS[this.table]?.() || {}), ...v };
        const keys = UNIQUE[this.table];
        if (keys && rows.some((r) => keys.every((k) => r[k] === row[k]))) return fail("You have already done this (duplicate record).");
        if (this.table === "businesses" && (!row.name || !row.address)) return fail("Business name and address are required.");
        if (this.table === "community_posts" && (!row.body || String(row.body).length > 2000)) return fail("Post must be between 1 and 2000 characters.");
        if (this.table === "reviews" && !(row.rating >= 1 && row.rating <= 5)) return fail("Rating must be between 1 and 5.");
        if (this.table === "offers" && Date.parse(row.ends_at) <= Date.parse(row.starts_at)) return fail("End date must be after the start date.");
        if (!sess && !["business_analytics", "recommendation_logs"].includes(this.table)) return fail("Please sign in first.");
        rows.push(row); created.push(row);
      }
      persist();
      return this.returning ? this.shape(db, created) : { data: null, error: null };
    }

    const m = rows.filter(match);
    if (this.op === "update") {
      for (const r of m) Object.assign(r, this.payload);
      persist();
      return this.returning ? this.shape(db, m) : { data: null, error: null };
    }
    // delete
    db.tables[this.table] = rows.filter((r) => !m.includes(r));
    persist();
    return { data: null, error: null };
  }
}

function likeFilter(c: string, pattern: string) {
  const re = new RegExp("^" + norm(pattern).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, "[\\s\\S]*").replace(/_/g, ".") + "$");
  return (r: Row) => re.test(norm(r[c]));
}

// ---- auth ------------------------------------------------------------------------------------------
function sessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  try { return localStorage.getItem(SESSION); } catch { return null; }
}
const publicUser = (u: Row) => ({ id: u.id, email: u.email });
const findUserByEmail = (email: string) => load().tables.users.find((u) => u.email === email.trim().toLowerCase());

const auth = {
  async getUser() {
    const id = sessionUserId();
    const u = id ? load().tables.users.find((x) => x.id === id) : null;
    return { data: { user: u ? publicUser(u) : null }, error: null as null | { message: string } };
  },
  async signInWithPassword({ email, password }: { email: string; password: string }) {
    const u = findUserByEmail(email || "");
    if (!u || u.pw_hash !== hashPassword(password, u.salt)) return { data: { user: null, session: null }, error: { message: "Invalid email or password." } };
    localStorage.setItem(SESSION, u.id); emitAuth();
    return { data: { user: publicUser(u), session: { access_token: "local" } }, error: null };
  },
  async signUp({ email, password, options }: { email: string; password: string; options?: { data?: Row } }) {
    const em = (email || "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return { data: { user: null, session: null }, error: { message: "Enter a valid email address." } };
    if ((password || "").length < 8) return { data: { user: null, session: null }, error: { message: "Password must be at least 8 characters." } };
    if (findUserByEmail(em)) return { data: { user: null, session: null }, error: { message: "An account with this email already exists." } };
    const db = load(); const id = uid(); const salt = uid().slice(0, 8); const now = new Date().toISOString();
    const role = options?.data?.role === "business_owner" ? "business_owner" : "user"; // admin/moderator can never be self-assigned
    db.tables.users.push({ id, email: em, salt, pw_hash: hashPassword(password, salt), created_at: now });
    db.tables.profiles.push({ id, full_name: options?.data?.full_name || em.split("@")[0], role, bio: null, is_demo_account: false, interests: [], preferred_budget: null, preferred_distance_km: 3, language: "en", created_at: now, updated_at: now });
    persist(); localStorage.setItem(SESSION, id); emitAuth();
    return { data: { user: { id, email: em }, session: { access_token: "local" } }, error: null };
  },
  async signOut() { localStorage.removeItem(SESSION); emitAuth(); return { error: null }; },
  onAuthStateChange(cb: (event: string, session: any) => void) {
    const h = () => cb("CHANGE", null);
    window.addEventListener("nearu-auth", h);
    return { data: { subscription: { unsubscribe: () => window.removeEventListener("nearu-auth", h) } } };
  },
  // Local beta: no email is sent. This simply marks the account for an immediate password change.
  async resetPasswordForEmail(email: string) {
    const u = findUserByEmail(email || "");
    if (u) localStorage.setItem(RECOVERY, u.id); else localStorage.removeItem(RECOVERY);
    return { data: {}, error: null as null | { message: string } };
  },
  async updateUser({ password }: { password: string }) {
    if ((password || "").length < 8) return { data: null, error: { message: "Password must be at least 8 characters." } };
    const id = sessionUserId() || localStorage.getItem(RECOVERY);
    const db = load(); const u = id ? db.tables.users.find((x) => x.id === id) : null;
    if (!u) return { data: null, error: { message: "No account selected. Start from 'Forgot password' or sign in first." } };
    u.salt = uid().slice(0, 8); u.pw_hash = hashPassword(password, u.salt);
    localStorage.removeItem(RECOVERY); persist();
    return { data: { user: publicUser(u) }, error: null };
  },
};

// ---- RPC (replaces the SQL functions) --------------------------------------------------------------
function canManage(db: DB, businessId: string, userId: string) {
  const p = db.tables.profiles.find((x) => x.id === userId);
  if (p && (p.role === "admin" || p.is_demo_account)) return true;
  if (db.tables.businesses.some((b) => b.id === businessId && b.owner_id === userId)) return true;
  return db.tables.business_managers.some((m) => m.business_id === businessId && m.user_id === userId);
}

const OWNER_FIELDS: Record<string, string> = {
  reports: "reporter_id", community_posts: "author_id", notifications: "user_id", favorites: "user_id",
  offer_claims: "user_id", events: "organizer_id", reviews: "user_id", businesses: "owner_id",
};

function resetDemo(): void {
  const db = load();
  const seed = buildSeed(Date.now());
  for (const t of Object.keys(seed.tables)) {
    if (t === "users" || t === "profiles") continue;
    const owner = OWNER_FIELDS[t];
    const keep = (db.tables[t] || []).filter((r) => !(r.is_demo || (owner && r[owner] === DEMO_USER_ID)));
    db.tables[t] = [...keep, ...seed.tables[t]];
  }
  for (const t of ["users", "profiles"]) {
    const ids = new Set(seed.tables[t].map((r) => r.id));
    db.tables[t] = [...(db.tables[t] || []).filter((r) => !ids.has(r.id)), ...seed.tables[t]];
  }
  // drop orphans left behind by people's own records pointing at removed demo rows
  const bizIds = new Set(db.tables.businesses.map((b) => b.id));
  const offerIds = new Set(db.tables.offers.map((o) => o.id));
  for (const t of ["business_hours", "business_images", "business_analytics", "reviews", "offers", "offer_claims", "business_managers"])
    db.tables[t] = db.tables[t].filter((r) => !r.business_id || bizIds.has(r.business_id));
  db.tables.offer_claims = db.tables.offer_claims.filter((c) => offerIds.has(c.offer_id));
  persist();
}

async function rpc(name: string, args: Row = {}): Promise<Result> {
  const db = load(); const me = sessionUserId();
  if (name === "claim_offer") {
    if (!me) return fail("Authentication required");
    const now = Date.now();
    const o = db.tables.offers.find((x) => x.id === args.p_offer_id && x.status === "active" && Date.parse(x.starts_at) <= now && Date.parse(x.ends_at) > now);
    if (!o) return fail("Offer is not currently available");
    if (db.tables.offer_claims.some((c) => c.offer_id === o.id && c.user_id === me)) return fail("You have already claimed this offer.");
    const code = Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
    const claim = { id: uid(), offer_id: o.id, business_id: o.business_id, user_id: me, redemption_code: code, status: "claimed", claimed_at: new Date().toISOString(), redeemed_at: null, redeemed_by: null, is_demo: false };
    db.tables.offer_claims.push(claim);
    db.tables.business_analytics.push({ id: uid(), business_id: o.business_id, event_type: "offer_claim", user_id: me, metadata: { offer_id: o.id }, created_at: claim.claimed_at, is_demo: false });
    persist();
    return { data: claim.id, error: null };
  }
  if (name === "verify_redemption") {
    const c = db.tables.offer_claims.find((x) => x.redemption_code === String(args.p_code || "").trim().toUpperCase() && x.status === "claimed");
    if (!c || !me || !canManage(db, c.business_id, me)) return { data: false, error: null };
    c.status = "redeemed"; c.redeemed_at = new Date().toISOString(); c.redeemed_by = me;
    db.tables.business_analytics.push({ id: uid(), business_id: c.business_id, event_type: "redemption", user_id: c.user_id, metadata: { offer_claim_id: c.id }, created_at: c.redeemed_at, is_demo: false });
    persist();
    return { data: true, error: null };
  }
  if (name === "reset_demo_data") {
    const p = me ? db.tables.profiles.find((x) => x.id === me) : null;
    if (!p?.is_demo_account) return fail("Only the Beta Demo Account can reset demo data");
    resetDemo();
    return { data: null, error: null };
  }
  return fail(`Unknown function: ${name}`);
}

export function localDb() {
  return { from: (table: string) => new Query(table), rpc, auth };
}

// ---- helpers for the Settings page -----------------------------------------------------------------
export function exportLocalData(): string {
  const db = load();
  const { users, ...rest } = db.tables; // never export password hashes
  return JSON.stringify({ exported_at: new Date().toISOString(), version: db.version, tables: rest }, null, 2);
}

export function wipeLocalData() {
  cache = null;
  [KEY, SESSION, RECOVERY].forEach((k) => localStorage.removeItem(k));
  load();
  emitAuth();
}
