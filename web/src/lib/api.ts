import type { Market } from "./rates";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

async function call<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== "GET") headers["X-Solvent-Request"] = "1";
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(res.status, json.error ?? "error");
  return json;
}

export interface StoredRecord {
  id: string;
  type: string;
  version: number;
  schema_version: number;
  data: string;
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

export const api = {
  salt: (username: string) =>
    call<{ salt: string }>(
      "GET",
      `/api/salt?username=${encodeURIComponent(username)}`,
    ),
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
  removeAccount: (id: string) => call<object>("DELETE", `/api/accounts/${id}`),
  revokeInvite: (id: string) => call<object>("DELETE", `/api/invites/${id}`),
  register: (body: unknown) =>
    call<{ account_id: string }>("POST", "/api/register", body),
  login: (username: string, auth_key: string) =>
    call<{ account_id: string; wrapped_key: string; role: "user" | "admin" }>(
      "POST",
      "/api/login",
      {
        username,
        auth_key,
      },
    ),
  account: () =>
    call<{ username: string; salt: string; wrapped_key: string }>(
      "GET",
      "/api/account",
    ),
  changePassword: (body: unknown) =>
    call<object>("POST", "/api/account/password", body),
  deleteAccount: (auth_key: string) =>
    call<object>("DELETE", "/api/account", { auth_key }),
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
  replaceRecords: (records: StoredRecord[]) =>
    call<object>("PUT", "/api/records", { records }),
  put: (rec: StoredRecord) =>
    call<object>("PUT", `/api/records/${rec.id}`, rec),
  remove: (id: string) => call<object>("DELETE", `/api/records/${id}`),
};
