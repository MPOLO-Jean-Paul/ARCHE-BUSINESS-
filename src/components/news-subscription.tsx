"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Mail } from "./ui/icons";

type ResponseState = { message: string; error?: boolean };
function useSubscription() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ResponseState>();
  async function submit(data: object, success: string) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setResult(undefined);
    try {
      const response = await fetch("/api/actualites/abonnement", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      const value = await response.json();
      if (!response.ok) throw Error(value.error || "Action indisponible.");
      setResult({ message: success });
      return true;
    } catch (error) {
      setResult({ error: true, message: error instanceof Error ? error.message : "Connexion interrompue." });
      return false;
    } finally { lock.current = false; setBusy(false); }
  }
  return { busy, result, submit };
}

function SubscriptionFeedback({ result }: { result?: ResponseState }) {
  return result && <p className={result.error ? "error" : undefined} role={result.error ? "alert" : "status"}>{result.message}</p>;
}

export function NewsSubscription({ enabled }: { enabled: boolean }) {
  const { busy, result, submit } = useSubscription();
  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const ok = await submit({ ...Object.fromEntries(new FormData(form)), action: "subscribe" }, "Si une confirmation est nécessaire, vous recevrez un lien par e-mail.");
    if (ok) form.reset();
  }
  return <section id="abonnement" className="card news-subscription" aria-labelledby="news-subscription-title">
    <div className="news-subscription-heading"><Mail size={25}/><div><h2 id="news-subscription-title">Recevoir les actualités</h2><p>Abonnez-vous aux annonces d’Arche Business. Vous pourrez vous désabonner depuis chaque e-mail.</p></div></div>
    {enabled ? <form onSubmit={subscribe}>
      <label>Votre e-mail<input name="email" type="email" autoComplete="email" required maxLength={150}/></label>
      <label className="partner-trap" aria-hidden="true">Ne pas remplir<input name="websiteCheck" tabIndex={-1} autoComplete="off"/></label>
      <label className="partner-consent"><input type="checkbox" name="consent" value="yes" required/>
        <span>J’accepte de recevoir les annonces par e-mail. <Link href="/confidentialite">Notice de confidentialité</Link></span></label>
      <button className="btn primary" disabled={busy}>S’abonner</button>
      <SubscriptionFeedback result={result}/>
    </form> : <p className="hint">L’abonnement par e-mail est indisponible pour le moment.</p>}
  </section>;
}

export function SubscriptionAction({ action, token }: { action: "confirm" | "unsubscribe"; token: string }) {
  const { busy, result, submit } = useSubscription();
  const stop = action === "unsubscribe";
  return <section className="card communication-stack">
    <p>{stop ? "Confirmez votre désabonnement des annonces d’Arche Business." : "Confirmez votre adresse pour recevoir les annonces d’Arche Business."}</p>
    {!result || result.error ? <button type="button" className="btn primary" disabled={busy} onClick={() => {
      void submit({ action, token }, stop ? "Le désabonnement est pris en compte." : "Votre abonnement est confirmé.");
    }}>{stop ? "Me désabonner" : "Confirmer mon abonnement"}</button> : <Link className="btn secondary" href="/actualites">Retour aux actualités</Link>}
    <SubscriptionFeedback result={result}/>
  </section>;
}
