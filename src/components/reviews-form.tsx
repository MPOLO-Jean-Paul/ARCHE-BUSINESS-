"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ratingLabels, ratings, type Rating } from "@/lib/review-types";
import { RatingStar } from "./ui/icons";

export function ReviewsForm() {
  const attempt = useRef<{ payload: string; key: string } | null>(null);
  const lock = useRef(false);
  const [rating, setRating] = useState<Rating>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  if (done) return <p className="card" role="status">Votre avis a été enregistré. L’équipe le relira avant publication.</p>;
  return <form className="card review-form" onSubmit={async event => {
    event.preventDefault();
    if (lock.current || !rating) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const values = { ...Object.fromEntries(new FormData(event.currentTarget)), rating };
      const payload = JSON.stringify(values);
      if (attempt.current?.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
      const response = await fetch("/api/temoignages", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, requestKey: attempt.current.key }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) throw Error(typeof result?.error === "string" ? result.error : "L’enregistrement de votre avis n’a pas pu être confirmé. Réessayez.");
      setDone(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Connexion interrompue.");
    } finally { lock.current = false; setBusy(false); }
  }}>
    <h3>Donner mon avis</h3>
    <fieldset className="review-rating"><legend>Votre note</legend>
      <div className="review-rating-options">{ratings.map(star => <label key={star} data-filled={!!rating && star <= rating}>
        <input type="radio" name="rating" value={star} required aria-label={`${star} ${star === 1 ? "étoile" : "étoiles"} · ${ratingLabels[star]}`} onChange={() => setRating(star)}/>
        <RatingStar size={23}/>
      </label>)}</div>
      <small aria-live="polite">{rating ? `${rating} sur 5 · ${ratingLabels[rating]}` : "Choisissez de 1 à 5 étoiles."}</small>
    </fieldset>
    <label>Nom affiché<input name="displayName" minLength={2} maxLength={80} required placeholder="Prénom ou pseudonyme"/></label>
    <label>Votre expérience<textarea rows={4} name="comment" minLength={10} maxLength={1200} required/></label>
    <small>Évitez les adresses, numéros et références de commande.</small>
    <label className="partner-trap" aria-hidden="true">Ne pas remplir<input name="websiteCheck" tabIndex={-1} autoComplete="off"/></label>
    <label className="partner-consent"><input name="consent" type="checkbox" required value="yes"/>
      <span>J’autorise la publication de mon avis et de mon nom affiché. <Link href="/confidentialite">Notice de confidentialité</Link></span></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="btn primary" disabled={busy} aria-busy={busy}>{busy ? "Envoi en cours…" : "Envoyer mon avis"}</button>
  </form>;
}
