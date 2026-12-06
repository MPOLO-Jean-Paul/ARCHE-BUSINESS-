import {MaterialIcon} from "./material-symbol";import type {ComponentProps} from "react";
type Props={size?:number;className?:string;filled?:boolean};
const icon=(name:string)=>function Symbol({size=20,className,filled}:Props){return <MaterialIcon name={name} size={size} className={className} filled={filled}/>;};
export const ArrowUpRight=icon("north_east"),ArrowRight=icon("arrow_forward"),Menu=icon("menu"),X=icon("close"),Contrast=icon("contrast"),Check=icon("check"),MapPin=icon("location_on"),MessageCircle=icon("chat"),Home=icon("home"),Package=icon("inventory_2"),Calculator=icon("calculate"),Info=icon("info"),Phone=icon("phone"),ChevronRight=icon("chevron_right"),Plane=icon("flight"),Ship=icon("directions_boat"),Smartphone=icon("smartphone"),Laptop=icon("laptop"),Truck=icon("local_shipping"),Boxes=icon("warehouse"),BatteryCharging=icon("battery_charging_full"),Clock3=icon("schedule"),ClipboardList=icon("assignment"),CheckCircle2=icon("check_circle"),UserRound=icon("person"),Send=icon("send"),LoaderCircle=icon("progress_activity"),Search=icon("search"),Layers=icon("apps"),CalendarDays=icon("calendar_month"),Inbox=icon("inbox"),Users=icon("groups"),Clock=icon("schedule"),Download=icon("download"),Headset=icon("support_agent"),Shield=icon("shield"),Mail=icon("mail"),Eye=icon("visibility"),EyeOff=icon("visibility_off");

export const ImageIcon=icon("image"),Plus=icon("add"),Trash=icon("delete"),Archive=icon("archive"),Restore=icon("unarchive"),FileText=icon("article");

export const Newspaper = icon("newspaper");
export const RatingStar = icon("rating_star");
