"use client";

import { useState } from "react";
import { ImageIcon, Plus, Search, Trash } from "./ui/icons";
import { AdminFeedback, useAdminSave } from "./admin-save";
import type { MediaAsset, MediaPlacement, SiteImageMap } from "@/lib/site-media-types";

type Slot = { key: string; label: string };
type MediaProps = { initialSlot?: string; assets: MediaAsset[]; placements: MediaPlacement[]; slots: Slot[]; images: SiteImageMap; defaults: SiteImageMap };
const endpoint = "/api/admin/media";

function MediaPreview({ src }: { src?: string }) {
  return <div className="admin-media-preview">
    {src ? <img src={src} alt="" loading="lazy" /> : <ImageIcon size={28} />}
  </div>;
}

function PlacementForm({ slot, value, assets, thumbnail, fallback }: { slot: Slot; value: string; assets: MediaAsset[]; thumbnail?: string; fallback?: string }) {
  const { busy, feedback, save } = useAdminSave(endpoint);
  const [selection, setChoice] = useState(value);
  const choice = selection === "hidden" || selection === "default" || assets.some(asset => asset.id === selection) ? selection : value;
  return <form className="admin-editor-grid" onSubmit={async event => {
    event.preventDefault();
    await save({ action: "placement", slot: slot.key, value: choice }, "Emplacement enregistré.");
  }}>
    <MediaPreview src={choice === "hidden" ? undefined : choice === value ? thumbnail : choice === "default" ? fallback : `${endpoint}/${choice}`} />
    <div className="admin-editor-fields">
      <label>Image affichée
        <select value={choice} onChange={event => setChoice(event.target.value)}>
          <option value="default">Visuel d’origine (si disponible)</option>
          <option value="hidden">Aucune image</option>
          <optgroup label="Médiathèque">{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</optgroup>
        </select>
      </label>
      <div className="admin-editor-actions">
        <button className="btn primary" disabled={busy || choice === value} aria-busy={busy}>Enregistrer l’emplacement</button>
        <AdminFeedback feedback={feedback} />
      </div>
    </div>
  </form>;
}

function MediaRecord({ asset, usedBy }: { asset: MediaAsset; usedBy: string[] }) {
  const { busy, feedback, save } = useAdminSave(endpoint);
  return <details className="admin-media-record">
    <summary><MediaPreview src={`${endpoint}/${asset.id}`} /><span><strong>{asset.name}</strong><small>{usedBy.length ? usedBy.join(" · ") : "Non utilisée"}</small></span></summary>
    <form className="formgrid" onSubmit={async event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      await save({ action: "edit", id: asset.id, ...fields }, "Image mise à jour.");
    }}>
      <label>Nom de l’image<input name="name" required maxLength={120} defaultValue={asset.name} /></label>
      <label>Texte alternatif<input name="alt" maxLength={180} defaultValue={asset.alt} /></label>
      <div className="wide admin-editor-actions">
        <button className="btn primary" disabled={busy}>Enregistrer</button>
        <button type="button" className="btn secondary admin-delete-button" disabled={busy} onClick={async () => {
          const message = usedBy.length ? `Supprimer « ${asset.name} » et la retirer de tous ses emplacements ?` : `Supprimer « ${asset.name} » de la médiathèque ?`;
          if (window.confirm(message)) await save({ action: "delete", id: asset.id }, "Image supprimée.");
        }}><Trash size={17} /> Supprimer</button>
        <AdminFeedback feedback={feedback} />
      </div>
    </form>
  </details>;
}

export function AdminMedia({ initialSlot, assets, placements, slots, images, defaults }: MediaProps) {
  const [selected, setSelected] = useState(initialSlot ?? slots[0].key);
  const [search, setSearch] = useState("");
  const { busy, feedback, save } = useAdminSave(endpoint);
  const slot = slots.find(item => item.key === selected) ?? slots[0];
  const current = placements.find(placement => placement.slot === slot.key);
  const value = current?.mode === "hidden" ? "hidden" : current?.mediaId ?? "default";
  const matches = assets.filter(asset => asset.name.toLocaleLowerCase("fr").includes(search.trim().toLocaleLowerCase("fr")));
  return <div className="admin-content-grid">
    <section className="admin-panel" aria-labelledby="media-placement-title">
      <div className="admin-panel-heading"><div><h2 id="media-placement-title">Emplacements du site</h2><p>Choisissez le visuel affiché dans chaque partie de la vitrine.</p></div><ImageIcon size={21} /></div>
      <label>Emplacement
        <select value={slot.key} onChange={event => setSelected(event.target.value)}>
          {slots.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
        </select>
      </label>
      <PlacementForm key={slot.key} slot={slot} value={value} assets={assets} thumbnail={images[slot.key]?.src} fallback={defaults[slot.key]?.src} />
    </section>
    <section className="admin-panel" aria-labelledby="media-upload-title">
      <div className="admin-panel-heading"><div><h2 id="media-upload-title">Ajouter une image</h2><p>Fichiers fixes JPEG, PNG ou WebP, jusqu’à 5 Mo.</p></div><Plus size={21} /></div>
      <form className="formgrid" onSubmit={async event => {
        event.preventDefault();
        const form = event.currentTarget;
        if (await save(new FormData(form), "Image ajoutée. Vous pouvez maintenant l’affecter à un emplacement.")) form.reset();
      }}>
        <label className="wide">Fichier image<input type="file" name="image" required accept="image/jpeg,image/png,image/webp" /></label>
        <label>Nom de l’image<input name="name" required maxLength={120} /></label>
        <label>Texte alternatif<input name="alt" maxLength={180} placeholder="Décrivez ce que montre l’image" /></label>
        <div className="wide admin-editor-actions"><button className="btn primary" disabled={busy} aria-busy={busy}><Plus size={17} /> Ajouter à la médiathèque</button><AdminFeedback feedback={feedback} /></div>
      </form>
    </section>
    <section className="admin-panel admin-library" aria-labelledby="media-library-title">
      <div className="admin-panel-heading"><div><h2 id="media-library-title">Médiathèque</h2><p>{assets.length} image{assets.length === 1 ? "" : "s"}</p></div><ImageIcon size={21} /></div>
      {assets.length > 0 && <label className="admin-search-field"><Search size={18} /><input type="search" value={search} onChange={event => setSearch(event.target.value)} aria-label="Rechercher une image" placeholder="Rechercher une image" /></label>}
      {matches.length ? matches.map(asset => <MediaRecord key={asset.id} asset={asset} usedBy={slots.filter(item => placements.some(placement => placement.slot === item.key && placement.mediaId === asset.id)).map(item => item.label)} />)
        : <p className="hint">{assets.length ? "Aucune image ne correspond à votre recherche." : "Ajoutez votre première image pour personnaliser le site."}</p>}
    </section>
  </div>;
}
