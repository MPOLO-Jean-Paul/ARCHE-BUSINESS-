import "server-only";
import postgres from "postgres";
import {drizzle} from "drizzle-orm/postgres-js";
import {sql} from "drizzle-orm";
import {initial,type Service} from "./catalog";
let client:ReturnType<typeof postgres>|undefined;
export function db(){if(!process.env.DATABASE_URL)throw Error("DATABASE_URL manquante");client??=postgres(process.env.DATABASE_URL,{max:3,prepare:false});return drizzle(client);}
export async function services():Promise<Service[]>{if(!process.env.DATABASE_URL)return initial;const rows=await db().execute(sql`select data from services where active=true order by position`);return rows.map(r=>r.data as Service);}
export async function rate(key:string,max:number,seconds:number){const result=await db().execute(sql`insert into limits(key,window_start,hits) values(${key},now(),1) on conflict(key) do update set hits=case when limits.window_start < now()-make_interval(secs=>${seconds}) then 1 else limits.hits+1 end,window_start=case when limits.window_start < now()-make_interval(secs=>${seconds}) then now() else limits.window_start end returning hits`);return Number(result[0].hits)<=max;}
