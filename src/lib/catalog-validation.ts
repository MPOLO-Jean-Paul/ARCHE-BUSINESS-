import {z} from "zod";import type {Service} from "./catalog";
const schema=z.object({id:z.string().min(1),name:z.string().min(1),description:z.string(),price:z.number().finite().nonnegative().nullable(),unit:z.enum(["kg","piece","cbm"]).nullable(),delay:z.string().min(1),minimum:z.number().finite().positive().optional()});
export function readService(id:string,data:unknown):Service {const s=schema.parse(data);if(s.id!==id)throw Error("Identifiant catalogue incohérent");return s;}
