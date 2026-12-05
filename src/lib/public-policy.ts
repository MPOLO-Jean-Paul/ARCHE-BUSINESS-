/** Indépendance explicite : aucun drapeau ne déduit l'autre. */
export function indexingEnabled(value=process.env.PUBLIC_INDEXING){return value==="1";}
export function collectionEnabled(value=process.env.PUBLIC_LAUNCH){return value==="1";}
