import "server-only";
import postgres from "postgres";
import {drizzle} from "drizzle-orm/postgres-js";
import {cache} from "react";
import {sql} from "drizzle-orm";
import {initial,type Service} from "./catalog";import {readService} from "./catalog-validation";
let client:ReturnType<typeof postgres>|undefined;
export function db(){if(!process.env.DATABASE_URL)throw Error("DATABASE_URL manquante");client??=postgres(process.env.DATABASE_URL,{max:3,prepare:false,connect_timeout:5});return drizzle(client);}
export const services=cache(async ():Promise<Service[]>=>{if(!process.env.DATABASE_URL)return initial;const rows=await db().execute(sql`select id,data from services where active=true order by position,id`);return rows.map(r=>readService(String(r.id),r.data));});
export async function rate(key:string,max:number,seconds:number){const result=await db().execute(sql`insert into limits(key,window_start,hits) values(${key},now(),1) on conflict(key) do update set hits=case when limits.window_start < now()-make_interval(secs=>${seconds}) then 1 else limits.hits+1 end,window_start=case when limits.window_start < now()-make_interval(secs=>${seconds}) then now() else limits.window_start end returning hits`);return Number(result[0].hits)<=max;}

export async function adminServices() {
  const rows = await db().execute(sql`select id, data, active, position from services order by active desc, position, id`);
  return rows.map(row => ({ ...readService(String(row.id), row.data), active: Boolean(row.active), position: Number(row.position) }));
}
