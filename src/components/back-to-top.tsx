"use client";
import {MaterialIcon} from "@/components/ui/material-symbol";
export function BackToTop(){return <a className="back-to-top" href="#site-top" onClick={e=>{const top=document.getElementById("site-top");if(!top)return;e.preventDefault();top.focus({preventScroll:true});window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}}><span>Retour en haut</span><span className="back-to-top-icon"><MaterialIcon name="arrow_upward" size={20}/></span></a>}
