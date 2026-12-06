import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { NewsMedia } from "@/components/news-media";
import { adminDate } from "@/lib/admin-display";
import { publishedNews } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
type Params = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Params) {
  const [post] = await publishedNews((await params).id);
  return post ? pageMetadata(post.title, post.description.slice(0, 155), `/actualites/${post.id}`) : { title: "Actualité introuvable", robots: { index: false, follow: false } };
}
export default async function Page({ params }: Params) {
  const [post] = await publishedNews((await params).id);
  if (!post) notFound();
  return <>
    <PageHeading title={post.title} crumbs={[{ href: "/actualites", label: "Actualités" }, { label: post.title }]}/>
    <article className="shell section narrow arche-page-body communication-stack">
      <time dateTime={post.publishedAt!}>{adminDate(post.publishedAt)}</time>
      <NewsMedia post={post}/>
      <p className="news-description">{post.description}</p>
    </article>
  </>;
}
