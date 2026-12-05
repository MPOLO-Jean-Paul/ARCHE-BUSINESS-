import "server-only";
import { rate } from "./db";

// Source vérifiée par le serveur : identifiant de session émis après authentification.
export async function actorRate(scope: string, actor: { id: string; sid: string }, burst: number, sustained: number) {
  return await rate(`${scope}:session:${actor.sid}`, burst, 60)
    && await rate(`${scope}:acteur:${actor.id}`, sustained, 3600);
}
