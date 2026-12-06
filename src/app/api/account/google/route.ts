import { randomBytes } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { GOOGLE_STATE_COOKIE, googleAuthUrl, googleConfigured } from "@/modules/account/google";
import { safeNext } from "@/modules/account/session";

/** شروع ورود با گوگل: state تصادفی + مسیر بازگشت در یک کوکی کوتاه‌عمر */
export async function GET(request: NextRequest) {
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/account/login?google=off", request.url));
  }
  const state = randomBytes(16).toString("hex");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const response = NextResponse.redirect(googleAuthUrl(state));
  response.cookies.set(GOOGLE_STATE_COOKIE, `${state}|${next}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/account/google",
    maxAge: 600,
  });
  return response;
}
