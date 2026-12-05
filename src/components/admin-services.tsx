"use client";

import Link from "next/link";
import { useState } from "react";
import { featuredService, serviceCategory, priceLabel, type Service } from "@/lib/catalog";
import { ServiceIcon, serviceIconLabels } from "./ui/service-icon";
import { Archive, ArrowUpRight, Plus, Restore } from "./ui/icons";
import { AdminFeedback, useAdminSave } from "./admin-save";

type AdminService = Service & { active: boolean; position: number };
const endpoint = "/api/admin/prestations";

function ServiceForm({ service, position = 0 }: { service?: AdminService; position?: number }) {
  const { busy, feedback, save } = useAdminSave(endpoint);
  const [unit, setUnit] = useState<Service["unit"]>(service?.unit ?? null);
  return <form className="admin-service-form formgrid" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const result = await save({ action: service ? "edit" : "create", data: {
      ...fields,
      id: service?.id ?? fields.id,
      unit,
      price: fields.price === "" ? null : Number(fields.price),
      minimum: unit !== "kg" || fields.minimum === "" ? null : Number(fields.minimum),
      featured: fields.featured === "on",
      position: Number(fields.position),
      icon: fields.icon || null,
    } }, service ? "Prestation actualisée." : "Prestation ajoutée au catalogue.");
    if (result && !service) {
      form.reset();
      setUnit(null);
    }
  }}>
    <label>Nom<input name="name" required maxLength={100} defaultValue={service?.name} /></label>
    {!service && <label>Identifiant dans l’adresse web<input name="id" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={50} placeholder="ex. fret-terrestre" /></label>}
    <label>Délai<input name="delay" required maxLength={100} defaultValue={service?.delay} /></label>
    <label>Tarif USD<input name="price" type="number" min={0} max={1000000} step=".01" defaultValue={service?.price ?? ""} placeholder="Sur demande" /></label>
    <label>Unité
      <select name="unit" value={unit ?? ""} onChange={event => setUnit((event.target.value || null) as Service["unit"])}>
        <option value="">À confirmer</option><option value="kg">Kilogramme</option><option value="piece">Pièce</option><option value="cbm">Mètre cube (CBM)</option>
      </select>
    </label>
    {unit === "kg" && <label>Poids minimum en kg<input name="minimum" type="number" min=".01" max={1000000} step=".01" defaultValue={service?.minimum ?? ""} /></label>}
    <label>Catégorie
      <select name="category" defaultValue={service ? serviceCategory(service) : "other"}>
        <option value="air">Fret aérien</option><option value="sea">Maritime</option><option value="other">Spécialisées</option>
      </select>
    </label>
    <label>Pictogramme
      <select name="icon" defaultValue={service?.icon ?? ""}>
        <option value="">Pictogramme d’origine</option>
        {Object.entries(serviceIconLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
    <label>Ordre au catalogue<input name="position" type="number" min={0} max={10000} step={1} required defaultValue={service?.position ?? position} /></label>
    <label className="wide">Description<textarea name="description" rows={3} maxLength={500} defaultValue={service?.description} /></label>
    <label className="check wide"><input name="featured" type="checkbox" defaultChecked={service ? featuredService(service) : false} /> Mettre en avant sur l’accueil</label>
    <div className="wide admin-editor-actions">
      <button className="btn primary" disabled={busy} aria-busy={busy}>{service ? "Enregistrer la prestation" : "Ajouter la prestation"}</button>
      {service && <Link className="btn secondary" href={{ pathname: "/admin/medias", query: { emplacement: `service-${service.id}` } }}>Gérer son visuel <ArrowUpRight size={16} /></Link>}
      <AdminFeedback feedback={feedback} />
    </div>
  </form>;
}

function ServiceRecord({ service }: { service: AdminService }) {
  const { busy, feedback, save } = useAdminSave(endpoint);
  return <details className="admin-service-edit">
    <summary><ServiceIcon service={service} size={20}/><div><strong>{service.name}</strong><small>{service.active ? service.delay : "Archivée"}</small></div><span>{priceLabel(service)}</span></summary>
    <ServiceForm service={service} />
    <div className="admin-editor-actions admin-service-status">
      <button type="button" className={`btn secondary${service.active ? " admin-delete-button" : ""}`} disabled={busy} onClick={async () => {
        if (service.active && !window.confirm(`Retirer « ${service.name} » du catalogue public et conserver ses anciens devis ?`)) return;
        await save({ action: service.active ? "archive" : "restore", data: service.id }, service.active ? "Prestation archivée." : "Prestation restaurée.");
      }}>{service.active ? <><Archive size={17} /> Retirer du catalogue</> : <><Restore size={17} /> Restaurer dans le catalogue</>}</button>
      <AdminFeedback feedback={feedback} />
    </div>
  </details>;
}

export function AdminServices({ services }: { services: AdminService[] }) {
  const active = services.filter(service => service.active);
  const archived = services.filter(service => !service.active);
  return <>
    <details className="admin-panel admin-new-service">
      <summary><Plus size={20} /> Nouvelle prestation</summary>
      <ServiceForm position={Math.min(10000, Math.max(-1, ...services.map(service => service.position)) + 1)} />
    </details>
    <p className="admin-results-heading">{active.length} prestations actives</p>
    <div className="admin-service-list">{active.map(service => <ServiceRecord key={service.id} service={service} />)}</div>
    {!!archived.length && <section className="admin-archived-services">
      <h2 className="admin-subheading">Archives ({archived.length})</h2>
      <div className="admin-service-list">{archived.map(service => <ServiceRecord key={service.id} service={service} />)}</div>
    </section>}
  </>;
}
