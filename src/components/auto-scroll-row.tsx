"use client";
import { Children, useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Rangée de cartes qui défile seule, une carte à la fois, quand elle déborde (mobile).
 * Pause : au toucher (reprise après quelques secondes), au survol, au focus clavier,
 * hors écran, onglet masqué, mouvement réduit, ou via le bouton pause.
 */
export function AutoScrollRow({ children, className, intervalMs = 4800, label }: { children: React.ReactNode; className?: string; intervalMs?: number; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<number | undefined>(undefined);
  const count = Children.toArray(children).length;
  const [active, setActive] = useState(0);
  const [scrollable, setScrollable] = useState(false);
  const [visible, setVisible] = useState(false);
  const [held, setHeld] = useState(false);
  const [manualPause, setManualPause] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [focused,setFocused]=useState(false);

  const items = () => Array.from(trackRef.current?.children ?? []).filter(el=>el instanceof HTMLElement) as HTMLElement[];

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduceMotion(media.matches);
      setScrollable(track.scrollWidth > track.clientWidth + 4);
    };
    const onTab = () => setTabVisible(document.visibilityState === "visible");
    sync(); onTab();
    const ro = new ResizeObserver(sync); ro.observe(track);
    const io = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), { threshold: 0.35 });
    io.observe(track);
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", onTab);
    return () => { ro.disconnect(); io.disconnect(); media.removeEventListener("change", sync); document.removeEventListener("visibilitychange", onTab); window.clearTimeout(resumeRef.current); };
  }, []);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    const list = items();
    if (!track || !list.length) return;
    const next = ((index % list.length) + list.length) % list.length;
    const padding = parseFloat(getComputedStyle(track).scrollPaddingInlineStart || "0") || 0;
    track.scrollTo({ left: list[next]!.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft - padding, behavior: reduceMotion ? "instant" : "smooth" });
    setActive(next);
  }, [reduceMotion]);

  const playing = scrollable && visible && tabVisible && !reduceMotion && !held && !focused && !manualPause && count > 1;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const track = trackRef.current;
      // En fin de rangée, retour au début.
      const atEnd = track ? track.scrollLeft + track.clientWidth >= track.scrollWidth - 8 : false;
      goTo(atEnd ? 0 : active + 1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, active, goTo, intervalMs]);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const list = items();
    let best = 0, dist = Infinity;
    list.forEach((el, i) => { const d = Math.abs(el.getBoundingClientRect().left - track.getBoundingClientRect().left - (parseFloat(getComputedStyle(track).scrollPaddingInlineStart)||0)); if (d < dist) { dist = d; best = i; } });
    setActive((a) => (a === best ? a : best));
  };
  const hold = () => { window.clearTimeout(resumeRef.current); setHeld(true); };
  const release = (delay = 5000) => { window.clearTimeout(resumeRef.current); resumeRef.current = window.setTimeout(() => setHeld(false), delay); };

  return (
    <div className="arche-autoscroll" data-playing={playing} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}>
      <div
        ref={trackRef}
        className={className}
        role="region" aria-roledescription="carrousel"
        aria-label={label}
        onScroll={onScroll}
        onPointerDown={hold}
        onPointerUp={() => release()}
        onPointerCancel={() => release()}
        onMouseEnter={hold}
        onMouseLeave={() => release(600)}
        onFocusCapture={hold}
        onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) release(600); }}
      >
        {children}
      </div>
      {scrollable ? (
        <div className="arche-autoscroll-controls">
          <div className="arche-autoscroll-dots" role="group" aria-label="Choisir une carte">
            {Array.from({ length: count }, (_, i) => (
              <button key={i} type="button" aria-label={`Afficher la carte ${i + 1} sur ${count}`} aria-current={active === i ? "true" : undefined} onClick={() => { hold(); goTo(i); release(); }}>
                <span />
              </button>
            ))}
          </div>
          <button type="button" className="arche-autoscroll-pause" disabled={reduceMotion} aria-pressed={manualPause||reduceMotion} aria-label={manualPause || reduceMotion ? "Reprendre le défilement" : "Mettre le défilement en pause"} onClick={() => setManualPause((p) => !p)}>
            {manualPause || reduceMotion ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          </button>
        </div>
      ) : null}
    </div>
  );
}
