"use client";

import { ratings, ratingLabels, type Review } from "@/lib/review-types";
import { adminDate } from "@/lib/admin-display";
import { AdminFeedback, useAdminSave } from "./admin-save";
import { ReviewStars } from "./review-stars";

function ReviewRecord({ review }: { review: Review }) {
  const { busy, feedback, save } = useAdminSave("/api/admin/temoignages");
  const state = { pending: "À modérer", published: "Publié", hidden: "Non publié" }[review.status];
  return <article className="admin-panel communication-stack">
    <div className="admin-panel-heading"><div><h2>{review.displayName}</h2><p>{adminDate(review.createdAt)} · {state}</p></div><ReviewStars rating={review.rating}/></div>
    <strong>{review.rating} sur 5 · {ratingLabels[review.rating]}</strong>
    <p className="news-description">{review.comment}</p>
    <div className="admin-editor-actions">
      {review.status !== "published" && <button type="button" className="btn primary" disabled={busy}
        onClick={() => save({ id: review.id, action: "publish" }, "Témoignage publié.")}>Publier le témoignage</button>}
      {review.status !== "hidden" && <button type="button" className="btn secondary" disabled={busy}
        onClick={() => save({ id: review.id, action: "hide" }, "Avis gardé privé.")}>Garder privé</button>}
      <button type="button" className="btn secondary admin-delete-button" disabled={busy} onClick={() => {
        if (confirm("Supprimer définitivement cet avis ?")) return save({ id: review.id, action: "delete" }, "Avis supprimé.");
      }}>Supprimer</button><AdminFeedback feedback={feedback}/>
    </div>
  </article>;
}

export function ReviewsAdmin({ entries, distribution }: { entries: Review[]; distribution: { rating: number; total: number; pending: number }[] }) {
  return <div className="communication-stack">
    <section className="admin-panel"><h2>Signification et répartition des notes</h2>
      <dl className="mail-stats">{ratings.map(rating => {
        const count = distribution.find(row => row.rating === rating);
        return <div key={rating}><dt>{rating} sur 5 · {ratingLabels[rating]}</dt><dd>{count?.total ?? 0}</dd><small>{count?.pending ?? 0} à modérer</small></div>;
      })}</dl>
    </section>
    {entries.length ? entries.map(review => <ReviewRecord key={review.id} review={review}/>) : <p>Aucun avis reçu.</p>}
  </div>;
}
