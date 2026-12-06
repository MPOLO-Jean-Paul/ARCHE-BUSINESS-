import { newsMedia } from "@/lib/news";
import { missingSiteTable } from "@/lib/site-media";

type Params = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Params) {
  try { return await newsMedia(request, (await params).id); }
  catch (error) { return new Response(null, { status: missingSiteTable(error) ? 404 : 503 }); }
}
export const HEAD = GET;
