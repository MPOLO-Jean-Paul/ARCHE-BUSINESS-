import {strictIsolation} from "@/lib/surface-boundary";
import { isolatedRecette } from "@/lib/release";
import {sql} from "drizzle-orm";import {db} from "@/lib/db";export const dynamic="force-dynamic";
export async function GET(){const mode=isolatedRecette()?"recette":process.env.PUBLIC_LAUNCH==="1"?"production":"preview";const headers={"Cache-Control":"no-store"};try{if(process.env.DATABASE_URL){await db().execute(sql`select 1`);}else if(mode==="production"||strictIsolation())throw Error("Database required");return Response.json({status:"ok",application:"arche-business",mode},{headers});}catch{return Response.json({status:"unavailable",application:"arche-business",mode},{status:503,headers});}}
