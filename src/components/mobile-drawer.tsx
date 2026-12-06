"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {useSiteIdentity} from "./site-identity";
import {BrandMark} from "./brand-mark";
import {Home,Package,Calculator,Info,Phone,Users,MessageCircle,ArrowUpRight,ArrowRight,Menu,X,Shield,Newspaper} from "@/components/ui/icons";
import {WhatsApp} from "./ui/whatsapp";
/* MobileDrawer de JP Services : panneau latéral, groupes éditoriaux,
 * dialogue natif top layer (équivalent au portail), sans nouvelle dépendance. */
const groups=[
 {label:"Expédier",links:[{href:"/",name:"Accueil",Icon:Home},{href:"/services",name:"Services",Icon:Package},{href:"/tarifs",name:"Tarifs",Icon:Calculator},{href:"/devis",name:"Demander un devis",Icon:ArrowUpRight}]},
 {label:"Arche Business",links:[{href:"/a-propos",name:"À propos",Icon:Info},{href:"/actualites",name:"Actualités",Icon:Newspaper},{href:"/a-propos#membres",name:"Notre équipe",Icon:Users},{href:"/partenariat",name:"Devenir partenaire",Icon:MessageCircle}]},
 {label:"Assistance",links:[{href:"/contact",name:"Contact",Icon:Phone},{href:"/confidentialite",name:"Confidentialité",Icon:Shield}]}
];
export function MobileDrawer(){const {contact}=useSiteIdentity();const path=usePathname();const dialog=useRef<HTMLDialogElement>(null);const trigger=useRef<HTMLButtonElement>(null);const [open,O]=useState(false);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 function close(){const el=dialog.current;if(!el?.open||el.dataset.closing==="true")return;if(matchMedia("(prefers-reduced-motion: reduce)").matches){el.close();return;}el.dataset.closing="true";timer.current=setTimeout(()=>{el.close();},210);}
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current);},[]);
 useEffect(()=>{dialog.current?.close();},[path]);
 useEffect(()=>{const media=matchMedia("(min-width: 961px)");const resize=()=>{if(media.matches)dialog.current?.close();};media.addEventListener("change",resize);return()=>media.removeEventListener("change",resize);},[]);
 useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=previous;};},[open]);
 return <><button ref={trigger} id="mobile-menu-toggle" className="icon-btn mobile" type="button" aria-label="Menu" aria-haspopup="dialog" aria-controls="arche-mobile-drawer" aria-expanded={open} onClick={()=>{if(!dialog.current?.open){dialog.current?.showModal();O(true);}}}><Menu size={20}/></button>
 <dialog ref={dialog} id="arche-mobile-drawer" className="arche-mobile-drawer" aria-labelledby="arche-drawer-title" onClose={()=>{if(timer.current!==null){clearTimeout(timer.current);timer.current=null;}if(dialog.current)delete dialog.current.dataset.closing;O(false);if(trigger.current?.getClientRects().length)trigger.current.focus();}} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===dialog.current){const box=dialog.current.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();}}}>
 <div className="arche-drawer-head"><Link href="/" onClick={close} aria-label="Arche Business, accueil"><BrandMark/><span className="drawer-identity"><strong id="arche-drawer-title">Arche Business</strong><small>Fret international</small></span></Link><button type="button" className="icon-btn" aria-label="Fermer le menu" autoFocus onClick={close}><X size={20}/></button></div>
 <nav className="arche-drawer-nav" aria-label="Navigation principale">{groups.map(group=><section key={group.label}><h2>{group.label}</h2>{group.links.map(({href,name,Icon})=><Link key={href} href={href} onClick={close} aria-current={!href.includes("#")&&(path===href||(href!=="/"&&path.startsWith(href+"/")))?"page":undefined}><span className="drawer-link-icon"><Icon size={20}/></span><span className="drawer-link-text">{name}</span><ArrowRight className="drawer-link-arrow" size={18} aria-hidden="true"/></Link>)}</section>)}</nav>
 <div className="arche-drawer-foot"><Link href="/contact" onClick={close} className="btn secondary drawer-whatsapp"><WhatsApp size={19}/><span>Contacts WhatsApp</span><ArrowUpRight size={16} aria-hidden="true"/></Link><span className="drawer-office">Lubumbashi{contact.hours?` · ${contact.hours}`:""}</span></div>
 </dialog></>;
}
