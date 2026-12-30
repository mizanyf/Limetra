export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("limetra_token") ||
    sessionStorage.getItem("limetra_token")
  );
}

export function setFrontendAuthCookie(token: string, remember = true): void {
  if (typeof document === "undefined") return;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  const maxAge = remember ? "; Max-Age=2592000" : "";
  document.cookie = `limetra_token=${encodeURIComponent(token)}; Path=/; SameSite=Lax${secure}${maxAge}`;
}

export function clearFrontendAuthCookie(): void {
  if (typeof document === "undefined") return;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `limetra_token=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("limetra_token");
  sessionStorage.removeItem("limetra_token");
  clearFrontendAuthCookie();
}

export function handleUnauthorized(
  router: { replace: (href: string) => void },
  redirectTo = "/masuk"
): void {
  clearStoredToken();
  router.replace(redirectTo);
}

export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const token = getStoredToken();
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...((init.headers as Record<string, string>) || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
}
