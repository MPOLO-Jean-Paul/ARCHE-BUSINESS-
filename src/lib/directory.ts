import "server-only";
import {sql} from "drizzle-orm";import {db} from "./db";
import type {DirectoryEntry,PartnerApplication} from "./directory-types";
import type {DirectoryFilters,DirectoryPage} from "./directory-filters";
const entry=(r:Record<string,unknown>):DirectoryEntry=>({id:String(r.id),kind:r.kind==="member"?"member":"partner",name:String(r.name),subtitle:String(r.subtitle),description:String(r.description),website:String(r.website),position:Number(r.position),published:Boolean(r.published),hasImage:Boolean(r.has_image),partnershipStartedOn:r.partnership_started_on?String(r.partnership_started_on):null});
export async function publicDirectory(kind:DirectoryEntry["kind"]){if(!process.env.DATABASE_URL)return [];const rows=await db().execute(sql`select id,kind,name,subtitle,description,website,position,published,partnership_started_on::text as partnership_started_on,image is not null as has_image from directory_entries where kind=${kind} and published=true order by position,name,id limit 100`);return rows.map(entry);}
const PAGE_SIZE=20;
const paged=(total:number,requested:number):DirectoryPage=>{
 const totalPages=Math.max(1,Math.ceil(total/PAGE_SIZE));
 return {page:Math.min(requested,totalPages),totalPages,total};
};
const columns=sql`id,kind,name,subtitle,description,website,position,published,partnership_started_on::text as partnership_started_on,image is not null as has_image`;
const normalized=(field:ReturnType<typeof sql>)=>sql`translate(lower(${field}),'àâäéèêëïîôöùûüçÿœ','aaaeeeeiioouuucyo')`;
const matches=(field:ReturnType<typeof sql>,q:string)=>q?sql`strpos(${normalized(field)},${normalized(sql`${q}::text`)})>0`:sql`true`;
async function directoryPage(kind:DirectoryEntry["kind"],q:string,requested:number){
 const where=sql`kind=${kind} and ${matches(sql`concat_ws(' ',name,subtitle,description)`,q)}`;
 const count=await db().execute(sql`select count(*)::int as total from directory_entries where ${where}`);
 const pagination=paged(Number(count[0]?.total??0),requested);
 const rows=await db().execute(sql`select ${columns} from directory_entries where ${where} order by position,name,id limit ${PAGE_SIZE} offset ${(pagination.page-1)*PAGE_SIZE}`);
 return {entries:rows.map(entry),pagination};
}
async function applicationPage(filters:DirectoryFilters){
 const where=sql`${filters.status?sql`status=${filters.status}`:sql`true`} and ${matches(sql`concat_ws(' ',organization,sector,contact_name)`,filters.q)}`;
 const count=await db().execute(sql`select count(*)::int as total from partner_applications where ${where}`);
 const pagination=paged(Number(count[0]?.total??0),filters.pages.adhesions);
 const rows=await db().execute(sql`select id,organization,contact_name,email,phone,source,whatsapp_received_at,sector,message,status,created_at from partner_applications where ${where} order by (status='pending') desc,created_at desc,id desc limit ${PAGE_SIZE} offset ${(pagination.page-1)*PAGE_SIZE}`);
 const applications:PartnerApplication[]=rows.map(r=>({id:String(r.id),organization:String(r.organization),contactName:String(r.contact_name),email:String(r.email),phone:String(r.phone),source:r.source==="whatsapp"?"whatsapp":"site",whatsappReceived:Boolean(r.whatsapp_received_at),sector:String(r.sector),message:String(r.message),status:r.status as PartnerApplication["status"],createdAt:new Date(String(r.created_at)).toISOString()}));
 return {applications,pagination};
}
export async function adminDirectoryData(filters:DirectoryFilters){
 const [members,partners,demands,totals]=await Promise.all([
  directoryPage("member",filters.q,filters.pages.membres),
  directoryPage("partner",filters.q,filters.pages.partenaires),
  applicationPage(filters),
  db().execute(sql`select
   (select count(*)::int from directory_entries where kind='member') as members,
   (select count(*)::int from directory_entries where kind='member' and published) as members_published,
   (select count(*)::int from directory_entries where kind='partner') as partners,
   (select count(*)::int from directory_entries where kind='partner' and published) as partners_published,
   (select count(*)::int from partner_applications where status='pending') as pending`)
 ]);
 return {entries:[...members.entries,...partners.entries],applications:demands.applications,
  pagination:{membres:members.pagination,partenaires:partners.pagination,adhesions:demands.pagination},
  summary:{members:Number(totals[0]?.members??0),membersPublished:Number(totals[0]?.members_published??0),partners:Number(totals[0]?.partners??0),partnersPublished:Number(totals[0]?.partners_published??0),pending:Number(totals[0]?.pending??0)}};
}
