"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function newTotpSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let value = 0, bits = 0, secret = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      secret += alphabet[(value >> bits) & 31];
    }
  }
  return secret;
}

type Reply = { ok?: boolean; code?: string; error?: string };
async function submitMfa(data: object): Promise<Reply> {
  const response = await fetch("/api/admin/mfa", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  const result: Reply = await response.json();
  if (!response.ok || !result.ok) throw Error(result.error ?? "Opération refusée.");
  return result;
}

export function AgentMfaEnrollment() {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <form className="admin-panel formgrid" onSubmit={async event => {
    event.preventDefault();
    if (busy || !secret) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await submitMfa({ action: "enroll", ...fields, secret });
      setSecret("");
      router.replace("/admin?mfa=active");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connexion interrompue.");
    } finally {
      setBusy(false);
    }
  }}>
    <h2 className="admin-subheading wide">Activer l’authentification à deux facteurs</h2>
    <p className="hint wide">Demandez un code d’enrôlement à un administrateur. Ajoutez ensuite la clé à votre application TOTP. L’accès aux devis sera disponible à votre prochaine connexion avec un nouveau code.</p>
    <label className="wide">Code d’enrôlement<input name="code" type="password" autoComplete="off" pattern="[A-Fa-f0-9]{64}" required /></label>
    <label className="wide">Mot de passe actuel<input name="password" type="password" autoComplete="current-password" required /></label>
    {secret ? <div className="setup-secret wide"><small>Clé de configuration TOTP</small><code>{secret}</code></div>
      : <button className="btn secondary wide" type="button" onClick={() => setSecret(newTotpSecret())}>Générer ma clé TOTP</button>}
    <label className="wide">Code de votre application<input name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></label>
    <button className="btn primary wide" disabled={busy || !secret}>Activer la double authentification</button>
    {error && <p className="error wide" role="alert">{error}</p>}
  </form>;
}

export function AgentMfaIssuer({ id }: { id: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <details className="admin-panel">
    <summary>Enrôlement ou récupération MFA</summary>
    <form className="formgrid" onSubmit={async event => {
      event.preventDefault();
      if (busy || !window.confirm("L’identité de l’agent a-t-elle été vérifiée par le canal prévu ? Ses sessions et son ancienne clé seront révoquées.")) return;
      const form = event.currentTarget;
      const otp = new FormData(form).get("otp");
      setBusy(true);
      setCode("");
      setError("");
      try {
        const result = await submitMfa({ action: "issue", id, otp });
        setCode(result.code ?? "");
        form.reset();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Connexion interrompue.");
      } finally {
        setBusy(false);
      }
    }}>
      <label className="wide">Nouveau code MFA administrateur<input name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label>
      <button className="btn secondary wide" disabled={busy}>Générer le code à usage unique</button>
      {code && <div className="setup-secret wide" role="status"><small>Valable 24 h. Remettez-le à l’agent par un canal distinct du mot de passe.</small><code>{code}</code></div>}
      {error && <p className="error wide" role="alert">{error}</p>}
    </form>
  </details>;
}
