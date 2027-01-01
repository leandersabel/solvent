import type { Kdf, Login } from "./crypto";
import type { Market } from "./rates";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

let openAccount: string | null = null;
let onForeignAccount: (() => void) | null = null;

/** Names the vault this tab has open, so the server can refuse a request meant for another account. */
export function setOpenAccount(id: string | null): void {
  openAccount = id;
}

/** Runs when the server says another account is signed in than the one this tab has open. */
export function onWrongAccount(handler: () => void): void {
  onForeignAccount = handler;
}

let onEnded: (() => void) | null = null;

/** Runs when the server says the sign-in of this tab has ended. */
export function onSignInEnded(handler: () => void): void {
  onEnded = handler;
}

async function call<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== "GET") headers["X-Solvent-Request"] = "1";
  if (openAccount) headers["X-Solvent-Account"] = openAccount;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const code = json.error ?? "error";
    if (code === "wrong_account") onForeignAccount?.();
    if (res.status === 401 && code === "unauthorized") onEnded?.();
    throw new ApiError(res.status, code);
  }
  return json;
}

export interface StoredRecord {
  id: string;
  type: string;
  version: number;
  schema_version: number;
  data: string;
}

/** The encrypted list of records, with the counter the server keeps for it. */
export interface StoredManifest {
  data: string;
  seq: number;
}

/** The list a change is made from: what was read, and the new list. */
export interface ManifestChange {
  data: string;
  base: number;
}

export interface OpenInvite {
  id: string;
  expires_at: number;
  kind: "user" | "admin";
}

export interface AccountRow {
  id: string;
  username: string;
  role: "user" | "admin";
}

export interface SignIn {
  id: string;
  began_at: number;
  current: boolean;
}

export const api = {
  salt: (username: string) =>
    call<{ salt: string; kdf: Kdf }>("POST", "/api/salt", { username }),
  /** The kind of a valid invite, or null when it is not valid. */
  inviteKind: (token: string) =>
    call<{ valid: boolean; kind: "user" | "admin" | null }>(
      "POST",
      "/api/invite/check",
      { token },
    ).then((r) => (r.valid ? r.kind : null)),
  invites: () =>
    call<{ invites: OpenInvite[] }>("GET", "/api/invites").then(
      (r) => r.invites,
    ),
  createInvite: (kind: "user" | "admin" = "user") =>
    call<{ id: string; token: string }>("POST", "/api/invites", { kind }),
  accounts: () =>
    call<{ accounts: AccountRow[] }>("GET", "/api/accounts").then(
      (r) => r.accounts,
    ),
  endAccountSignIns: (id: string) =>
    call<object>("DELETE", `/api/accounts/${id}/sessions`),
  removeAccount: (id: string) => call<object>("DELETE", `/api/accounts/${id}`),
  revokeInvite: (id: string) => call<object>("DELETE", `/api/invites/${id}`),
  register: (body: unknown) =>
    call<{ account_id: string }>("POST", "/api/register", body),
  login: (username: string, auth_key: string) =>
    call<{
      account_id: string;
      wrapped_key: string;
      logins: Login[] | null;
      role: "user" | "admin";
    }>("POST", "/api/login", {
      username,
      auth_key,
    }),
  account: () =>
    call<{
      username: string;
      salt: string;
      kdf: Kdf;
      wrapped_key: string;
      logins: Login[] | null;
    }>("GET", "/api/account"),
  changePassword: (body: unknown) =>
    call<object>("POST", "/api/account/password", body),
  convertAccount: (body: unknown) =>
    call<object>("POST", "/api/account/convert", body),
  deleteAccount: (auth_key: string) =>
    call<object>("DELETE", "/api/account", { auth_key }),
  signIns: () =>
    call<{ sessions: SignIn[] }>("GET", "/api/sessions").then(
      (r) => r.sessions,
    ),
  endSignIns: (auth_key: string, target: { id: string } | { all: true }) =>
    call<object>("POST", "/api/sessions/end", { auth_key, ...target }),
  /** Market rates of a date. The date is all the server is told. */
  rates: (date: string) =>
    call<{ rates: Market }>("GET", `/api/rates?date=${date}`).then(
      (r) => r.rates,
    ),
  logout: () => call<object>("POST", "/api/logout", {}),
  records: () =>
    call<{ records: StoredRecord[] }>("GET", "/api/records").then(
      (r) => r.records,
    ),
  /** The records with the list the server keeps, which is null for a vault without one. */
  snapshot: () =>
    call<{ records: StoredRecord[]; manifest: StoredManifest | null }>(
      "GET",
      "/api/records",
    ),
  manifest: () =>
    call<{ manifest: StoredManifest | null }>("GET", "/api/manifest").then(
      (r) => r.manifest,
    ),
  /** Gives a vault that has no list its first one. */
  seedManifest: (manifest: ManifestChange) =>
    call<object>("PUT", "/api/manifest", { manifest }),
  replaceRecords: (records: StoredRecord[], manifest: string) =>
    call<object>("PUT", "/api/records", {
      records,
      manifest: { data: manifest },
    }),
  put: (rec: StoredRecord, manifest?: ManifestChange) =>
    call<object>("PUT", `/api/records/${rec.id}`, { ...rec, manifest }),
  remove: (id: string, manifest?: ManifestChange) =>
    call<object>("DELETE", `/api/records/${id}`, manifest && { manifest }),
};
