import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { BackToTop } from "@/components/back-to-top";
import { FormAssist } from "@/components/form-assist";
import { NavigationProgress } from "@/components/navigation-progress";
import { PrivacyControls } from "@/components/privacy-controls";
import { SectionMotion } from "@/components/section-motion";
import { Footer, Header } from "@/components/shell";
import { description, publicOrigin } from "@/lib/seo";
import "./globals.css";
import "./jp-theme.css";
import "./experience-refinement.css";
import "./jp-inspired.css";
import "./editorial.css";
import "./jp-shared-design.css";
import "./mobile-design.css";
import "./jp-reference.css";
import "./premium-interactions.css";
import "./drawer-refinement.css";
import "./reading-motion.css";
import "./tariffs-refinement.css";
import "./admin-refinement.css";
import "./admin-polish.css";
import "./jp-vitrine.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

const origin = publicOrigin();
export const metadata: Metadata = {
  title: { default: "Arche Business — Fret international", template: "%s | Arche Business" },
  description,
  metadataBase: origin ? new URL(origin) : undefined,
  applicationName: "Arche Business",
  icons: { icon: "/brand/arche-mark-v2.svg" },
  robots: process.env.PUBLIC_LAUNCH === "1" ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

const initialTheme = `
  (() => {
    const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
    let theme;
    try {
      const allowed = document.cookie.split(";").some(cookie => cookie.trim() === "arche_privacy=v1.preferences");
      if (allowed) theme = localStorage.getItem("arche-theme");
      else localStorage.removeItem("arche-theme");
    } catch {}
    document.documentElement.dataset.theme = theme === "dark" || (!theme && systemDark) ? "dark" : "light";
  })();
`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${geist.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: initialTheme }} /></head>
      <body>
        <div id="site-top" tabIndex={-1} className="top-anchor" aria-label="Haut de la page" />
        <a className="skip" href="#main">Aller au contenu</a>
        <Suspense fallback={null}><NavigationProgress /></Suspense>
        <Header />
        <main id="main">{children}</main>
        <SectionMotion />
        <FormAssist />
        <Footer />
        <BackToTop />
        <PrivacyControls />
      </body>
    </html>
  );
}
