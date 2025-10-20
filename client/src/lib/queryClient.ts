import { QueryClient, QueryFunction } from "@tanstack/react-query";

export class ApiError extends Error {
  status: number;
  body: unknown;
  code?: string;

  constructor(status: number, body: unknown, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
    this.code = code;
  }
}

async function throwIfResNotOk(res: Response) {
  if (res.ok) {
    return;
  }

  const fallbackMessage = res.statusText || `Request failed with status ${res.status}`;
  let body: unknown = null;
  let message = fallbackMessage;
  let code: string | undefined;

  const rawText = await res.text();

  if (rawText) {
    try {
      const parsed = JSON.parse(rawText);
      body = parsed;

      if (parsed && typeof parsed === "object") {
        const parsedMessage =
          typeof (parsed as Record<string, unknown>).message === "string"
            ? (parsed as Record<string, unknown>).message
            : typeof (parsed as Record<string, unknown>).error === "object" &&
                (parsed as Record<string, any>).error &&
                typeof (parsed as Record<string, any>).error.message === "string"
              ? (parsed as Record<string, any>).error.message
              : undefined;

        if (parsedMessage && parsedMessage.trim().length > 0) {
          message = parsedMessage;
        }

        const parsedCode =
          typeof (parsed as Record<string, unknown>).code === "string"
            ? (parsed as Record<string, unknown>).code
            : typeof (parsed as Record<string, any>).error === "object" &&
                (parsed as Record<string, any>).error &&
                typeof (parsed as Record<string, any>).error.code === "string"
              ? (parsed as Record<string, any>).error.code
              : undefined;

        if (parsedCode) {
          code = parsedCode;
        }
      }
    } catch {
      body = rawText;
      if (rawText.trim().length > 0) {
        message = rawText;
      }
    }
  }

  throw new ApiError(res.status, body, message, code);
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
