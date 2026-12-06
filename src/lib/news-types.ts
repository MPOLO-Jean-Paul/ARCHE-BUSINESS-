export type NewsMediaType = "image/webp" | "video/mp4" | "video/webm";
export type NewsPost = {
  id: string; title: string; description: string; mediaType: NewsMediaType | null;
  mediaAlt: string; publishedAt: string | null; updatedAt: string;
};
export const newsMediaMaxBytes = 8_000_000;
export const newsPhotoMaxBytes = 5_000_000;
