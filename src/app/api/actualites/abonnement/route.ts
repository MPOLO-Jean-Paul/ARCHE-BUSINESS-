import { after } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/auth";
import { rate } from "@/lib/db";
import { mailAvailable, processMailSafely } from "@/lib/mail";
import { confirmSubscription, subscribe, unsubscribe } from "@/lib/news-mail";
import { privateRateKey } from "@/lib/privacy-server";
import { collectsPublicRequests } from "@/lib/release";
import { BodyError, readJsonText } from "@/lib/request-body";

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("subscribe"), email: z.email().max(150), consent: z.literal("yes"), websiteCheck: z.literal("").optional() }),
  z.object({ action: z.literal("confirm"), token: z.string().regex(/^[\w-]{43}$/) }),
  z.object({ action: z.literal("unsubscribe"), token: z.uuid() }),
]);
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...(status === 429 ? {"Retry-After":"3600"} : {}) } });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  try {
    const data = action.safeParse(JSON.parse(await readJsonText(request, 2500)));
    if (!data.success) return reply({ error: "Vérifiez l’adresse, votre consentement ou le lien d’abonnement." }, 400);
    if (!process.env.DATABASE_URL) return reply({ error: "Abonnement indisponible." }, 503);
    if (data.data.action === "unsubscribe") {
      await unsubscribe(data.data.token);
      return reply({ ok: true });
    }
    if (!collectsPublicRequests()) return reply({ error: "Les abonnements sont indisponibles en aperçu." }, 503);
    if (data.data.action === "confirm") {
      return await confirmSubscription(data.data.token) ? reply({ ok: true }) : reply({ error: "Lien expiré ou déjà utilisé." }, 400);
    }
    if (!mailAvailable()) return reply({ error: "Les abonnements sont momentanément indisponibles." }, 503);
    const email = data.data.email.toLowerCase();
    if (!await rate("news:subscribe:global", 60, 3600) || !await rate(privateRateKey("news:subscribe", email), 3, 3600)) {
      return reply({ error: "Réessayez plus tard." }, 429);
    }
    const id = await subscribe(email);
    if (id) after(() => processMailSafely({ id }));
    return reply({ ok: true }, 202);
  } catch (error) {
    if (error instanceof BodyError) return reply({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return reply({ error: "Format invalide." }, 400);
    return reply({ error: "Service indisponible. Réessayez plus tard." }, 503);
  }
}
