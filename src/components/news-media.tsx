import type { NewsPost } from "@/lib/news-types";

export function NewsMedia({ post, admin = false }: { post: NewsPost; admin?: boolean }) {
  if (!post.mediaType) return null;
  const url = `/api/${admin ? "admin/" : ""}actualites/${post.id}/media`;
  return <div className="news-media">
    {post.mediaType === "image/webp"
      ? <img src={url} alt={post.mediaAlt} loading="lazy" decoding="async"/>
      : <video controls playsInline preload="none" aria-label={post.mediaAlt || post.title}><source src={url} type={post.mediaType}/></video>}
  </div>;
}
