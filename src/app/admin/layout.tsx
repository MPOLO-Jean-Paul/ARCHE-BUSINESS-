import {current} from "@/lib/auth";
import {AdminWorkspace} from "@/components/admin-workspace";
export const dynamic="force-dynamic";
export default async function Layout({children}:{children:React.ReactNode}){const u=await current();return u?<AdminWorkspace role={u.role} email={u.email}>{children}</AdminWorkspace>:<div className="admin-auth-area">{children}</div>;}
