import "../admin-refinement.css";
import "../admin-polish.css";
import "../content-editor.css";
import Image from "next/image";
import { AdminWorkspace } from "@/components/admin-workspace";
import { publicOrigin } from "@/lib/seo";
import { current } from "@/lib/auth";
import { mediaAt, siteImages } from "@/lib/site-media";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await current();
  if (user) {
    return <AdminWorkspace publicSite={publicOrigin() ?? "/"} role={user.role} email={user.email} mfa={user.mfa}>{children}</AdminWorkspace>;
  }

  const photo = mediaAt(await siteImages(), "connexion");

  return (
    <div className="admin-auth-area">
      {photo && (
        <div className="admin-auth-visual" aria-hidden="true">
          <Image src={photo.src} alt="" unoptimized={photo.uploaded} fill sizes="(min-width: 961px) 45vw, 1px" />
        </div>
      )}
      <div className="admin-auth-pane">{children}</div>
    </div>
  );
}
