// Everything is private except: auth routes, the cron tick (checks CRON_SECRET itself),
// one-tap email links /m/* (the signed token is the authorisation) and the public page /u/*.
// The `authorized` callback in lib/auth.ts decides the rest.
export { auth as proxy } from "@/lib/auth";

export const config = {
  matcher: ["/((?!api/auth|api/cron/|m/|u/|_next/static|_next/image|favicon.ico).*)"],
};
