import { auth, requireOwnerPage, signOut } from "@/lib/auth";

export default async function Home() {
  await requireOwnerPage();
  const session = await auth();
  return (
    <main className="px-[max(5vw,16px)] py-12">
      <h1 className="font-display text-4xl tracking-tight">Phase 1 prep tracker</h1>
      <p className="mt-2 text-mut">Signed in as {session?.user?.name ?? "you"}. The tracker lands here next.</p>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      >
        <button className="mt-4 text-sm text-mut underline">Sign out</button>
      </form>
    </main>
  );
}
