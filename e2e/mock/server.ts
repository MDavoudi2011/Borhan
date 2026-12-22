/**
 * Local mock Supabase (Auth + PostgREST + Storage) for Playwright E2E.
 * Deterministic, in-memory, no network or real keys.
 *
 * Control API:
 *   POST   /__mock/reset    { scenario?: "default" | "empty" }
 *   POST   /__mock/failures rule | { rules: rule[] }
 *   DELETE /__mock/failures
 *   POST   /__mock/seed     { set?, append?, update? }
 *   GET    /__mock/state    { tables, users, storageKeys, failures, calls }
 *   GET    /__mock/calls    { calls }
 */
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  MOCK_SUPABASE_PORT,
  MOCK_ANON_KEY,
  MOCK_SERVICE_KEY,
  MOCK_CRON_SECRET,
  USER_PASSWORD,
  VALID_OTP,
  FIXTURE_USERS,
  buildUsersTable,
  createSeedTables,
} from "../fixtures/data";

interface FailureRule {
  match: string;
  method?: string;
  status?: number;
  body?: any;
  abort?: boolean;
  delayMs?: number;
  times?: number;
}

interface MockState {
  tables: Record<string, any[]>;
  users: any[];
  storage: Map<string, { contentType: string; body: Buffer }>;
  failures: FailureRule[];
  calls: any[];
  seq: number;
}

const state: MockState = {
  tables: {},
  users: [],
  storage: new Map(),
  failures: [],
  calls: [],
  seq: 0,
};

function nowIso() {
  return new Date().toISOString();
}

function genId() {
  state.seq += 1;
  const hex = state.seq.toString(16).padStart(12, "0");
  return `00000000-0000-4000-8000-${hex}`;
}

function resetMock(scenario: "default" | "empty" = "default") {
  const tables = createSeedTables();
  if (scenario === "empty") {
    for (const name of [
      "units",
      "lessons",
      "practice_exercises",
      "daily_challenges",
      "projects",
      "project_files",
      "project_comments",
      "forum_posts",
      "forum_answers",
    ]) {
      tables[name] = [];
    }
  }
  state.tables = tables;
  state.users = buildUsersTable();
  state.storage = new Map();
  state.failures = [];
  state.calls = [];
  state.seq = 0;
}

resetMock();

/* ------------------------------------------------------------------ */
/* Auth helpers                                                        */
/* ------------------------------------------------------------------ */

function toAuthUser(u: any) {
  return {
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email,
    email_confirmed_at: u.email_confirmed ? u.created_at : null,
    phone: "",
    confirmed_at: u.email_confirmed ? u.created_at : null,
    last_sign_in_at: u.updated_at,
    app_metadata: u.app_metadata,
    user_metadata: u.user_metadata,
    identities: u.identities,
    created_at: u.created_at,
    updated_at: u.updated_at,
    is_anonymous: false,
  };
}

function makeSession(u: any) {
  return {
    access_token: `access-${u.id}`,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    refresh_token: `refresh-${u.id}`,
    user: toAuthUser(u),
  };
}

function bearerToken(req: http.IncomingMessage): string | null {
  const header = req.headers["authorization"];
  if (!header || typeof header !== "string") return null;
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  return header.slice(7).trim();
}

function userFromRequest(req: http.IncomingMessage): any | null {
  const token = bearerToken(req);
  if (!token) return null;
  if (token.startsWith("access-")) {
    const id = token.slice("access-".length);
    return state.users.find((u) => u.id === id) ?? null;
  }
  return null;
}

function findUserByEmail(email: string) {
  return state.users.find(
    (u) => String(u.email).toLowerCase() === email.trim().toLowerCase()
  );
}

function createAuthUser(input: {
  email: string;
  password: string;
  fullName?: string;
  confirmed?: boolean;
}) {
  const id = genId();
  const created = nowIso();
  const user = {
    id,
    email: input.email,
    password: input.password,
    email_confirmed: Boolean(input.confirmed),
    created_at: created,
    updated_at: created,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: input.fullName ? { full_name: input.fullName } : {},
    identities: [
      {
        id,
        user_id: id,
        identity_data: { email: input.email, sub: id },
        provider: "email",
      },
    ],
  };
  state.users.push(user);
  // New users have no profile row until onboarding/profiles upsert.
  return user;
}

/* ------------------------------------------------------------------ */
/* HTTP helpers                                                        */
/* ------------------------------------------------------------------ */

