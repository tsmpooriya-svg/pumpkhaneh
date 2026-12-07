import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/db";
import { customers } from "@/db/schema";
import {
  GOOGLE_STATE_COOKIE,
  exchangeGoogleCode,
  googleConfigured,
  setPendingGoogle,
} from "@/modules/account/google";
import { createCustomerSession, getCurrentCustomer, safeNext } from "@/modules/account/session";

/**
 * بازگشت از گوگل.
 *
 * سه حالت: مشتری همین حالا وارد شده (گوگل به حسابش وصل می‌شود)، حساب گوگل
 * قبلاً به مشتری‌ای وصل شده (ورود)، یا تازه است (شماره یک بار با کد تأیید
 * می‌شود و بعد وصل می‌شود).
 */
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!googleConfigured()) return to("/account/login?google=off");

  const cookieStore = await cookies();
  const [savedState, savedNext] = (cookieStore.get(GOOGLE_STATE_COOKIE)?.value ?? "").split("|");
  cookieStore.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/account/google" });

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!code || !savedState || params.get("state") !== savedState) {
    return to("/account/login?google=failed");
  }
  const next = safeNext(savedNext);

  const identity = await exchangeGoogleCode(code).catch(() => null);
  if (!identity) return to("/account/login?google=failed");

  const [linked] = await db
    .select({ id: customers.id, isBlocked: customers.isBlocked })
    .from(customers)
    .where(eq(customers.googleSub, identity.sub))
    .limit(1);

  const current = await getCurrentCustomer();
  if (current) {
    if (linked && linked.id !== current.id) return to("/account/profile?google=taken");
    await db
      .update(customers)
      .set({ googleSub: identity.sub, googleEmail: identity.email, updatedAt: new Date() })
      .where(eq(customers.id, current.id));
    return to("/account/profile?google=linked");
  }

  if (linked) {
    if (linked.isBlocked) return to("/account/login?google=blocked");
    await createCustomerSession(linked.id);
    return to(next);
  }

  await setPendingGoogle(identity);
  return to(`/account/login?google=link&next=${encodeURIComponent(next)}`);
}
