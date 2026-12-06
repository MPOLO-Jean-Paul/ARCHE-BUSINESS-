import { ratingLabels, ratings, type Rating } from "@/lib/review-types";
import { RatingStar } from "./ui/icons";

export function ReviewStars({ rating }: { rating: Rating }) {
  return <span className="review-stars" role="img" aria-label={`${rating} sur 5 · ${ratingLabels[rating]}`}>
    {ratings.map(star => <span key={star} data-filled={star <= rating}><RatingStar size={19}/></span>)}
  </span>;
}
