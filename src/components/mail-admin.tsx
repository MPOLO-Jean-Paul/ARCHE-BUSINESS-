"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { mailKindLabels, type MailTemplate } from "@/lib/mail-types";
import { AdminFeedback, useAdminSave } from "./admin-save";
import { Mail, Send } from "./ui/icons";

export function MailReply({ id, target, subject }: { id: string; target: "quote" | "partner"; subject: string }) {
  const { busy, feedback, save } = useAdminSave("/api/admin/courrier", "POST");
  const attempt = useRef<{ payload: string; key: string } | null>(null);
  return <details className="mail-reply">
    <summary><Mail size={18}/> Répondre par e-mail</summary>
    <form className="formgrid" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = Object.fromEntries(new FormData(form));
      const payload = JSON.stringify(values);
      if (attempt.current?.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
      const result = await save({ ...values, action: "reply", id, target, requestKey: attempt.current.key }, "Réponse ajoutée à la file d’envoi.");
      if (result?.ok) { form.reset(); attempt.current = null; }
    }}>
      <label className="wide">Sujet<input name="subject" required maxLength={160} defaultValue={subject}/></label>
      <label className="wide">Message<textarea name="body" required rows={4} maxLength={3000}/></label>
      <div className="wide admin-editor-actions"><button className="btn primary" disabled={busy}><Send size={17}/> Envoyer la réponse</button><AdminFeedback feedback={feedback}/></div>
    </form>
  </details>;
}

function TemplateForm({ template }: { template: MailTemplate }) {
  const { busy, feedback, save } = useAdminSave("/api/admin/courrier", "POST");
  return <form className="admin-panel formgrid" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    return save({ action: "template", kind: template.kind, enabled: form.has("enabled"), subject: form.get("subject"), body: form.get("body") }, "Modèle enregistré.");
  }}>
    <h2 className="wide admin-subheading">{mailKindLabels[template.kind]}</h2>
    <label className="wide partner-consent"><input name="enabled" type="checkbox" defaultChecked={template.enabled}/> Envoyer un accusé de réception automatique</label>
    <label className="wide">Sujet de l’e-mail<input name="subject" required maxLength={160} defaultValue={template.subject}/></label>
    <label className="wide">Texte de l’e-mail<textarea name="body" rows={4} required maxLength={3000} defaultValue={template.body}/></label>
    <div className="wide admin-editor-actions"><button className="btn primary" disabled={busy}>Enregistrer le modèle</button><AdminFeedback feedback={feedback}/></div>
  </form>;
}

export function MailAdmin({ templates, ready, testReady, alerts, subscribers, totals }: {
  templates: MailTemplate[]; ready: boolean; testReady: boolean; alerts: boolean; subscribers: number; totals: Record<string, number>;
}) {
  const router = useRouter();
  const { busy, feedback, save } = useAdminSave("/api/admin/courrier", "POST");
  const labels = { pending: "En attente", sending: "En cours", sent: "Envoyés", failed: "En échec", review: "Envoi à vérifier", cancelled: "Annulés" };
  return <div className="communication-stack">
    <section className="admin-panel communication-stack" aria-labelledby="envois">
      <div><h2 id="envois" className="admin-subheading">File d’envoi</h2><p>{ready ? "Envoi par e-mail disponible." : "L’envoi des demandes attend l’ouverture de la collecte et la configuration de la messagerie."}</p><p className="hint">{alerts ? "Alertes administratives configurées." : "Aucun destinataire d’alerte administrative configuré."}</p></div>
      <dl className="mail-stats">{Object.entries(labels).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{totals[key] ?? 0}</dd></div>)}<div><dt>Abonnés confirmés</dt><dd>{subscribers}</dd></div></dl>
      <div className="admin-editor-actions">
        <button className="btn primary" type="button" disabled={busy || !ready} onClick={() => save({ action: "process" }, "Un lot d’envois a été lancé.")}>Traiter les envois</button>
        <button className="btn secondary" type="button" disabled={busy || !testReady} onClick={() => save({ action: "test" }, "Test accepté par le prestataire. Vérifiez la boîte de l’adresse d’expédition.")}>Envoyer un e-mail de test</button>
        <button className="btn secondary" type="button" onClick={() => router.refresh()}>Actualiser l’état</button>
        <AdminFeedback feedback={feedback}/>
      </div>
    </section>
    <section className="communication-stack" aria-labelledby="modeles"><div><h2 id="modeles">Réponses automatiques</h2><p>Utilisez <code>{"{{reference}}"}</code> pour insérer la référence de la demande.</p></div>
      {templates.map(template => <TemplateForm key={template.kind} template={template}/>)}
    </section>
  </div>;
}

export function WhatsAppReceived({ id, target }: { id: string; target: "quote" | "partner" }) {
  const { busy, feedback, save } = useAdminSave("/api/admin/courrier", "POST");
  return <div className="admin-editor-actions">
    <button className="btn secondary" type="button" disabled={busy}
      onClick={() => save({ action: "whatsapp-received", id, target }, "Réception confirmée.")}>Marquer reçu sur WhatsApp</button>
    <AdminFeedback feedback={feedback}/>
  </div>;
}
