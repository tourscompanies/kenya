import { BedDouble, Binoculars, Briefcase, Building2, Car, Compass, Flag, Hiking, Luggage, Mountain, Palmtree, Plane, Presentation, Sun, Users, type LucideIcon } from "@/lib/icons";

export const categoryIcons: Record<string, LucideIcon> = {
  compass: Compass,
  plane: Plane,
  sun: Sun,
  car: Car,
  mountain: Mountain,
  building: Building2,
  bed: BedDouble,
  users: Users,
  binoculars: Binoculars,
  luggage: Luggage,
  beach: Palmtree,
  hiking: Hiking,
  briefcase: Briefcase,
  flag: Flag,
  presentation: Presentation,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = categoryIcons[name] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
