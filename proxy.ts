// Everything is private: signed-out requests go to the GitHub sign-in page.
// The `authorized` callback in lib/auth.ts decides. Auth routes and static assets are exempt.
export { auth as proxy } from "@/lib/auth";

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
