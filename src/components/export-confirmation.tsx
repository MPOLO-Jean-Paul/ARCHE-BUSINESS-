"use client";
import {useState,useRef} from "react";
import {Download} from "./ui/icons";
export function ExportConfirmation({query}:{query:string}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),lock=useRef(false);
 const [busy,B]=useState(false),[message,M]=useState("");
 return <>
 <button ref={trigger} type="button" className="btn secondary" onClick={()=>{M("");dialog.current?.showModal();}}><Download size={18}/> Exporter CSV</button>
 <dialog className="privacy-dialog" ref={dialog} aria-labelledby="export-title" onClose={()=>trigger.current?.focus()}>
 <form className="formgrid" onSubmit={async e=>{
  e.preventDefault();if(lock.current)return;lock.current=true;B(true);M("");
  const form=e.currentTarget;const password=String(new FormData(form).get("password")||"");form.reset();
  try{
   const response=await fetch("/api/admin/export?"+query,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password}),cache:"no-store"});
   if(!response.ok)throw Error(await response.text());
   const url=URL.createObjectURL(await response.blob());
   const a=document.createElement("a");a.href=url;a.download="arche-devis.csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   dialog.current?.close();
  }catch(e){M(e instanceof Error?e.message:"Export impossible.");}
  finally{lock.current=false;B(false);}
 }}>
 <h2 id="export-title" className="wide">Confirmer l’export</h2>
 <p className="wide">Confirmez votre mot de passe. Le fichier peut contenir des données personnelles ; le téléchargement sera journalisé.</p>
 <label className="wide">Mot de passe actuel<input type="password" name="password" autoComplete="current-password" required autoFocus/></label>
 {message&&<p role="alert" className="error wide">{message}</p>}
 <button type="button" className="btn secondary" disabled={busy} onClick={()=>dialog.current?.close()}>Annuler</button>
 <button type="submit" className="btn primary" disabled={busy}>{busy?"Vérification…":"Confirmer et télécharger"}</button>
 </form></dialog></>;
}
