"use client";

import { useState } from "react";
import type { Filter } from "@/lib/admin-query";

export function QuoteExport({ filters }: { filters: Filter }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  return <details className="admin-panel">
    <summary>Exporter CSV</summary>
    <form className="formgrid" onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      const form = event.currentTarget;
      const otp = new FormData(form).get("otp");
      setBusy(true);
      setMessage("");
      setFailed(false);
      try {
        const response = await fetch("/api/admin/export", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ otp, filters }),
        });
        if (!response.ok) throw Error((await response.json()).error);
        const url = URL.createObjectURL(await response.blob());
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "arche-devis.csv";
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        form.reset();
        setMessage("Fichier préparé.");
      } catch (error) {
        setFailed(true);
        setMessage(error instanceof Error ? error.message : "Export indisponible.");
      } finally {
        setBusy(false);
      }
    }}>
      <label className="wide">Nouveau code de sécurité<input name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></label>
      <button className="btn primary wide" disabled={busy}>Confirmer l’export</button>
      {message && <p className={failed ? "error wide" : "hint wide"} role={failed ? "alert" : "status"}>{message}</p>}
    </form>
  </details>;
}
