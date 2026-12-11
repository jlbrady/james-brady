import { band, wrap } from "@/components/layout";
import { ELSEWHERE } from "@/lib/site/profile";

export function SiteFooter() {
  return (
    <footer className={band}>
      <div className={`${wrap} flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm text-mut`}>
        {ELSEWHERE.map((l) => (
          <a key={l.label} href={l.href} className="text-mut no-underline hover:text-ink hover:underline">
            {l.label}
          </a>
        ))}
      </div>
    </footer>
  );
}
