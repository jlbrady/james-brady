import NextAuth, { type Session } from "next-auth";
import GitHub from "next-auth/providers/github";
import { redirect } from "next/navigation";

declare module "next-auth" {
  interface Session {
    githubId?: string;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    githubId?: string;
  }
}

function allowedId(): string {
  const id = process.env.AUTH_GITHUB_ALLOWED_ID?.trim();
  if (!id) throw new Error("AUTH_GITHUB_ALLOWED_ID is not set");
  return id;
}

/** The only person who may use the site: one allowlisted GitHub account, by numeric id. */
export function isOwner(session: Session | null): boolean {
  return !!session?.githubId && session.githubId === allowedId();
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  callbacks: {
    // Refuse every GitHub account but the allowlisted one, before a session exists.
    signIn({ account }) {
      return account?.provider === "github" && account.providerAccountId === allowedId();
    },
    jwt({ token, account }) {
      if (account?.provider === "github") token.githubId = account.providerAccountId;
      return token;
    },
    session({ session, token }) {
      session.githubId = token.githubId;
      return session;
    },
    // Used by proxy.ts: signed-out visitors are sent to the sign-in page.
    authorized({ auth }) {
      return isOwner(auth);
    },
  },
});

/** For pages: send anyone who is not the owner to sign in. */
export async function requireOwnerPage(): Promise<void> {
  if (!isOwner(await auth())) redirect("/api/auth/signin");
}

/** For server actions: they are public POST endpoints, so check again. */
export async function requireOwner(): Promise<void> {
  if (!isOwner(await auth())) throw new Error("Not signed in");
}
