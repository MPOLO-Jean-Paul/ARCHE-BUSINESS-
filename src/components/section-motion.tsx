"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
/* Progressive enhancement: content is visible without JS; only animate when entering viewport. */
export function SectionMotion(){const path=usePathname();useEffect(()=>{if(matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window))return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add("arche-section-arrived");observer.unobserve(entry.target);}}, {threshold:0.12});document.querySelectorAll("#main [data-motion-section]").forEach(el=>observer.observe(el));return()=>observer.disconnect();},[path]);return null;}
