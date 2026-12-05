export const serviceCategories = ["air", "sea", "other"] as const;
export const serviceIcons = ["plane", "ship", "parcel", "truck", "computer", "phone", "boxes", "battery"] as const;
export type Service={id:string;name:string;description:string;price:number|null;unit:"kg"|"piece"|"cbm"|null;delay:string;minimum?:number;category?:typeof serviceCategories[number];icon?:typeof serviceIcons[number];featured?:boolean};
export const contacts=["+243 899 930 304","+243 905 757 210","+243 977 152 825"];
export const address="Quartier Kasapa, Avenue Sud Banga, Numéro 13, Lubumbashi";
export const digits=(s:string)=>s.replace(/\D/g,"");
export const whatsapp=(s:string,message?:string)=>"https://wa.me/"+digits(s)+(message?"?text="+encodeURIComponent(message):"");
export const initial:Service[]=[
{id:"express",name:"Fret aérien express",description:"Pour vos envois prioritaires.",price:26,unit:"kg",delay:"5 à 7 jours"},
{id:"standard",name:"Fret aérien standard",description:"Une solution aérienne pour vos marchandises.",price:19.5,unit:"kg",delay:"10 à 14 jours"},
{id:"electronique",name:"Électronique",description:"Transport de matériels électroniques ; unité à confirmer.",price:22,unit:null,delay:"10 à 15 jours"},
{id:"batteries",name:"Électronique avec batteries incorporées",description:"Conditions de transport à confirmer avec l’équipe.",price:25,unit:"kg",delay:"10 à 15 jours"},
{id:"cargo",name:"Cargo",description:"Transport de marchandises à partir de 30 kg.",price:15,unit:"kg",delay:"Minimum 30 kg",minimum:30},
{id:"telephone",name:"Téléphone",description:"Expédition de téléphones.",price:50,unit:"piece",delay:"Par pièce"},
{id:"ordinateur",name:"Ordinateur portable",description:"Expédition d’ordinateurs portables.",price:100,unit:"piece",delay:"Par pièce"},
{id:"maritime",name:"Fret maritime",description:"Transport par bateau, facturation au volume.",price:520,unit:"cbm",delay:"70 à 100 jours"},
{id:"auto",name:"Automobiles et accessoires",description:"Demandez une proposition adaptée à votre envoi.",price:null,unit:null,delay:"À préciser"},
{id:"construction",name:"Matériels de construction",description:"Transport sur demande.",price:null,unit:null,delay:"À préciser"}];
export function priceLabel(s:Service){return s.price===null?"Sur demande":!s.unit?"Sur devis":new Intl.NumberFormat("fr-CD",{maximumFractionDigits:2}).format(s.price)+" $"+(s.unit==="kg"?"/kg":s.unit==="piece"?"/pièce":s.unit==="cbm"?"/CBM":"");}
export function estimate(s:Service,amount:number){if(s.price===null||!s.unit||!Number.isFinite(amount)||amount<=0||amount<(s.minimum??0)||(s.unit==="piece"&&!Number.isInteger(amount)))return null;const total=amount*s.price;return Number.isFinite(total)?total:null;}
export const statuses=["reçue","en cours","devis transmis","acceptée","refusée","clôturée"] as const;
export function serviceCategory(service: Service): typeof serviceCategories[number] {
  return service.category ?? (["express", "standard", "cargo"].includes(service.id) ? "air" : service.id === "maritime" ? "sea" : "other");
}

const defaultFeatured = ["express", "maritime", "cargo", "electronique"];
export function featuredService(service: Service) {
  return service.featured ?? defaultFeatured.includes(service.id);
}
