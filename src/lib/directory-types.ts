import type { RequestChannel } from "./request-channels";
export type DirectoryEntry={id:string;kind:"member"|"partner";name:string;subtitle:string;description:string;website:string;position:number;published:boolean;hasImage:boolean;partnershipStartedOn:string|null};
export type PartnerApplication={id:string;organization:string;contactName:string;email:string;phone:string;source:RequestChannel;whatsappReceived:boolean;sector:string;message:string;status:"pending"|"approved"|"rejected";createdAt:string};
