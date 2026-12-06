export const directorySections=["membres","partenaires","adhesions"] as const;
export type DirectorySection=typeof directorySections[number];
export type DirectoryStatus="pending"|"approved"|"rejected"|"";
export type DirectoryFilters={q:string;status:DirectoryStatus;pages:Record<DirectorySection,number>};
export type DirectoryPage={page:number;totalPages:number;total:number};

export function directoryFilters(raw:Record<string,string|string[]|undefined>):DirectoryFilters{
 const page=(v:unknown)=>typeof v==="string"&&/^[1-9]\d{0,8}$/.test(v)?Number(v):1;
 const status=raw.statut;
 return {q:typeof raw.q==="string"?raw.q.trim().slice(0,100):"",
  status:status==="pending"||status==="approved"||status==="rejected"?status:"",
  pages:{membres:page(raw.membres),partenaires:page(raw.partenaires),adhesions:page(raw.adhesions)}};
}

export function directoryHref(filters:DirectoryFilters,section:DirectorySection,page:number){
 const params=new URLSearchParams();
 if(filters.q)params.set("q",filters.q);
 if(filters.status)params.set("statut",filters.status);
 for(const key of directorySections){
  const n=key===section?page:filters.pages[key];
  if(n>1)params.set(key,String(n));
 }
 return "/admin/annuaire"+(params.size?"?"+params.toString():"")+"#"+section;
}
