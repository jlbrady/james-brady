"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { redeemOneTapLink, type OneTapResult } from "@/app/m/[token]/actions";
import { longDate } from "@/lib/domain/dates";

const COPY: Record<OneTapResult["status"], string> = {
  logged: "Logged as a 25-minute minimum. That counts.",
  already_logged: "That day was already logged, so nothing changed. Nice.",
  used: "This link has already been used. Your day is logged.",
  expired: "This link ran out at midnight. You can still log any day in the tracker.",
  bad: "This link does not look right. You can log the day in the tracker instead.",
};

/** Runs the link from the browser, so link scanners that do not run scripts cannot use it up. */
export function OneTap({ token }: { token: string }) {
  const [result, setResult] = useState<OneTapResult | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    redeemOneTapLink(token)
      .then(setResult)
      .catch(() => setResult({ status: "bad" }));
  }, [token]);

  return (
    <div className="card">
      <h1 className="mb-3 font-display text-[28px] leading-tight tracking-tight">
        {result && "day" in result ? longDate(result.day) : "Log a minimum"}
      </h1>
      <p className="mb-4 text-lg" aria-live="polite">
        {result ? COPY[result.status] : "Logging…"}
      </p>
      <Link href="/" className="btn on-min inline-flex items-center no-underline">
        Open the tracker
      </Link>
    </div>
  );
}
