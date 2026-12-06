import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { NewsMedia } from "@/components/news-media";
import { NewsSubscription } from "@/components/news-subscription";
import { ArrowRight } from "@/components/ui/icons";
import { adminDate } from "@/lib/admin-display";
import { mailAvailable } from "@/lib/mail";
import { publishedNews } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("Actualités", "Les dernières annonces et publications d’Arche Business.", "/actualites");
export default async function Page() {
  const posts = await publishedNews();
  return <>
    <PageHeading title="Actualités" text="Retrouvez les annonces et publications d’Arche Business." crumbs={[{ label: "Actualités" }]}/>
    <div className="shell section arche-page-body communication-stack">
      <div className="news-grid">
        {posts.length === 0 && <p>Aucune actualité n’a encore été publiée.</p>}
        {posts.map(post => <article className="card news-card" key={post.id}>
          <NewsMedia post={post}/>
          <div className="news-card-copy"><time dateTime={post.publishedAt!}>{adminDate(post.publishedAt)}</time>
            <h2><Link href={`/actualites/${post.id}`}>{post.title}</Link></h2>
            <p>{post.description.length > 240 ? `${post.description.slice(0, 240)}…` : post.description}</p>
            <Link className="textlink" href={`/actualites/${post.id}`} aria-label={`Lire ${post.title}`}>Lire l’actualité <ArrowRight size={17}/></Link>
          </div>
        </article>)}
      </div>
      <NewsSubscription enabled={mailAvailable()}/>
    </div>
  </>;
}
