import Image from "next/image";
import { AdminWorkspace } from "@/components/admin-workspace";
import { current } from "@/lib/auth";
import { approvedPhoto } from "@/lib/home-media";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await current();
  if (user) {
    return <AdminWorkspace role={user.role} email={user.email}>{children}</AdminWorkspace>;
  }

  const photo = approvedPhoto("hero-retrait");

  return (
    <div className="admin-auth-area">
      {photo && (
        <div className="admin-auth-visual" aria-hidden="true">
          <Image src={photo} alt="" fill sizes="(min-width: 961px) 45vw, 1px" />
        </div>
      )}
      <div className="admin-auth-pane">{children}</div>
    </div>
  );
}
