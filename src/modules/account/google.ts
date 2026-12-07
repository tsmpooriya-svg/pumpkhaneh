/**
 * ورود با گوگل — OAuth کد مجوز، بدون کتابخانه.
 *
 * حساب مشتری با شماره موبایل شناخته می‌شود (سابقهٔ استعلام‌ها به شماره وصل
 * است)، پس بار اولی که کسی با گوگل می‌آید شماره‌اش را یک بار با کد تأیید
 * می‌کند. تا آن موقع هویت گوگل در یک کوکی امضاشدهٔ ده‌دقیقه‌ای منتظر می‌ماند.
 */
import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { siteConfig } from "@/config/site";

const CLIENT_ID = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
const CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();

export const GOOGLE_STATE_COOKIE = "pk_google_state";
export const GOOGLE_PENDING_COOKIE = "pk_google_link";
const PENDING_TTL_MS = 10 * 60_000;

export function googleConfigured(): boolean {
  return Boolean(CLIENT_ID && CLIENT_SECRET);
}

export function googleRedirectUri(): string {
  return `${siteConfig.url.replace(/\/$/, "")}/api/account/google/callback`;
}

export function googleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export type GoogleIdentity = { sub: string; email: string | null; name: string | null };

/**
 * کد را با توکن عوض می‌کند و هویت را از id_token می‌خواند.
 *
 * امضای id_token بررسی نمی‌شود چون مستقیم از سرور گوگل و روی TLS آمده است؛
 * مستندات گوگل همین را برای این مسیر کافی می‌داند. aud و iss اما بررسی می‌شوند.
 */
export async function exchangeGoogleCode(code: string): Promise<GoogleIdentity | null> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) {
    console.error(`[account] گوگل کد را نپذیرفت: ${response.status} ${await response.text()}`);
    return null;
  }
  const { id_token: idToken } = (await response.json()) as { id_token?: string };
  const payloadPart = idToken?.split(".")[1];
  if (!payloadPart) return null;

  const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as {
    sub?: string;
    aud?: string;
    iss?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  const issuerOk = payload.iss === "https://accounts.google.com" || payload.iss === "accounts.google.com";
  if (!payload.sub || payload.aud !== CLIENT_ID || !issuerOk) return null;

  return {
    sub: payload.sub,
    email: payload.email && payload.email_verified ? payload.email.toLowerCase() : null,
    name: payload.name?.slice(0, 160) ?? null,
  };
}

function sign(value: string): string {
  return createHmac("sha256", CLIENT_SECRET).update(value).digest("base64url");
}

export async function setPendingGoogle(identity: GoogleIdentity): Promise<void> {
  const body = Buffer.from(JSON.stringify({ ...identity, exp: Date.now() + PENDING_TTL_MS })).toString(
    "base64url",
  );
  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_PENDING_COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PENDING_TTL_MS / 1000,
  });
}

export async function readPendingGoogle(): Promise<GoogleIdentity | null> {
  if (!googleConfigured()) return null;
  const cookieStore = await cookies();
  const raw = cookieStore.get(GOOGLE_PENDING_COOKIE)?.value;
  if (!raw) return null;
  const [body, signature] = raw.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as GoogleIdentity & {
    exp: number;
  };
  if (data.exp < Date.now()) return null;
  return { sub: data.sub, email: data.email, name: data.name };
}

export async function clearPendingGoogle(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(GOOGLE_PENDING_COOKIE);
}
