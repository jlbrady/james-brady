import type { Metadata } from "next";
import { connection } from "next/server";
import { OneTap } from "@/components/one-tap";
import { band, wrap } from "@/components/layout";

export const metadata: Metadata = { title: "Log a minimum · Phase 1 prep tracker" };

export default async function OneTapPage({ params }: PageProps<"/m/[token]">) {
  await connection();
  const { token } = await params;
  return (
    <main className={band}>
      <div className={`${wrap} max-w-[560px]`}>
        <OneTap token={token} />
      </div>
    </main>
  );
}
