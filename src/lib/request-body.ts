/** Limites en octets réellement reçus, même sans Content-Length. */
export class BodyError extends Error{constructor(public status:400|413|415,message:string){super(message);this.name="BodyError";}}
export async function readLimited(req:Request,max:number):Promise<Uint8Array<ArrayBuffer>>{
 const length=req.headers.get("content-length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>max))throw new BodyError(413,"Demande trop volumineuse.");
 if(!req.body)return new Uint8Array(0);const reader=req.body.getReader();const parts:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(!value)continue;size+=value.byteLength;if(size>max){void reader.cancel().catch(()=>{});throw new BodyError(413,"Demande trop volumineuse.");}parts.push(value);}}
 catch(e){if(e instanceof BodyError)throw e;throw new BodyError(400,"Lecture de la demande impossible.");}
 finally{reader.releaseLock();}
 const result=new Uint8Array(size);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.byteLength;}return result;
}
export async function readJsonText(req:Request,max:number){if(req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")throw new BodyError(415,"Format JSON requis.");const data=await readLimited(req,max);try{return new TextDecoder("utf-8",{fatal:true}).decode(data);}catch{throw new BodyError(400,"Encodage invalide.");}}
export async function readMultipart(req:Request,max:number){const type=req.headers.get("content-type")||"";if(!/^multipart\/form-data\s*;/i.test(type))throw new BodyError(415,"Format de fichier invalide.");const bytes=await readLimited(req,max);try{return await new Response(bytes,{headers:{"content-type":type}}).formData();}catch{throw new BodyError(400,"Formulaire invalide.");}}
