import { current } from "@/lib/auth";
import { newsMedia } from "@/lib/news";

type Params = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Params) {
  const user = await current();
  if (user?.role !== "admin" || !user.mfa) return new Response(null, { status: 404 });
  try { return await newsMedia(request, (await params).id, true); }
  catch { return new Response(null, { status: 503 }); }
}
export const HEAD = GET;
