import type { VisitorRecord } from "../data/arrivals";

export function getPublicAppUrl(): string {
  const configuredUrl = import.meta.env.VITE_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    const url = new URL(configuredUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("VITE_PUBLIC_APP_URL must use HTTP or HTTPS.");
    }
    return url.origin;
  }

  return typeof window === "undefined"
    ? "http://127.0.0.1:5173"
    : window.location.origin;
}

export function getConfirmArrivalUrl(
  visitor: Pick<VisitorRecord, "qrToken" | "ref">
): string {
  const url = new URL("/confirm-arrival", getPublicAppUrl());
  url.searchParams.set("token", visitor.qrToken);
  url.searchParams.set("ref", visitor.ref);
  return url.toString();
}

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return "http://127.0.0.1:8000";
  }

  const appUrl = new URL(window.location.origin);
  return `${appUrl.protocol}//${appUrl.hostname}:8000`;
}

export function authenticatedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const token =
    typeof window === "undefined"
      ? ""
      : window.sessionStorage.getItem("centry_pass_bearer_v1") || "";
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(input, { ...init, headers });
}