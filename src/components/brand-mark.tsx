"use client";

import { useSiteIdentity } from "./site-identity";

export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  const { logos } = useSiteIdentity();
  return (
    <span className={inverse ? "brand-mark brand-mark-inverse" : "brand-mark"} aria-hidden="true">
      {logos[inverse ? "dark" : "light"] && <img className="logo-light" src={logos[inverse ? "dark" : "light"]!} alt="" width={102} height={57} />}
      {!inverse && logos.dark && <img className="logo-dark" src={logos.dark} alt="" width={102} height={57} />}
      {(!logos.light || !logos.dark) && <span className="brand-fallback" data-light={!logos.light} data-dark={!logos.dark}>AB</span>}
    </span>
  );
}
