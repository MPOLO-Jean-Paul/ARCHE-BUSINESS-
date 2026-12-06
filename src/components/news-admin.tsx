"use client";

import Link from "next/link";
import { useState } from "react";
import { newsMediaMaxBytes, newsPhotoMaxBytes, type NewsPost } from "@/lib/news-types";
import { AdminFeedback, useAdminSave } from "./admin-save";
import { NewsMedia } from "./news-media";

const endpoint = "/api/admin/actualites";

function NewsEditor({ post }: { post?: NewsPost }) {
  const { busy, feedback, save } = useAdminSave(endpoint);
  const [uploadError, setUploadError] = useState("");
  return <form className="admin-panel formgrid" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const result = await save(new FormData(form), post?.publishedAt ? "Actualité publique mise à jour." : "Brouillon enregistré.");
    if (result?.id) {
      if (!post) form.reset();
      else for (const name of ["media", "removeMedia", "authorizedMedia"]) {
        const field = form.elements.namedItem(name);
        if (field instanceof HTMLInputElement) {
          if (field.type === "file") field.value = "";
          else field.checked = false;
        }
      }
    }
  }}>
    <input type="hidden" name="id" value={post?.id ?? ""}/>
    <label className="wide">Titre<input name="title" maxLength={140} required defaultValue={post?.title}/></label>
    <label className="wide">Description<textarea name="description" rows={5} minLength={10} maxLength={6000} required defaultValue={post?.description}/></label>
    {post?.mediaType && <div className="wide"><NewsMedia post={post} admin/></div>}
    <label className="wide">Photo ou vidéo<input name="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
      onChange={event => {
        const file = event.target.files?.[0];
        const max = file?.type.startsWith("image/") ? newsPhotoMaxBytes : newsMediaMaxBytes;
        setUploadError("");
        if (file && file.size > max) { setUploadError(`Fichier trop volumineux. Limite de ${max / 1000000} Mo.`); event.target.value = ""; }
      }}/><small>Photo JPEG, PNG ou WebP jusqu’à 5 Mo. Vidéo MP4 ou WebM jusqu’à 8 Mo.</small></label>
    {uploadError && <p className="wide error" role="alert">{uploadError}</p>}
    <label className="wide">Description du visuel<input name="mediaAlt" maxLength={180} defaultValue={post?.mediaAlt}/></label>
    {post?.mediaType && <label className="wide partner-consent"><input type="checkbox" name="removeMedia"/> Retirer le média</label>}
    {post?.publishedAt && <label className="wide partner-consent"><input type="checkbox" name="authorizedMedia"/> J’autorise la publication du nouveau média choisi</label>}
    <div className="wide admin-editor-actions"><button className="btn primary" disabled={busy}>{post ? "Enregistrer les modifications" : "Enregistrer le brouillon"}</button><AdminFeedback feedback={feedback}/></div>
  </form>;
}

function PublishNews({ post, canNotify }: { post: NewsPost; canNotify: boolean }) {
  const { busy, feedback, save } = useAdminSave(endpoint);
  const [queued, setQueued] = useState<number | null>(null);
  return <div className="communication-stack">
    <form className="admin-panel formgrid" onSubmit={async event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      setQueued(null);
      const result = await save({ id: post.id, action: "publish", authorized: fields.has("authorized"), notify: fields.has("notify") }, "Actualité publiée.");
      if (fields.has("notify") && result?.ok) setQueued(result.queued);
    }}>
      <label className="wide partner-consent"><input name="authorized" type="checkbox" required/> J’autorise la publication du texte et du média</label>
      <label className="wide partner-consent"><input name="notify" type="checkbox" disabled={!canNotify}/> Prévenir les abonnés confirmés par e-mail</label>
      {!canNotify && <small className="wide">L’envoi aux abonnés attend l’ouverture de la collecte et la configuration SMTP.</small>}
      <div className="wide admin-editor-actions">
        <button className="btn primary" disabled={busy}>{post.publishedAt ? "Confirmer la publication" : "Publier l’actualité"}</button>
        {post.publishedAt && <Link className="btn secondary" href={`/actualites/${post.id}`}>Voir sur le site</Link>}
      </div>
      {queued !== null && <small className="wide" role="status">{queued} e-mail{queued === 1 ? "" : "s"} ajouté{queued === 1 ? "" : "s"} à la file d’envoi.</small>}
    </form>
    <div className="admin-editor-actions">
      {post.publishedAt && <button className="btn secondary" type="button" disabled={busy}
        onClick={() => save({ id: post.id, action: "unpublish" }, "Actualité retirée du site.")}>Retirer du site</button>}
      <button className="btn secondary admin-delete-button" type="button" disabled={busy} onClick={() => {
        if (confirm("Supprimer définitivement cette actualité et son média ?")) return save({ id: post.id, action: "delete" }, "Actualité supprimée.");
      }}>Supprimer l’actualité</button>
      <AdminFeedback feedback={feedback}/>
    </div>
  </div>;
}

export function NewsAdmin({ posts, canNotify }: { posts: NewsPost[]; canNotify: boolean }) {
  return <div className="communication-stack">
    <details className="directory-admin-details"><summary>Ajouter une actualité</summary><NewsEditor/></details>
    {posts.length === 0 && <p>Aucune actualité enregistrée.</p>}
    {posts.map(post => <details className="directory-admin-details news-editor" key={post.id}>
      <summary><strong>{post.title}</strong><span className="directory-state" data-published={!!post.publishedAt}>{post.publishedAt ? "Publiée" : "Brouillon"}</span></summary>
      <NewsEditor key={post.updatedAt} post={post}/><PublishNews post={post} canNotify={canNotify}/>
    </details>)}
  </div>;
}
