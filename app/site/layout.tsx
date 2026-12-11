import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

// The public site never calls auth() or the database: fail the build if a page turns dynamic.
export const dynamic = "error";

const description = "Software engineer focused on full stack systems and the tooling around them.";

// Overrides the tracker's title from app/layout.tsx for everything under app/site/.
// Kept out of search engines on purpose, like the tracker: robots.txt disallows everything too.
export const metadata: Metadata = {
  metadataBase: new URL("https://jamesbrady.dev"),
  title: { default: "James Brady", template: "%s · James Brady" },
  description,
  robots: { index: false, follow: false },
  openGraph: { type: "website", siteName: "James Brady", title: "James Brady", description, locale: "en_US" },
};

export default function SiteLayout({ children }: LayoutProps<"/site">) {
  return (
    <>
      <SiteNav />
      {children}
      <SiteFooter />
      {/* Vercel Web Analytics: cookieless page views for the public site only, not the tracker. */}
      <Analytics />
    </>
  );
}
