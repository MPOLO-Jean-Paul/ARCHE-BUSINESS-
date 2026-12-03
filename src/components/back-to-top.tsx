"use client";
import {useEffect,useState} from "react";
import {MaterialIcon} from "@/components/ui/material-symbol";
/* Adapté du BackToTop JP Services : bouton flottant, visible après 1,5 écran. */
export function BackToTop(){
 const [visible,setVisible]=useState(false);
 const [banner,setBanner]=useState(false);
 useEffect(()=>{const update=()=>setVisible(window.scrollY>window.innerHeight*1.5);update();window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update,{passive:true});const sync=()=>setBanner(!!document.querySelector(".privacy-banner"));sync();const observer=new MutationObserver(sync);observer.observe(document.body,{childList:true,subtree:true});return()=>{window.removeEventListener("scroll",update);window.removeEventListener("resize",update);observer.disconnect();};},[]);
 return <button type="button" className="arche-back-to-top" data-visible={visible&&!banner} aria-label="Retour en haut" title="Retour en haut" tabIndex={visible&&!banner?0:-1} aria-hidden={!visible||banner} onClick={()=>{document.getElementById("site-top")?.focus({preventScroll:true});window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}}><MaterialIcon name="arrow_upward" size={19}/></button>;
}