function corsHeaders(req: http.IncomingMessage) {
  const origin = req.headers.origin;
  return {
    "Access-Control-Allow-Origin": origin ? String(origin) : "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS",
    "Access-Control-Allow-Headers":
      (req.headers["access-control-request-headers"] as string) ||
      "authorization, x-client-info, apikey, content-type, prefer, range, x-upsert, accept, accept-profile, content-profile",
    "Access-Control-Expose-Headers": "Content-Range, Content-Length, X-Total-Count",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

function sendJson(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {}
) {
  const headers = { ...corsHeaders(req), ...extraHeaders };
  if (body === undefined || status === 204) {
    res.writeHead(status, headers);
    res.end();
    return;
  }
  const text = JSON.stringify(body);
  res.writeHead(status, {
    ...headers,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": String(Buffer.byteLength(text)),
  });
  res.end(text);
}

function readBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req: http.IncomingMessage): Promise<any> {
  const buf = await readBody(req);
  if (buf.length === 0) return null;
  try {
    return JSON.parse(buf.toString("utf8"));
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* PostgREST query engine                                              */
/* ------------------------------------------------------------------ */

function parseArrayLiteral(raw: string): string[] {
  const inner = raw.replace(/^\{/, "").replace(/\}$/, "");
  if (!inner) return [];
  return inner
    .split(",")
    .map((part) => part.trim().replace(/^"(.*)"$/, "$1"));
}

function parseInList(raw: string): string[] {
  const inner = raw.replace(/^\(/, "").replace(/\)$/, "");
  if (!inner) return [];
  const out: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === "," && !inQuotes) {
      out.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  out.push(current);
  return out;
}

function likeMatch(value: string, pattern: string, caseInsensitive: boolean) {
  let regex = "";
  for (const ch of pattern) {
    if (ch === "%") regex += ".*";
    else if (ch === "_") regex += ".";
    else regex += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${regex}$`, caseInsensitive ? "is" : "s").test(value);
}

function conditionMatches(row: any, column: string, expr: string): boolean {
  let negate = false;
  let rest = expr;
  if (rest.startsWith("not.")) {
    negate = true;
    rest = rest.slice(4);
  }
  const dot = rest.indexOf(".");
  if (dot === -1) return true;
  const op = rest.slice(0, dot);
  const val = rest.slice(dot + 1);
  const cell = row[column];
  const strCell = cell === null || cell === undefined ? "" : String(cell);

  let result = false;
  switch (op) {
    case "eq":
      result = val === "null" ? cell == null : strCell === val;
      break;
    case "neq":
      result = val === "null" ? cell != null : strCell !== val;
      break;
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const numCell = Number(cell);
      const numVal = Number(val);
      const bothNumeric = Number.isFinite(numCell) && Number.isFinite(numVal) && strCell.trim() !== "" && val.trim() !== "";
      const cmp = bothNumeric ? numCell - numVal : strCell.localeCompare(val);
      if (op === "gt") result = cmp > 0;
      else if (op === "gte") result = cmp >= 0;
      else if (op === "lt") result = cmp < 0;
      else result = cmp <= 0;
      break;
    }
    case "is":
      if (val === "null") result = cell == null;
      else if (val === "true") result = cell === true;
      else if (val === "false") result = cell === false;
      break;
    case "in":
      result = parseInList(val).some((v) => v === strCell);
      break;
    case "ilike":
      result = likeMatch(strCell, val, true);
      break;
    case "like":
      result = likeMatch(strCell, val, false);
      break;
    case "cs":
      result =
        Array.isArray(cell) &&
        parseArrayLiteral(val).every((item) => cell.includes(item));
      break;
    case "cd":
      result =
        Array.isArray(cell) &&
        cell.every((item: any) => parseArrayLiteral(val).includes(String(item)));
      break;
    default:
      result = true;
  }
  return negate ? !result : result;
}

function parseOrGroup(raw: string): string[] {
  return parseInList(raw.startsWith("(") ? raw : `(${raw})`);
}

function matchesQuery(row: any, params: URLSearchParams): boolean {
  const skip = new Set([
    "select",
    "order",
    "limit",
    "offset",
    "on_conflict",
    "columns",
    "apikey",
  ]);
  for (const [key, rawValue] of params.entries()) {
    if (skip.has(key)) continue;
    if (key === "or") {
      const group = parseOrGroup(rawValue);
      const anyMatch = group.some((clause) => {
        const firstDot = clause.indexOf(".");
        const lastDot = clause.lastIndexOf(".");
        if (firstDot === -1) return false;
        // Format: column.operator.value or column.operator(inner)
        const column = clause.slice(0, firstDot);
        const expr = clause.slice(firstDot + 1);
        // Handle nested operator parentheses: tags.cs.{x}
        if (expr.includes("(") && /^(not\.)?[a-z]+\(/.test(expr)) {
          const opEnd = expr.indexOf("(");
          const op = expr.slice(0, opEnd);
          const inner = expr.slice(opEnd + 1, expr.length - 1);
          return conditionMatches(row, column, `${op}.${inner}`);
        }
        void lastDot;
        return conditionMatches(row, column, expr);
      });
      if (!anyMatch) return false;
      continue;
    }
    if (!conditionMatches(row, key, rawValue)) return false;
  }
  return true;
}

function applyOrder(rows: any[], params: URLSearchParams): any[] {
  const orders: Array<{ col: string; asc: boolean }> = [];
  for (const raw of params.getAll("order")) {
    for (const part of raw.split(",")) {
      const segments = part.split(".");
      const col = segments[0];
      if (!col) continue;
      const dir = segments[1] ?? "asc";
      orders.push({ col, asc: dir !== "desc" });
    }
  }
  if (orders.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const { col, asc } of orders) {
      const av = a[col];
      const bv = b[col];
      if (av == null && bv == null) continue;
      if (av == null) return 1;
      if (bv == null) return -1;
      let cmp: number;
      if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
      else cmp = String(av).localeCompare(String(bv));
      if (cmp !== 0) return asc ? cmp : -cmp;
    }
    return 0;
  });
}

function applyRange(rows: any[], params: URLSearchParams, req: http.IncomingMessage) {
  let offset = Number(params.get("offset") ?? 0) || 0;
  let limit = params.get("limit") !== null ? Number(params.get("limit")) : null;
  const rangeHeader = req.headers["range"];
  if (limit === null && typeof rangeHeader === "string") {
    const m = /^(\d+)-(\d+)$/.exec(rangeHeader);
    if (m) {
      offset = Number(m[1]);
      limit = Number(m[2]) - offset + 1;
    }
  }
  const sliced =
    limit !== null && Number.isFinite(limit)
      ? rows.slice(offset, offset + Math.max(0, limit))
      : rows.slice(offset);
  return { rows: sliced, offset, limit };
}

function prefersReturnRepresentation(req: http.IncomingMessage): boolean {
  const prefer = String(req.headers["prefer"] ?? "");
  return prefer.includes("return=representation");
}

function wantsCount(req: http.IncomingMessage): boolean {
  return String(req.headers["prefer"] ?? "").includes("count=exact");
}

function wantsSingle(req: http.IncomingMessage): boolean {
  const accept = String(req.headers["accept"] ?? "");
  return accept.includes("application/vnd.pgrst.object+json");
}

function tableDefaults(table: string, row: any) {
  if (!row.id) row.id = genId();
  if (!row.created_at) row.created_at = nowIso();
  if (!row.updated_at) row.updated_at = nowIso();
  switch (table) {
    case "profiles":
      if (row.display_name === undefined) row.display_name = null;
      if (row.avatar_url === undefined) row.avatar_url = null;
      if (row.onboarding_completed === undefined) row.onboarding_completed = false;
      if (row.skill_level === undefined) row.skill_level = 1;
      if (row.placement_lesson_slug === undefined) row.placement_lesson_slug = null;
      if (row.reputation === undefined) row.reputation = 0;
      if (row.role === undefined) row.role = "user";
      if (row.xp === undefined) row.xp = 0;
      if (row.streak === undefined) row.streak = 0;
      if (row.last_active_date === undefined) row.last_active_date = null;
      break;
    case "projects":
      if (row.notes_md === undefined) row.notes_md = "";
      if (row.visibility === undefined) row.visibility = "public";
      if (row.tags === undefined) row.tags = [];
      if (row.forked_from_id === undefined) row.forked_from_id = null;
      if (row.is_verified === undefined) row.is_verified = false;
      if (row.last_verified_engine === undefined) row.last_verified_engine = null;
      if (row.stars_count === undefined) row.stars_count = 0;
      if (row.forks_count === undefined) row.forks_count = 0;
      if (row.comments_count === undefined) row.comments_count = 0;
      if (row.files_count === undefined) row.files_count = 0;
      if (row.declarations_count === undefined) row.declarations_count = 0;
      break;
    case "forum_posts":
      if (row.lean_code === undefined) row.lean_code = null;
      if (row.post_type === undefined) row.post_type = "question";
      if (row.tags === undefined) row.tags = [];
      if (row.linked_lesson_slug === undefined) row.linked_lesson_slug = null;
      if (row.linked_exercise_slug === undefined) row.linked_exercise_slug = null;
      if (row.linked_project_id === undefined) row.linked_project_id = null;
      if (row.is_pinned === undefined) row.is_pinned = false;
      if (row.is_closed === undefined) row.is_closed = false;
      if (row.accepted_answer_id === undefined) row.accepted_answer_id = null;
      if (row.has_verified_proof === undefined) row.has_verified_proof = false;
      if (row.upvotes_count === undefined) row.upvotes_count = 0;
      if (row.answers_count === undefined) row.answers_count = 0;
      break;
    case "forum_answers":
      if (row.lean_code === undefined) row.lean_code = null;
      if (row.is_proof_verified === undefined) row.is_proof_verified = false;
      if (row.upvotes_count === undefined) row.upvotes_count = 0;
      break;
    case "forum_reports":
      if (row.status === undefined) row.status = "open";
      break;
    case "practice_exercises":
      if (row.is_published === undefined) row.is_published = true;
      if (row.tactics === undefined) row.tactics = [];
      if (row.xp_reward === undefined) row.xp_reward = 10;
      break;
    case "daily_challenges":
      if (row.xp_reward === undefined) row.xp_reward = 20;
      break;
    case "lesson_completions":
      if (row.completed_at === undefined) row.completed_at = nowIso();
      break;
    case "practice_completions":
      if (row.completed_at === undefined) row.completed_at = nowIso();
      break;
    case "daily_challenge_completions":
      if (row.completed_at === undefined) row.completed_at = nowIso();
      break;
    case "project_files":
      if (row.order_index === undefined) row.order_index = 0;
      break;
    case "project_stars":
      if (row.created_at === undefined) row.created_at = nowIso();
      break;
    case "forum_votes":
      if (row.created_at === undefined) row.created_at = nowIso();
      break;
  }
  return row;
}

function respondRows(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  rows: any[],
  opts: { status: number; total?: number; offset?: number; single?: boolean }
) {
  const { status, total, offset = 0, single = false } = opts;
  const headers: Record<string, string> = {};
  if (total !== undefined) {
    const end = rows.length > 0 ? offset + rows.length - 1 : offset;
    headers["Content-Range"] = `${offset}-${end}/${total}`;
  }
  if (single) {
    if (rows.length !== 1) {
      sendJson(
        req,
        res,
        406,
        {
          code: "PGRST116",
          details: rows.length === 0 ? "The result contains 0 rows" : "The result contains multiple rows",
          hint: null,
          message: "JSON object requested, multiple (or no) rows returned",
        },
        headers
      );
      return;
    }
    sendJson(req, res, status, rows[0], headers);
    return;
  }
  sendJson(req, res, status, rows, headers);
}

async function handleRest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL
) {
  const method = req.method ?? "GET";
  const decodedPath = decodeURIComponent(url.pathname);

  if (decodedPath.startsWith("/rest/v1/rpc/")) {
    const name = decodedPath.slice("/rest/v1/rpc/".length);
    const args = (await readJson(req)) ?? {};
    const user = userFromRequest(req);
    state.calls.push({ kind: "rpc", name, args, userId: user?.id ?? null });
    const result = executeRpc(name, args, user);
    if (result === undefined) {
      sendJson(req, res, 204, undefined);
      return;
    }
    sendJson(req, res, 200, result);
    return;
  }

  const table = decodedPath.slice("/rest/v1/".length);
  if (!state.tables[table]) state.tables[table] = [];
  const rows = state.tables[table];
  const params = url.searchParams;

  state.calls.push({
    kind: "rest",
    method,
    table,
    params: Object.fromEntries(params.entries()),
  });

  const isHead = method === "HEAD";
  const effectiveMethod = isHead ? "GET" : method;

  if (effectiveMethod === "GET") {
    const filtered = rows.filter((row) => matchesQuery(row, params));
    const ordered = applyOrder(filtered, params);
    const total = wantsCount(req) ? ordered.length : undefined;
    const ranged = applyRange(ordered, params, req);
    const single = wantsSingle(req);
    if (isHead) {
      const headers: Record<string, string> = {
        ...corsHeaders(req),
        "Content-Type": "application/json; charset=utf-8",
      };
      if (total !== undefined) {
        headers["Content-Range"] = `0-0/${total}`;
      }
      res.writeHead(200, headers);
      res.end();
      return;
    }
    respondRows(req, res, ranged.rows, {
      status: 200,
      total,
      offset: ranged.offset,
      single,
    });
    return;
  }

  if (effectiveMethod === "POST") {
    const body = await readJson(req);
    const inputRows: any[] = Array.isArray(body) ? body : body ? [body] : [];
    const prefer = String(req.headers["prefer"] ?? "");
    const isUpsert = prefer.includes("resolution=");
    const ignoreDuplicates = prefer.includes("ignore-duplicates");
    const conflictCols = (params.get("on_conflict") ?? "id")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    const returned: any[] = [];
    for (const raw of inputRows) {
      if (isUpsert) {
        const existing = rows.find((row) =>
          conflictCols.every(
            (col) => String(row[col]) === String(raw[col])
          )
        );
        if (existing) {
          if (!ignoreDuplicates) {
            Object.assign(existing, raw, { updated_at: nowIso() });
            returned.push(existing);
          }
          continue;
        }
      }
      const row = tableDefaults(table, JSON.parse(JSON.stringify(raw)));
      rows.push(row);
      returned.push(row);
    }
    if (prefersReturnRepresentation(req)) {
      respondRows(req, res, returned, {
        status: 201,
        single: wantsSingle(req),
      });
    } else {
      sendJson(req, res, 201, undefined);
    }
    return;
  }

  if (effectiveMethod === "PATCH") {
    const body = (await readJson(req)) ?? {};
    const matched = rows.filter((row) => matchesQuery(row, params));
    for (const row of matched) {
      Object.assign(row, body);
      if (row.updated_at !== undefined) row.updated_at = nowIso();
    }
    if (prefersReturnRepresentation(req)) {
      respondRows(req, res, matched, {
        status: 200,
        single: wantsSingle(req),
      });
    } else {
      sendJson(req, res, 204, undefined);
    }
    return;
  }

  if (effectiveMethod === "DELETE") {
    const matched = rows.filter((row) => matchesQuery(row, params));
    state.tables[table] = rows.filter((row) => !matched.includes(row));
    if (prefersReturnRepresentation(req)) {
      respondRows(req, res, matched, {
        status: 200,
        single: wantsSingle(req),
      });
    } else {
      sendJson(req, res, 204, undefined);
    }
    return;
  }

  sendJson(req, res, 405, { message: "Method not allowed" });
}

/* ------------------------------------------------------------------ */
/* RPC implementations                                                 */
/* ------------------------------------------------------------------ */

function findProfile(userId: string | null | undefined) {
  if (!userId) return null;
  return state.tables.profiles.find((p) => p.id === userId) ?? null;
}

function ensureProfile(userId: string) {
  let profile = findProfile(userId);
  if (!profile) {
    profile = tableDefaults("profiles", { id: userId });
    state.tables.profiles.push(profile);
  }
  return profile;
}

function profileWithCounts(profile: any) {
  const posts = state.tables.forum_posts.filter(
    (p) => p.author_id === profile.id
  ).length;
  const answers = state.tables.forum_answers.filter(
    (a) => a.author_id === profile.id
  ).length;
  return {
    user_id: profile.id,
    display_name: profile.display_name,
    avatar_url: profile.avatar_url,
    xp: profile.xp ?? 0,
    streak: profile.streak ?? 0,
    reputation: profile.reputation ?? 0,
    role: profile.role ?? "user",
    posts_count: posts,
    answers_count: answers,
  };
}

function leaderboardRows(category: string) {
  const entries = state.tables.profiles
    .filter((p) => (p.xp ?? 0) > 0 || (p.reputation ?? 0) > 0 || (p.streak ?? 0) > 0)
    .map(profileWithCounts);
  const sorted = [...entries].sort((a, b) => {
    if (category === "streak") return b.streak - a.streak || b.xp - a.xp;
    if (category === "community") {
      return b.reputation - a.reputation || b.answers_count - a.answers_count;
    }
    return b.xp - a.xp || b.streak - a.streak;
  });
  return sorted.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function forumAuthorFields(authorId: string) {
  const profile = findProfile(authorId);
  return {
    author_name: profile?.display_name ?? null,
    author_avatar_url: profile?.avatar_url ?? null,
    author_reputation: profile?.reputation ?? 0,
    author_role: profile?.role ?? "user",
  };
}

function viewerVoted(voterId: string | null | undefined, targetType: string, targetId: string) {
  if (!voterId) return false;
  return state.tables.forum_votes.some(
    (v) =>
      v.user_id === voterId &&
      v.target_type === targetType &&
      v.target_id === targetId
  );
}

function projectLinkFields(projectId: string | null | undefined) {
  if (!projectId) {
    return { linked_project_slug: null, linked_project_title: null };
  }
  const project = state.tables.projects.find((p) => p.id === projectId);
  return {
    linked_project_slug: project?.slug ?? null,
    linked_project_title: project?.title ?? null,
  };
}

function executeRpc(name: string, args: any, user: any): unknown {
  switch (name) {
    case "complete_onboarding": {
      const profile = ensureProfile(user?.id ?? args.p_user_id ?? null);
      if (!user) throw new Error("not authenticated");
      profile.display_name = args.p_display_name ?? profile.display_name;
      profile.avatar_url = args.p_avatar_url ?? profile.avatar_url;
      profile.skill_level = args.p_skill_level ?? profile.skill_level;
      profile.placement_lesson_slug =
        args.p_placement_lesson_slug ?? profile.placement_lesson_slug;
      profile.onboarding_completed = true;
      profile.updated_at = nowIso();
      const authUser = state.users.find((u) => u.id === user.id);
      if (authUser) {
        authUser.user_metadata = {
          ...(authUser.user_metadata ?? {}),
          full_name: args.p_display_name ?? authUser.user_metadata?.full_name,
        };
      }
      return undefined;
    }
    case "sync_guest_lessons": {
      if (!user) return undefined;
      const slugs: string[] = Array.isArray(args.p_lesson_slugs)
        ? args.p_lesson_slugs
        : [];
      for (const slug of slugs) {
        if (!slug) continue;
        const exists = state.tables.lesson_completions.some(
          (lc) => lc.user_id === user.id && lc.lesson_slug === slug
        );
        if (!exists) {
          state.tables.lesson_completions.push(
            tableDefaults("lesson_completions", {
              user_id: user.id,
              lesson_slug: slug,
              completed_at: nowIso(),
            })
          );
        }
      }
      return undefined;
    }
    case "complete_lesson": {
      if (!user) return [{ newly_completed: false, xp_awarded: 0 }];
      const slug = String(args.p_lesson_slug ?? "");
      const existing = state.tables.lesson_completions.some(
        (lc) => lc.user_id === user.id && lc.lesson_slug === slug
      );
      if (existing) return [{ newly_completed: false, xp_awarded: 0 }];
      const lesson = state.tables.lessons.find((l) => l.slug === slug);
      const xp = lesson?.xp_reward ?? 25;
      state.tables.lesson_completions.push(
        tableDefaults("lesson_completions", {
          user_id: user.id,
          lesson_slug: slug,
          completed_at: nowIso(),
        })
      );
      const profile = ensureProfile(user.id);
      profile.xp = (profile.xp ?? 0) + xp;
      profile.updated_at = nowIso();
      return [{ newly_completed: true, xp_awarded: xp }];
    }
    case "unlock_via_unit_exam": {
      const profile = ensureProfile(user?.id ?? null);
      if (user) {
        profile.placement_lesson_slug = args.p_target_lesson_slug ?? null;
        profile.updated_at = nowIso();
      }
      return String(args.p_target_lesson_slug ?? "");
    }
    case "complete_daily_challenge": {
      if (!user) return [{ newly_completed: false, xp_awarded: 0 }];
      const challengeId = String(args.p_challenge_id ?? "");
      const existing = state.tables.daily_challenge_completions.some(
        (c) => c.user_id === user.id && c.challenge_id === challengeId
      );
      if (existing) return [{ newly_completed: false, xp_awarded: 0 }];
      const challenge = state.tables.daily_challenges.find((c) => c.id === challengeId);
      const xp = challenge?.xp_reward ?? 20;
      state.tables.daily_challenge_completions.push(
        tableDefaults("daily_challenge_completions", {
          user_id: user.id,
          challenge_id: challengeId,
          completed_at: nowIso(),
        })
      );
      const profile = ensureProfile(user.id);
      profile.xp = (profile.xp ?? 0) + xp;
      return [{ newly_completed: true, xp_awarded: xp }];
    }
    case "complete_practice_exercise": {
      if (!user) return [{ newly_completed: false, xp_awarded: 0 }];
      const exerciseId = String(args.p_exercise_id ?? "");
      const existing = state.tables.practice_completions.some(
        (c) => c.user_id === user.id && c.exercise_id === exerciseId
      );
      if (existing) return [{ newly_completed: false, xp_awarded: 0 }];
      const exercise = state.tables.practice_exercises.find((e) => e.id === exerciseId);
      const xp = exercise?.xp_reward ?? 15;
      state.tables.practice_completions.push(
        tableDefaults("practice_completions", {
          user_id: user.id,
          exercise_id: exerciseId,
          completed_at: nowIso(),
        })
      );
      const profile = ensureProfile(user.id);
      profile.xp = (profile.xp ?? 0) + xp;
      return [{ newly_completed: true, xp_awarded: xp }];
    }
    case "get_leaderboard_entries": {
      const limit = Math.max(1, Math.min(Number(args.p_limit ?? 50), 100));
      return leaderboardRows(String(args.p_category ?? "xp")).slice(0, limit);
    }
    case "get_my_leaderboard_entry": {
      const rows = leaderboardRows(String(args.p_category ?? "xp"));
      const mine = rows.find((r) => r.user_id === args.p_user_id);
      return mine ? [mine] : [];
    }
    case "get_forum_feed": {
      const tag = args.p_tag;
      const filter = args.p_filter ?? "latest";
      const search = typeof args.p_search === "string" ? args.p_search.trim().toLowerCase() : "";
      const postType = args.p_post_type;
      const limit = Math.max(1, Math.min(Number(args.p_limit ?? 50), 100));
      const offset = Math.max(0, Number(args.p_offset ?? 0));
      let posts = state.tables.forum_posts.filter((post) => {
        if (tag && !(post.tags ?? []).includes(tag)) return false;
        if (postType && post.post_type !== postType) return false;
        if (filter === "unanswered" && (post.answers_count ?? 0) > 0) return false;
        if (filter === "solved" && !post.accepted_answer_id) return false;
        if (search) {
          const haystack = `${post.title ?? ""} ${post.body ?? ""}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      });
      posts = [...posts].sort((a, b) => {
        const pinnedDiff = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
        if (pinnedDiff !== 0) return pinnedDiff;
        if (filter === "popular") {
          return (b.upvotes_count ?? 0) - (a.upvotes_count ?? 0);
        }
        return String(b.created_at).localeCompare(String(a.created_at));
      });
      if (args.p_cursor_id) {
        const cursorPinned = Boolean(args.p_cursor_pinned);
        const cursorScore = Number(args.p_cursor_score ?? 0);
        const cursorCreatedAt = String(args.p_cursor_created_at ?? "");
        const cursorId = String(args.p_cursor_id);
        posts = posts.filter((post) => {
          const pinned = Boolean(post.is_pinned);
          if (pinned !== cursorPinned) return cursorPinned && !pinned;
          if (filter === "popular") {
            const score = Number(post.upvotes_count ?? 0);
            if (score !== cursorScore) return score < cursorScore;
          }
          const createdAt = String(post.created_at ?? "");
          if (createdAt !== cursorCreatedAt) return createdAt < cursorCreatedAt;
          return String(post.id) < cursorId;
        });
      }
      const viewerId = user?.id ?? null;
      return posts.slice(offset, offset + limit).map((post) => ({
        ...post,
        ...forumAuthorFields(post.author_id),
        ...projectLinkFields(post.linked_project_id),
        has_lean_code: Boolean(post.lean_code),
        viewer_voted: viewerVoted(viewerId, "post", post.id),
      }));
    }
    case "get_forum_post_by_id": {
      const post = state.tables.forum_posts.find((p) => p.id === args.p_post_id);
      if (!post) return [];
      return [
        {
          ...post,
          ...forumAuthorFields(post.author_id),
          ...projectLinkFields(post.linked_project_id),
          has_lean_code: Boolean(post.lean_code),
          viewer_voted: viewerVoted(user?.id ?? null, "post", post.id),
        },
      ];
    }
    case "get_forum_answers_by_post": {
      const post = state.tables.forum_posts.find((p) => p.id === args.p_post_id);
      const answers = state.tables.forum_answers
        .filter((a) => a.post_id === args.p_post_id)
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
      const viewerId = user?.id ?? null;
      return answers.map((answer) => ({
        ...answer,
        ...forumAuthorFields(answer.author_id),
        viewer_voted: viewerVoted(viewerId, "answer", answer.id),
        is_accepted: post?.accepted_answer_id === answer.id,
      }));
    }
    case "get_forum_top_contributors": {
      const limit = Math.max(1, Math.min(Number(args.p_limit ?? 5), 50));
      return state.tables.profiles
        .map(profileWithCounts)
        .sort(
          (a, b) =>
            b.reputation - a.reputation ||
            b.answers_count - a.answers_count ||
            b.posts_count - a.posts_count
        )
        .slice(0, limit);
    }
    case "toggle_forum_vote": {
      if (!user) throw new Error("not authenticated");
      const targetType = String(args.p_target_type);
      const targetId = String(args.p_target_id);
      const table = targetType === "answer" ? "forum_answers" : "forum_posts";
      const target = state.tables[table].find((r) => r.id === targetId);
      if (!target) throw new Error("target not found");
      const existingIndex = state.tables.forum_votes.findIndex(
        (v) =>
          v.user_id === user.id &&
          v.target_type === targetType &&
          v.target_id === targetId
      );
      let voted: boolean;
      if (existingIndex !== -1) {
        state.tables.forum_votes.splice(existingIndex, 1);
        target.upvotes_count = Math.max(0, (target.upvotes_count ?? 0) - 1);
        voted = false;
      } else {
        state.tables.forum_votes.push({
          id: genId(),
          user_id: user.id,
          target_type: targetType,
          target_id: targetId,
          created_at: nowIso(),
        });
        target.upvotes_count = (target.upvotes_count ?? 0) + 1;
        voted = true;
      }
      return [{ voted, upvotes_count: target.upvotes_count }];
    }
    case "accept_forum_answer": {
      if (!user) throw new Error("not_authenticated");
      const post = state.tables.forum_posts.find((p) => p.id === args.p_post_id);
      if (!post) throw new Error("post_not_found");
      const viewerProfile = findProfile(user.id);
      const isAdmin = viewerProfile?.role === "admin";
      if (post.author_id !== user.id && !isAdmin) throw new Error("not_authorized");
      let targetId = args.p_answer_id ?? null;
      if (targetId) {
        const candidate = state.tables.forum_answers.find(
          (a) => a.id === targetId && a.post_id === post.id
        );
        if (!candidate) throw new Error("answer_not_found");
      }
      if (!targetId || post.accepted_answer_id === targetId) {
        targetId = null;
      }
      const prevId = post.accepted_answer_id;
      if (prevId) {
        const prev = state.tables.forum_answers.find((a) => a.id === prevId);
        if (prev && prev.author_id !== post.author_id) {
          const prevAuthor = findProfile(prev.author_id);
          if (prevAuthor) {
            prevAuthor.reputation = Math.max(0, (prevAuthor.reputation ?? 0) - 20);
          }
        }
      }
      post.accepted_answer_id = targetId;
      post.updated_at = nowIso();
      let xpAwarded = 0;
      let reputationDelta = 0;
      if (targetId) {
        const accepted = state.tables.forum_answers.find((a) => a.id === targetId);
        if (accepted && accepted.author_id !== post.author_id) {
          const author = findProfile(accepted.author_id);
          if (author) {
            author.reputation = (author.reputation ?? 0) + 20;
            reputationDelta = 20;
            const rewarded = state.tables.forum_accept_rewards ?? [];
            if (!rewarded.some((r) => r.post_id === post.id && r.answer_id === targetId)) {
              state.tables.forum_accept_rewards = rewarded;
              rewarded.push({
                post_id: post.id,
                answer_id: targetId,
                recipient_id: accepted.author_id,
                awarded_date: "2026-12-20",
                xp_awarded: 15,
              });
              author.xp = (author.xp ?? 0) + 15;
              xpAwarded = 15;
            }
          }
        }
      } else if (prevId) {
        reputationDelta = -20;
      }
      return [{ accepted_answer_id: targetId, xp_awarded: xpAwarded, reputation_delta: reputationDelta }];
    }
    case "toggle_project_star": {
      if (!user) throw new Error("not authenticated");
      const project = state.tables.projects.find((p) => p.id === args.p_project_id);
      if (!project) throw new Error("project not found");
      const index = state.tables.project_stars.findIndex(
        (s) => s.user_id === user.id && s.project_id === project.id
      );
      let starred: boolean;
      if (index !== -1) {
        state.tables.project_stars.splice(index, 1);
        project.stars_count = Math.max(0, (project.stars_count ?? 0) - 1);
        starred = false;
      } else {
        state.tables.project_stars.push(
          tableDefaults("project_stars", {
            user_id: user.id,
            project_id: project.id,
          })
        );
        project.stars_count = (project.stars_count ?? 0) + 1;
        starred = true;
      }
      return [{ starred, stars_count: project.stars_count }];
    }
    case "fork_project": {
      if (!user) throw new Error("not authenticated");
      const source = state.tables.projects.find(
        (p) => p.id === args.p_source_project_id
      );
      if (!source) throw new Error("project not found");
      const baseSlug = `${source.slug}-fork`;
      let slug = baseSlug;
      let suffix = 2;
      while (state.tables.projects.some((p) => p.slug === slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      const copy = tableDefaults("projects", {
        owner_id: user.id,
        slug,
        title: `${source.title} (انشعاب)`,
        summary: source.summary,
        notes_md: source.notes_md,
        visibility: "public",
        tags: [...(source.tags ?? [])],
        forked_from_id: source.id,
        is_verified: false,
      });
      state.tables.projects.push(copy);
      const files = state.tables.project_files.filter(
        (f) => f.project_id === source.id
      );
      for (const file of files) {
        state.tables.project_files.push(
          tableDefaults("project_files", {
            project_id: copy.id,
            name: file.name,
            content: file.content,
            order_index: file.order_index,
          })
        );
      }
      copy.files_count = files.length;
      source.forks_count = (source.forks_count ?? 0) + 1;
      return [{ id: copy.id, slug: copy.slug }];
    }
    case "reconcile_project_files": {
      const projectId = args.p_project_id;
      const project = state.tables.projects.find((p) => p.id === projectId);
      if (!project) throw new Error("project not found");
      const inputFiles: Array<{ name: string; content: string; order_index?: number }> =
        Array.isArray(args.p_files) ? args.p_files : [];
      const existing = state.tables.project_files
        .filter((f) => f.project_id === projectId)
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
      const before = JSON.stringify(
        existing.map((f) => ({ name: f.name, content: f.content }))
      );
      const after = JSON.stringify(
        inputFiles.map((f) => ({ name: f.name, content: f.content }))
      );
      const changed = before !== after;
      if (changed) {
        state.tables.project_files = state.tables.project_files.filter(
          (f) => f.project_id !== projectId
        );
        inputFiles.forEach((file, index) => {
          state.tables.project_files.push(
            tableDefaults("project_files", {
              project_id: projectId,
              name: file.name,
              content: file.content,
              order_index: file.order_index ?? index,
            })
          );
        });
        const declarations = inputFiles.reduce(
          (sum, f) =>
            sum +
            (String(f.content).match(/\b(theorem|lemma|def|example)\b/g)?.length ?? 0),
          0
        );
        project.files_count = inputFiles.length;
        project.declarations_count = declarations;
        project.updated_at = nowIso();
      }
      return changed;
    }
    default:
      throw new Error(`Unknown RPC: ${name}`);
  }
}

/* ------------------------------------------------------------------ */
/* Auth endpoints                                                      */
/* ------------------------------------------------------------------ */

async function handleAuth(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL
) {
  const method = req.method ?? "GET";
  const path = url.pathname;

  if (path === "/auth/v1/settings" && method === "GET") {
    sendJson(req, res, 200, {
      external: {},
      disable_signup: false,
      mailer_autoconfirm: false,
      phone_autoconfirm: false,
      sms_autoconfirm: false,
    });
    return;
  }

  if (path === "/auth/v1/token" && method === "POST") {
    const body = (await readJson(req)) ?? {};
    const grantType = url.searchParams.get("grant_type");
    if (grantType === "refresh_token") {
      const token = String(body.refresh_token ?? "");
      const id = token.replace(/^refresh-/, "");
      const user = state.users.find((u) => u.id === id);
      if (!user) {
        sendJson(req, res, 400, {
          code: 400,
          error_code: "refresh_token_not_found",
          msg: "Invalid Refresh Token",
        });
        return;
      }
      const session = makeSession(user);
      sendJson(req, res, 200, session);
      return;
    }
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");
    const user = findUserByEmail(email);
    if (!user || user.password !== password) {
      sendJson(req, res, 400, {
        code: 400,
        error_code: "invalid_credentials",
        msg: "Invalid login credentials",
      });
      return;
    }
    if (!user.email_confirmed) {
      sendJson(req, res, 400, {
        code: 400,
        error_code: "email_not_confirmed",
        msg: "Email not confirmed",
      });
      return;
    }
    user.updated_at = nowIso();
    sendJson(req, res, 200, makeSession(user));
    return;
  }

  if (path === "/auth/v1/signup" && method === "POST") {
    const body = (await readJson(req)) ?? {};
    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");
    const existing = findUserByEmail(email);
    if (existing) {
      // Supabase returns an obfuscated user with no identities for duplicates.
      sendJson(req, res, 200, {
        user: { ...toAuthUser(existing), identities: [] },
        session: null,
      });
      return;
    }
    const created = createAuthUser({
      email,
      password,
      fullName: body?.data?.full_name,
      confirmed: false,
    });
    sendJson(req, res, 200, {
      user: toAuthUser(created),
      session: null,
    });
    return;
  }

  if (path === "/auth/v1/verify" && method === "POST") {
    const body = (await readJson(req)) ?? {};
    const type = String(body.type ?? "");
    let user: any = null;
    if (type === "signup") {
      user = findUserByEmail(String(body.email ?? ""));
      const token = String(body.token ?? "");
      if (!user || token !== VALID_OTP) {
        sendJson(req, res, 403, {
          code: 403,
          error_code: "otp_expired",
          msg: "Token has expired or is invalid",
        });
        return;
      }
    } else if (body.token_hash) {
      const hash = String(body.token_hash);
      const match = /^valid-(.+)$/.exec(hash);
      if (match) {
        const key = match[1] as keyof typeof FIXTURE_USERS;
        const target = FIXTURE_USERS[key];
        user = target ? state.users.find((u) => u.id === target.id) : null;
      }
      if (!user) {
        sendJson(req, res, 403, {
          code: 403,
          error_code: "otp_expired",
          msg: "Token has expired or is invalid",
        });
        return;
      }
    } else {
      sendJson(req, res, 403, {
        code: 403,
        error_code: "otp_expired",
        msg: "Token has expired or is invalid",
      });
      return;
    }
    user.email_confirmed = true;
    user.updated_at = nowIso();
    sendJson(req, res, 200, makeSession(user));
    return;
  }

  if ((path === "/auth/v1/resend" || path === "/auth/v1/recover") && method === "POST") {
    await readBody(req);
    sendJson(req, res, 200, {});
    return;
  }

  if (path === "/auth/v1/logout" && method === "POST") {
    await readBody(req);
    sendJson(req, res, 204, undefined);
    return;
  }

  if (path === "/auth/v1/user") {
    const user = userFromRequest(req);
    if (!user) {
      sendJson(req, res, 401, {
        code: 401,
        error_code: "bad_jwt",
        msg: "invalid JWT: unable to parse or verify signature",
      });
      return;
    }
    if (method === "GET") {
      sendJson(req, res, 200, toAuthUser(user));
      return;
    }
    if (method === "PUT") {
      const body = (await readJson(req)) ?? {};
      if (body.password && String(body.password).length < 8) {
        sendJson(req, res, 422, {
          code: 422,
          error_code: "weak_password",
          msg: "Password should be at least 8 characters",
        });
        return;
      }
      if (body.password) user.password = String(body.password);
      if (body.data && typeof body.data === "object") {
        user.user_metadata = { ...(user.user_metadata ?? {}), ...body.data };
      }
      if (body.email) user.email = String(body.email);
      user.updated_at = nowIso();
      sendJson(req, res, 200, toAuthUser(user));
      return;
    }
  }

  sendJson(req, res, 404, {
    code: 404,
    error_code: "not_found",
    msg: `Unknown auth endpoint ${method} ${path}`,
  });
}

/* ------------------------------------------------------------------ */
/* Storage endpoints                                                   */
/* ------------------------------------------------------------------ */

async function handleStorage(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL
) {
  const method = req.method ?? "GET";
  const path = decodeURIComponent(url.pathname);

  if (path === "/storage/v1/object/avatars" && method === "DELETE") {
    const body = (await readJson(req)) ?? {};
    for (const prefix of body.prefixes ?? []) {
      state.storage.delete(String(prefix));
    }
    sendJson(req, res, 200, []);
    return;
  }

  if (path === "/storage/v1/object/avatars" && method === "POST") {
    const buf = await readBody(req);
    const contentType = String(req.headers["content-type"] ?? "application/octet-stream");
    // The upload path may be provided as a header or query param depending on SDK version.
    const uploadPath =
      url.searchParams.get("path") ??
      String(req.headers["x-supabase-upload-path"] ?? "");
    if (uploadPath) {
      state.storage.set(uploadPath, { contentType, body: buf });
    }
    sendJson(req, res, 200, {
      Id: uploadPath,
      Key: `avatars/${uploadPath}`,
    });
    return;
  }

  if (path.startsWith("/storage/v1/object/avatars/")) {
    const subPath = path.slice("/storage/v1/object/avatars/".length);
    if (method === "POST" || method === "PUT") {
      const buf = await readBody(req);
      const contentType = String(req.headers["content-type"] ?? "application/octet-stream");
      state.storage.set(subPath, { contentType, body: buf });
      state.calls.push({ kind: "storage-upload", path: subPath, bytes: buf.length });
      sendJson(req, res, 200, {
        Id: subPath,
        Key: `avatars/${subPath}`,
      });
      return;
    }
    if (method === "DELETE") {
      state.storage.delete(subPath);
      sendJson(req, res, 200, {});
      return;
    }
  }

  if (path.startsWith("/storage/v1/object/public/avatars/")) {
    const subPath = path.slice("/storage/v1/object/public/avatars/".length);
    const stored = state.storage.get(subPath);
    if (!stored) {
      sendJson(req, res, 404, { message: "Object not found" });
      return;
    }
    res.writeHead(200, {
      ...corsHeaders(req),
      "Content-Type": stored.contentType,
      "Content-Length": String(stored.body.length),
      "Cache-Control": "public, max-age=60",
    });
    res.end(method === "HEAD" ? undefined : stored.body);
    return;
  }

  if (path.startsWith("/storage/v1/object/avatars/") && method === "GET") {
    sendJson(req, res, 404, { message: "Object not found" });
    return;
  }

  sendJson(req, res, 404, { message: `Unknown storage endpoint ${method} ${path}` });
}

/* ------------------------------------------------------------------ */
/* Control endpoints                                                   */
/* ------------------------------------------------------------------ */

async function handleControl(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL
) {
  const method = req.method ?? "GET";

  if (url.pathname === "/__mock/reset" && method === "POST") {
    const body = (await readJson(req)) ?? {};
    resetMock(body.scenario === "empty" ? "empty" : "default");
    if (Array.isArray(body.failures)) {
      state.failures.push(...body.failures);
    }
    if (body.update) applySeed(body);
    sendJson(req, res, 200, { ok: true });
    return;
  }

  if (url.pathname === "/__mock/failures") {
    if (method === "DELETE") {
      state.failures = [];
      sendJson(req, res, 200, { ok: true });
      return;
    }
    if (method === "POST") {
      const body = (await readJson(req)) ?? {};
      const rules = Array.isArray(body) ? body : body.rules ? body.rules : [body];
      for (const rule of rules) {
        if (rule && rule.match) state.failures.push(rule);
      }
      sendJson(req, res, 200, { ok: true, rules: state.failures });
      return;
    }
  }

  if (url.pathname === "/__mock/seed" && method === "POST") {
    const body = (await readJson(req)) ?? {};
    applySeed(body);
    sendJson(req, res, 200, { ok: true });
    return;
  }

  if (url.pathname === "/__mock/state" && method === "GET") {
    sendJson(req, res, 200, {
      tables: state.tables,
      users: state.users.map((u) => ({ id: u.id, email: u.email })),
      storageKeys: [...state.storage.keys()],
      failures: state.failures,
      calls: state.calls,
    });
    return;
  }

  if (url.pathname === "/__mock/calls" && method === "GET") {
    sendJson(req, res, 200, { calls: state.calls });
    return;
  }

  sendJson(req, res, 404, { error: "Unknown mock control endpoint" });
}

function applySeed(body: any) {
  if (body.set && typeof body.set === "object") {
    for (const [table, rows] of Object.entries(body.set)) {
      state.tables[table] = Array.isArray(rows) ? rows : [];
    }
  }
  if (body.append && typeof body.append === "object") {
    for (const [table, rows] of Object.entries(body.append)) {
      if (!state.tables[table]) state.tables[table] = [];
      if (Array.isArray(rows)) state.tables[table].push(...rows);
    }
  }
  if (body.update && typeof body.update === "object") {
    const updates = Array.isArray(body.update) ? body.update : [body.update];
    for (const item of updates) {
      const rows = state.tables[item.table] ?? [];
      for (const row of rows) {
        const match = item.match ?? {};
        const ok = Object.entries(match).every(
          ([k, v]) => String(row[k]) === String(v)
        );
        if (ok) Object.assign(row, item.patch ?? {});
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Request router                                                      */
/* ------------------------------------------------------------------ */

async function handler(req: http.IncomingMessage, res: http.ServerResponse) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders(req));
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", "http://127.0.0.1");

  if (url.pathname === "/__mock/health") {
    sendJson(req, res, 200, { ok: true });
    return;
  }

  // Failure injection applies to everything except control endpoints.
  if (!url.pathname.startsWith("/__mock")) {
    const method = req.method ?? "GET";
    const rule = state.failures.find(
      (r) =>
        req.url?.includes(r.match) &&
        (!r.method || r.method.toUpperCase() === method.toUpperCase()) &&
        (r.times === undefined || r.times > 0)
    );
    if (rule) {
      if (rule.times !== undefined) rule.times -= 1;
      if (rule.abort) {
        req.socket.destroy();
        return;
      }
      if (rule.delayMs) {
        await new Promise((resolve) => setTimeout(resolve, rule.delayMs));
      }
      if (rule.abort) {
        req.socket.destroy();
        return;
      }
      const status = rule.status ?? 500;
      const body =
        rule.body ??
        (status === 401
          ? { code: 401, error_code: "bad_jwt", msg: "invalid JWT" }
          : { message: "Injected mock failure" });
      sendJson(req, res, status, typeof body === "string" ? { message: body } : body);
      return;
    }
  }

  try {
    if (url.pathname.startsWith("/auth/v1")) {
      await handleAuth(req, res, url);
      return;
    }
    if (url.pathname.startsWith("/rest/v1")) {
      await handleRest(req, res, url);
      return;
    }
    if (url.pathname.startsWith("/storage/v1")) {
      await handleStorage(req, res, url);
      return;
    }
    if (url.pathname.startsWith("/__mock")) {
      await handleControl(req, res, url);
      return;
    }
    sendJson(req, res, 404, { error: `Unknown mock path ${req.url}` });
  } catch (err: any) {
    sendJson(req, res, 500, {
      code: "P0001",
      message: err?.message ?? "Mock server error",
      details: null,
      hint: null,
    });
  }
}

export function createMockServer() {
  return http.createServer((req, res) => {
    void handler(req, res);
  });
}

export function startMockServer(port: number = MOCK_SUPABASE_PORT) {
  return new Promise<http.Server>((resolve, reject) => {
    const server = createMockServer();
    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const address = server.address() as AddressInfo;
      console.log(`[mock-supabase] listening on http://127.0.0.1:${address.port}`);
      resolve(server);
    });
  });
}

export const MOCK_EXPORTED_KEYS = {
  MOCK_ANON_KEY,
  MOCK_SERVICE_KEY,
  MOCK_CRON_SECRET,
  USER_PASSWORD,
  VALID_OTP,
};
