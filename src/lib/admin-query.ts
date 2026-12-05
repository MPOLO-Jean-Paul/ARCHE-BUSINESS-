import "server-only";
import {sql} from "drizzle-orm";
import {db} from "./db";
import {statuses} from "./catalog";
export type Filter={status?:string;service?:string;from?:string;to?:string;q?:string;page?:string};
type User={role:string;id:string;mfa:boolean};
export function cleanFilter(p:Filter){
 const date=(v?:string)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:null;
 return {status:statuses.some(s=>s===p.status)?p.status!:null,service:typeof p.service==="string"&&/^[a-z0-9-]{1,50}$/.test(p.service)?p.service:null,from:date(p.from),to:date(p.to),q:typeof p.q==="string"?p.q.trim().slice(0,100):""};
}
function scope(u:User,p:Filter){const f=cleanFilter(p);return sql`${u.mfa} and (${u.role}='admin' or agent_id=${u.id}) and (${f.status}::text is null or status=${f.status}) and (${f.service}::text is null or service_id=${f.service}) and (${f.from}::date is null or created_at>= (${f.from}::date::timestamp at time zone 'Africa/Lubumbashi')) and (${f.to}::date is null or created_at< ((${f.to}::date+1)::timestamp at time zone 'Africa/Lubumbashi')) and (${f.q}='' or strpos(lower(concat_ws(' ',reference,data->>'name',data->>'phone',data->>'email',data->>'origin',data->>'destination')),lower(${f.q}))>0)`;}
export async function quoteRows(u:User,p:Filter,limit=100,offset=0, executor: Pick<ReturnType<typeof db>, "execute"> = db()){return executor.execute(sql`select id,reference,status,data,agent_id,created_at,updated_at from quotes where ${scope(u,p)} order by created_at desc,id desc limit ${limit} offset ${offset}`);}
export async function quoteCount(u:User,p:Filter){const rows=await db().execute(sql`select count(*)::int as count from quotes where ${scope(u,p)}`);return Number(rows[0]?.count??0);}
export async function dashboardData(u:User){
 const admin=u.role==="admin";
 const [counts,activity,recent,organization]=await Promise.all([
 db().execute(sql`select status,count(*)::int as count from quotes where ${scope(u,{})} group by status`),
 db().execute(sql`with days as (select generate_series((now() at time zone 'Africa/Lubumbashi')::date-6,(now() at time zone 'Africa/Lubumbashi')::date,interval '1 day')::date as day), totals as (select (created_at at time zone 'Africa/Lubumbashi')::date as day,count(*)::int as count from quotes where ${scope(u,{})} and created_at>=(((now() at time zone 'Africa/Lubumbashi')::date-6)::timestamp at time zone 'Africa/Lubumbashi') group by 1) select days.day::text as day,coalesce(totals.count,0)::int as count from days left join totals using(day) order by days.day`),
 quoteRows(u,{},5),
 admin?db().execute(sql`select (select count(*)::int from directory_entries where kind='member' and published) as members,(select count(*)::int from directory_entries where kind='partner' and published) as partners,(select count(*)::int from partner_applications where status='pending') as pending,(select count(*)::int from users where role='agent' and active) as agents`):Promise.resolve([])
 ]);
 return {counts:statuses.map(status=>({status,count:Number(counts.find(r=>r.status===status)?.count??0)})),activity:activity.map(r=>({day:String(r.day),count:Number(r.count)})),recent,organization:organization[0]};
}
