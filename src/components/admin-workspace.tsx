"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {BrandMark} from "./brand-mark";
import {Logout} from "./admin";
import {PrivacySettingsButton} from "./privacy-controls";
import {readChoice} from "@/lib/privacy";
import {Home,Inbox,Calculator,Users,UserRound,ClipboardList,Shield,ArrowUpRight,Menu,X,Contrast,ArrowRight,Package,CheckCircle2,ImageIcon,FileText,Newspaper,Mail,RatingStar} from "./ui/icons";
const sections=[
 {label:"Gestion",items:[{href:"/admin",label:"Tableau de bord",Icon:Home},{href:"/admin/demandes",label:"Devis et commandes",Icon:Inbox},{href:"/admin/prestations",label:"Prestations et tarifs",Icon:Calculator,admin:true}]},
 {label:"Vitrine",items:[{href:"/admin/medias",label:"Médiathèque",Icon:ImageIcon,admin:true},{href:"/admin/contenu",label:"Contenu du site",Icon:FileText,admin:true},{href:"/admin/actualites",label:"Actualités",Icon:Newspaper,admin:true},{href:"/admin/temoignages",label:"Témoignages",Icon:RatingStar,admin:true}]},
 {label:"Organisation",items:[{href:"/admin/annuaire#membres",label:"Membres de l’équipe",Icon:Users,admin:true},{href:"/admin/annuaire#partenaires",label:"Partenaires",Icon:Package,admin:true},{href:"/admin/annuaire#adhesions",label:"Demandes d’adhésion",Icon:ClipboardList,admin:true},{href:"/admin/agents",label:"Comptes des agents",Icon:UserRound,admin:true}]},
 {label:"Paramètres",items:[{href:"/admin/journal",label:"Journal d’activité",Icon:Shield,admin:true},{href:"/admin/reponses",label:"Courrier et réponses",Icon:Mail,admin:true},{href:"/admin/compte",label:"Mon compte",Icon:UserRound}]}
];
export function AdminWorkspace({role,email,mfa,children,publicSite}:{role:string;email:string;mfa:boolean;children:React.ReactNode;publicSite:string}){
 const currentPath=usePathname(),path=currentPath==="/"?"/admin":currentPath,dialog=useRef<HTMLDialogElement>(null),toggle=useRef<HTMLButtonElement>(null);
 const [open,O]=useState(false),[hash,H]=useState(""),[dark,D]=useState(false);
 useEffect(()=>{const sync=()=>{H(location.hash);D(document.documentElement.dataset.theme==="dark");};sync();window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync);},[path]);
 useEffect(()=>{dialog.current?.close();},[path]);
 useEffect(()=>{const media=matchMedia("(min-width: 961px)");const close=()=>{if(media.matches)dialog.current?.close();};media.addEventListener("change",close);return()=>media.removeEventListener("change",close);},[]);
 useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=previous;};},[open]);
 function changeTheme(){const next=document.documentElement.dataset.theme!=="dark";document.documentElement.dataset.theme=next?"dark":"light";D(next);try{if(readChoice(document.cookie)==="preferences")localStorage.setItem("arche-theme",next?"dark":"light");}catch{}}
 function navigate(href:string){const index=href.indexOf("#");H(index<0?"":href.slice(index));dialog.current?.close();}
 function nav(){return <><div className="admin-nav-identity"><BrandMark/><div><strong>Arche Business</strong><small>Administration</small></div></div><nav className="admin-nav-links" aria-label="Navigation administrative">{sections.map(group=>{const items=group.items.filter(item=>mfa?(!item.admin||role==="admin"):item.href==="/admin/compte");return items.length>0&&<section key={group.label}><h2>{group.label}</h2>{items.map(({href,label,Icon})=>{const selected=href===path+hash||(!hash&&href==="/admin/annuaire#membres"&&path==="/admin/annuaire");return <Link key={href} href={href} aria-current={selected?"page":undefined} onClick={()=>navigate(href)}><Icon size={19}/><span>{label}</span>{selected&&<ArrowRight size={16}/>}</Link>})}</section>})}</nav><div className="admin-nav-bottom"><a href={publicSite} onClick={()=>dialog.current?.close()} className="admin-public-link"><ArrowUpRight size={18}/> Voir le site public</a><Logout/></div></>}
 return <div className="admin-workspace">
 <header className="admin-topbar"><div className="admin-topbar-brand"><button type="button" ref={toggle} className="icon-btn admin-menu-toggle" aria-label="Menu administratif" aria-haspopup="dialog" aria-expanded={open} aria-controls="admin-drawer" onClick={()=>{if(!dialog.current?.open){dialog.current?.showModal();O(true);}}}><Menu size={23}/></button><BrandMark/><div><strong>Administration</strong><small>Arche Business</small></div></div><div className="admin-topbar-actions"><span className="admin-user-role"><Shield size={16}/>{role==="admin"?"Administrateur":"Agent commercial"}</span><button className="icon-btn" type="button" aria-label={dark?"Thème clair":"Thème sombre"} onClick={changeTheme}><Contrast size={21}/></button><Link className="icon-btn admin-account-icon" href="/admin/compte" aria-label="Mon compte"><UserRound size={22}/></Link></div></header>
 <div className="admin-workspace-grid"><aside className="admin-workspace-sidebar">{nav()}</aside><div className="admin-workspace-content">{children}<footer className="admin-private-footer"><span>Arche Business · Espace professionnel</span><PrivacySettingsButton/></footer></div></div>
 <dialog ref={dialog} id="admin-drawer" className="arche-mobile-drawer admin-drawer" aria-label="Menu administratif" onCancel={e=>{e.preventDefault();dialog.current?.close();}} onClose={()=>{O(false);if(toggle.current?.getClientRects().length)toggle.current.focus({preventScroll:true});}} onClick={e=>{if(e.target!==dialog.current)return;const box=dialog.current.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.current.close();}}><div className="admin-drawer-head"><span>Espace professionnel</span><button type="button" className="icon-btn" aria-label="Fermer le menu administratif" autoFocus onClick={()=>dialog.current?.close()}><X size={23}/></button></div>{nav()}<div className="admin-drawer-user"><span>{email}</span><small>{role==="admin"?"Administrateur":"Agent commercial"}</small></div></dialog>
 </div>;
}
