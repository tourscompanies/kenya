import { BedDouble, Building2, Car, Compass, Mountain, Plane, Sun, Users, type LucideIcon } from "lucide-react";

export const categoryIcons: Record<string, LucideIcon> = {
  compass: Compass,
  plane: Plane,
  sun: Sun,
  car: Car,
  mountain: Mountain,
  building: Building2,
  bed: BedDouble,
  users: Users,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = categoryIcons[name] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
