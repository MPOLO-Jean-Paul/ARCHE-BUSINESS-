import Link from "next/link";
import { Headset } from "@/components/ui/icons";
import type { SiteImage } from "@/lib/site-media-types";

export function SupportStrip({ images }: { images: (SiteImage | null)[] }) {
  return <section className="shell support-strip">
    {images.some(Boolean) && <div className="support-avatars">
      <div className="avatar-group" aria-hidden="true">
        {images.map((image, index) => image && <img key={index} src={image.src} width={44} height={44} alt="" loading="lazy" />)}
      </div>
    </div>}
    <div className="support-copy">
      <span className="eyebrow">Service commercial</span><h2>Un interlocuteur pour votre expédition.</h2>
      <p>Choisissez le contact qui vous convient pour discuter de votre envoi.</p>
    </div>
    <Link className="btn secondary" href="/contact"><Headset size={19}/> Contacter l’équipe</Link>
  </section>;
}
