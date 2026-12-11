import { Nav } from "@/components/nav";
import { requireOwnerPage } from "@/lib/auth";

/** Every page in this group is the owner's only. proxy.ts also guards them. */
export default async function PrivateLayout({ children }: LayoutProps<"/">) {
  await requireOwnerPage();
  return (
    <>
      <Nav />
      {children}
    </>
  );
}
