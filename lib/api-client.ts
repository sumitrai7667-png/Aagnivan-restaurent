export type ApiFailure = { message: string; code: string; fields?: Record<string, string> };

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  constructor(status: number, failure?: Partial<ApiFailure>) {
    super(failure?.message || "Request failed");
    this.status = status;
    this.code = failure?.code || "error";
    this.fields = failure?.fields;
  }
}

function csrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)ag_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

type Options = { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown; signal?: AbortSignal };

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? (options.body ? "POST" : "GET");
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": csrfToken(),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    throw new ApiClientError(0, { message: "Network problem. Check your connection and try again.", code: "network" });
  }

  let payload: any = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.ok) {
    throw new ApiClientError(res.status, payload?.error ?? { message: "Something went wrong. Please try again.", code: "error" });
  }
  return payload.data as T;
}
