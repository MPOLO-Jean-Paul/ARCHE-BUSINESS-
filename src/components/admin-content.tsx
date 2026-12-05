"use client";

import { useState } from "react";
import { AdminFeedback, useAdminSave } from "./admin-save";
import { Plus, Trash } from "./ui/icons";
import type { WebsiteContent } from "@/lib/site-content-types";

export function AdminContent({ content, revision }: { content: WebsiteContent; revision: string | null }) {
  const { busy, feedback, save } = useAdminSave("/api/admin/contenu");
  const [version, setVersion] = useState(revision);
  const [faq, setFaq] = useState(content.faq);
  const [phones, setPhones] = useState(content.phones);

  return <form className="admin-content-grid" onSubmit={async event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const result = await save({ revision: version, content: {
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      phones: phones.filter(number => number.trim()),
      faq,
    } }, "Les modifications sont publiées.");
    if (result?.revision) setVersion(result.revision);
  }}>
    <section className="admin-panel formgrid" aria-labelledby="content-home">
      <h2 className="admin-subheading wide" id="content-home">Accueil et pied de page</h2>
      <label>Titre principal<input name="heroTitle" maxLength={50} required defaultValue={content.heroTitle} /></label>
      <label>Suite du titre<input name="heroAccent" maxLength={50} required defaultValue={content.heroAccent} /></label>
      <label className="wide">Introduction de l’accueil<textarea name="heroDescription" rows={3} maxLength={550} required defaultValue={content.heroDescription} /></label>
      <label className="wide">Titre du pied de page<input name="footerTitle" maxLength={100} required defaultValue={content.footerTitle} /></label>
      <label className="wide">Texte du pied de page<textarea name="footerDescription" rows={2} maxLength={400} defaultValue={content.footerDescription} /></label>
    </section>
    <section className="admin-panel formgrid" aria-labelledby="content-about">
      <h2 className="admin-subheading wide" id="content-about">À propos</h2>
      <label className="wide">Présentation<textarea name="aboutDescription" rows={3} maxLength={600} required defaultValue={content.aboutDescription} /></label>
      <label className="wide">Mission<textarea name="mission" rows={3} maxLength={1200} required defaultValue={content.mission} /></label>
      <label className="wide">Précisions sur la mission<textarea name="missionDetail" rows={3} maxLength={1600} defaultValue={content.missionDetail} /></label>
    </section>
    <section className="admin-panel formgrid" aria-labelledby="content-contact">
      <h2 className="admin-subheading wide" id="content-contact">Contact et localisation</h2>
      <label className="wide">Introduction de la page Contact<textarea name="contactDescription" maxLength={500} rows={2} defaultValue={content.contactDescription} /></label>
      <label className="wide">Adresse publique<input name="address" maxLength={250} required defaultValue={content.address} /></label>
      <label className="wide">Jours et horaires de service<input name="hours" maxLength={160} defaultValue={content.hours} /></label>
      <label>Latitude<input type="number" step="any" min={-90} max={90} name="latitude" required defaultValue={content.latitude} /></label>
      <label>Longitude<input type="number" step="any" min={-180} max={180} name="longitude" required defaultValue={content.longitude} /></label>
      <div className="wide admin-editor-fields">
        <h3>Numéros publics</h3><p className="hint">Ces numéros servent pour les appels et les liens WhatsApp. Saisissez l’indicatif international.</p>
        {phones.map((phone, index) => <div className="admin-inline-field" key={index}>
          <label>Numéro {index + 1}<input type="tel" value={phone} placeholder="+243 …" maxLength={25} onChange={event => setPhones(phones.map((value, i) => i === index ? event.target.value : value))} /></label>
          <button className="icon-btn admin-delete-button" type="button" aria-label={`Retirer le numéro ${index + 1}`} onClick={() => setPhones(phones.filter((_, i) => i !== index))}><Trash size={18} /></button>
        </div>)}
        <button className="btn secondary" type="button" disabled={phones.length >= 8} onClick={() => setPhones([...phones, ""])}><Plus size={17} /> Ajouter un numéro</button>
      </div>
    </section>
    <section className="admin-panel admin-editor-fields" aria-labelledby="content-faq">
      <h2 className="admin-subheading" id="content-faq">Questions fréquentes</h2>
      {faq.map((item, index) => <fieldset className="admin-faq-item" key={item.id}>
        <legend>Question {index + 1}</legend>
        <label>Question<input value={item.question} required maxLength={180} onChange={event => setFaq(faq.map(entry => entry.id === item.id ? { ...entry, question: event.target.value } : entry))} /></label>
        <label>Réponse<textarea rows={2} value={item.answer} required maxLength={1600} onChange={event => setFaq(faq.map(entry => entry.id === item.id ? { ...entry, answer: event.target.value } : entry))} /></label>
        <button className="btn secondary admin-delete-button" type="button" onClick={() => setFaq(faq.filter(entry => entry.id !== item.id))}><Trash size={17} /> Retirer cette question</button>
      </fieldset>)}
      <button className="btn secondary" type="button" disabled={faq.length >= 15} onClick={() => setFaq([...faq, { id: crypto.randomUUID(), question: "", answer: "" }])}><Plus size={17} /> Ajouter une question</button>
    </section>
    <div className="admin-content-footer admin-editor-actions"><button className="btn primary" disabled={busy} aria-busy={busy}>Publier sur le site</button><AdminFeedback feedback={feedback} /></div>
  </form>;
}
