"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SiteContact } from "@/lib/site-content-types";
import { address, contacts } from "@/lib/catalog";
import { officeLocation } from "@/lib/location";

type SiteIdentity = { contact: SiteContact; logos: { light: string | null; dark: string | null } };

const Identity = createContext<SiteIdentity>({
  contact: { address, phones: contacts, hours: "Ouvrable du lundi au samedi.", ...officeLocation },
  logos: { light: "/brand/arche-mark-v2.svg", dark: "/brand/arche-mark-v2-dark.svg" },
});

export function SiteIdentityProvider({ value, children }: { value: SiteIdentity; children: ReactNode }) {
  return <Identity.Provider value={value}>{children}</Identity.Provider>;
}

export function useSiteIdentity() {
  return useContext(Identity);
}
