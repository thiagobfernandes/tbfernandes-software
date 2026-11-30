import { env } from "@/lib/env";
import { ApiError, NetworkError, type ProblemDetail } from "@/lib/errors";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /** Id for the record a POST creates (ADR-007). */
  clientId?: string;
};

/** CSRF token the API sets in a cookie when login is on (session mode). */
function csrfToken() {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function apiResponse(
  path: string,
  { body, headers, clientId, ...init }: RequestOptions = {},
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const token = method === "GET" ? undefined : csrfToken();
  const desktopToken = env.desktopToken;
  const response = await send(`${env.apiUrl}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(body !== undefined &&
        !(body instanceof FormData) && { "Content-Type": "application/json" }),
      ...(token && { "X-XSRF-TOKEN": token }),
      ...(clientId && { "X-Client-Id": clientId }),
      ...(desktopToken && { "X-TBF-Desktop-Token": desktopToken }),
      ...headers,
    },
    body:
      body instanceof FormData
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
  });

  if (!response.ok) {
    const problem: ProblemDetail = await response
      .json()
      .catch(() => ({ status: response.status, title: response.statusText }));
    throw new ApiError({ ...problem, status: response.status });
  }

  return response;
}

export async function apiBlob(path: string, options?: RequestOptions) {
  return (await apiResponse(path, options)).blob();
}

export async function apiFetch<T>(
  path: string,
  options?: RequestOptions,
): Promise<T> {
  const response = await apiResponse(path, options);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (failure) {
    throw new NetworkError(failure);
  }
}
