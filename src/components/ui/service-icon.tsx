import type { Service } from "@/lib/catalog";
import { BatteryCharging, Boxes, Laptop, Package, Plane, Ship, Smartphone, Truck } from "./icons";

export const serviceIconLabels = {
  plane: "Avion", ship: "Navire", parcel: "Colis", truck: "Camion",
  computer: "Ordinateur", phone: "Téléphone", boxes: "Entrepôt", battery: "Batterie",
} as const;

const icons = { plane: Plane, ship: Ship, parcel: Package, truck: Truck, computer: Laptop, phone: Smartphone, boxes: Boxes, battery: BatteryCharging };
const defaults = { express: Plane, standard: Plane, electronique: Boxes, batteries: BatteryCharging, cargo: Package,
  telephone: Smartphone, ordinateur: Laptop, maritime: Ship, auto: Truck, construction: Boxes };

export function ServiceIcon({ service, size, className }: { service: Service; size?: number; className?: string }) {
  const Icon = service.icon ? icons[service.icon] : Object.hasOwn(defaults, service.id) ? defaults[service.id as keyof typeof defaults] : Package;
  return <Icon size={size} className={className} />;
}
