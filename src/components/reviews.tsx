import type { Review } from "@/lib/review-types";
import { ReviewStars } from "./review-stars";
import { ReviewsForm } from "./reviews-form";

export function Reviews({ reviews, enabled }: { reviews: Review[]; enabled: boolean }) {
  return <section id="temoignages" className="shell section review-section" aria-labelledby="reviews-heading">
    <div className="sectionhead"><div><h2 id="reviews-heading">Témoignages</h2><p>Les retours d’expérience sur les services d’Arche Business.</p></div></div>
    {reviews.length > 0 ? <div className="review-grid">{reviews.map(review => <figure className="card review-card" key={review.id}>
      <ReviewStars rating={review.rating}/><blockquote>{review.comment}</blockquote><figcaption>{review.displayName}</figcaption>
    </figure>)}</div> : <p>Aucun témoignage publié pour le moment.</p>}
    {enabled && <ReviewsForm/>}
  </section>;
}
