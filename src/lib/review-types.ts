export const ratings = [1, 2, 3, 4, 5] as const;
export type Rating = (typeof ratings)[number];
export const ratingLabels: Record<Rating, string> = {
  1: "Très insatisfait", 2: "Insatisfait", 3: "Mitigé", 4: "Satisfait", 5: "Très satisfait",
};
export type Review = {
  id: string; displayName: string; rating: Rating; comment: string;
  status: "pending" | "published" | "hidden"; createdAt: string;
};
