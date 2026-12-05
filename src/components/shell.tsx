"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { whatsapp } from "@/lib/catalog";
import { officeLinks } from "@/lib/location";
import { readChoice } from "@/lib/privacy";
import { ArrowUpRight, MapPin, Moon, Sun } from "@/components/ui/icons";
import { WhatsApp } from "@/components/ui/whatsapp";
import { BrandMark } from "./brand-mark";
import { MobileDrawer } from "./mobile-drawer";
import { NavigationFeedback } from "./navigation-feedback";
import { PrivacySettingsButton } from "./privacy-controls";
import { useSiteIdentity } from "./site-identity";
import { SiteSearch } from "./site-search";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/services", label: "Services" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const path = usePathname();
  const [dark, setDark] = useState(false);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    function syncTheme() {
      setDark(document.documentElement.dataset.theme === "dark");
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function followSystemTheme() {
      try {
        if (readChoice(document.cookie) === "preferences" && localStorage.getItem("arche-theme")) return;
      } catch {}
      document.documentElement.dataset.theme = media.matches ? "dark" : "light";
      syncTheme();
    }

    syncTheme();
    media.addEventListener("change", followSystemTheme);
    return () => media.removeEventListener("change", followSystemTheme);
  }, []);

  useEffect(() => {
    function updateScroll() {
      header.current?.toggleAttribute("data-scrolled", window.scrollY > 12);
    }
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(next === "dark");
    try {
      if (readChoice(document.cookie) === "preferences") localStorage.setItem("arche-theme", next);
    } catch {}
  }

  const themeLabel = dark ? "Thème clair" : "Thème sombre";

  return (
    <header className="header" ref={header}>
      <div className="shell nav">
        <MobileDrawer />
        <Link className="brand" href="/" aria-label="Arche Business accueil">
          <BrandMark />
          <span><strong>Arche Business</strong><small>Fret international</small></span>
        </Link>
        <nav id="main-navigation" aria-label="Navigation principale" className="navlinks">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined}
            >
              {label}<NavigationFeedback />
            </Link>
          ))}
        </nav>
        <div className="actions">
          <SiteSearch />
          <button className="icon-btn" type="button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <Link className={`btn primary navquote${path === "/" ? " navquote-home" : ""}`} href="/devis">
            Devis <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Footer({ title, description, serviceIds }: { title: string; description: string; serviceIds: string[] }) {
  const { contact } = useSiteIdentity();
  const { map } = officeLinks(contact);
  return (
    <footer className="site-footer">
      <div className="shell footer-top">
        <div className="footer-intro">
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <div className="footer-top-actions">
          <Link className="footer-quote" href="/devis">Préparer mon expédition <ArrowUpRight size={18} /></Link>
        </div>
      </div>
      <div className="shell footergrid">
        <div className="footer-brand-block">
          <Link className="footer-identity" href="/" aria-label="Arche Business, accueil">
            <BrandMark />
            <span><strong className="footerbrand">Arche Business</strong><small>Fret international</small></span>
          </Link>
          <p>Rapide · Fiable · Sécurisé</p>
        </div>
        <nav aria-label="Navigation de pied de page" className="footer-nav">
          <h2>Navigation</h2>
          <div>
            {links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
            <Link href="/devis">Demander un devis</Link>
            <Link href="/partenariat">Devenir partenaire</Link>
            <Link href="/a-propos#membres">Notre équipe</Link>
          </div>
        </nav>
        <div className="footer-services">
          <h2>Nos prestations</h2>
          <div>
            {[["express", "Fret express"], ["standard", "Fret standard"], ["maritime", "Fret maritime"], ["cargo", "Cargo"]]
              .filter(([id]) => serviceIds.includes(id)).map(([id, label]) => <Link key={id} href={`/services/${id}`}>{label}</Link>)}
            {!serviceIds.some(id => ["express", "standard", "maritime", "cargo"].includes(id)) && <Link href="/services">Catalogue des prestations</Link>}
          </div>
        </div>
        <div className="footer-contacts">
          <h2>Nous joindre</h2>
          <p className="footer-address"><MapPin size={18} /><span>{contact.address}</span></p>
          <a className="footer-map-link" href={map} target="_blank" rel="noopener noreferrer">
            Voir sur Google Maps <ArrowUpRight size={15} />
          </a>
          {contact.hours && <p className="footer-hours">{contact.hours}</p>}
          <div className="footer-phone-list">
            {contact.phones.map(phone => (
              <a className="footer-phone" key={phone} href={whatsapp(phone)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${phone}`}>
                <WhatsApp size={19} /><span>{phone}</span><ArrowUpRight size={15} />
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="shell footend">
        <span>© {new Date().getFullYear()} Arche Business</span>
        <div>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/cookies">Cookies</Link>
          <PrivacySettingsButton className="footer-privacy-button" />
          <Link href="/donnees">Gestion des données</Link>
          <Link href="/securite">Sécurité</Link>
        </div>
      </div>
    </footer>
  );
}
