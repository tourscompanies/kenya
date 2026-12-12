import { BedDouble, Building2, Car, Compass, Heart, Leaf, Sparkles, Star, Sun, Users, Wallet, Zap } from "@/lib/icons";
import type { ChoiceGroup } from "@/components/dashboard/choice-picker";

/* Ready-made options for listing forms. Owners can still add their own. */

export const HOTEL_AMENITY_GROUPS: ChoiceGroup[] = [
  { title: "General", icon: Building2, items: ["Free Wi-Fi", "Free parking", "Air conditioning", "24-hour reception", "Airport transfers", "Backup generator", "Laundry service", "Non-smoking rooms", "Lift"] },
  { title: "Food & dining", icon: Sparkles, items: ["Restaurant", "Bar", "Breakfast included", "Room service", "BBQ facilities", "Bush dinners", "Vegetarian options", "Halal options"] },
  { title: "Leisure & wellness", icon: Sun, items: ["Swimming pool", "Spa", "Fitness centre", "Sauna", "Children's playground", "Garden", "Beachfront", "Game drives"] },
  { title: "Families & access", icon: Heart, items: ["Family rooms", "Babysitting", "Wheelchair accessible", "Ground-floor rooms", "Pet friendly"] },
  { title: "Business & events", icon: Users, items: ["Conference room", "Meeting rooms", "Business centre", "Event space"] },
  { title: "Safety", icon: Star, items: ["Security guard", "CCTV", "Safe deposit box", "First aid kit", "Fire extinguishers"] },
];

export const ROOM_TYPES = [
  "Standard room", "Single room", "Double room", "Twin room", "Triple room", "Deluxe room", "Superior room", "Executive room", "Family room",
  "Suite", "Junior suite", "Presidential suite", "Cottage", "Banda", "Luxury tent", "Tented suite", "Villa", "Studio apartment", "Dormitory bed",
] as const;

export const BED_TYPES = ["1 single bed", "2 single beds", "1 double bed", "1 queen bed", "1 king bed", "1 double + 1 single", "Bunk beds", "Sofa bed"] as const;

export const MEAL_PLANS = [
  ["", "Not specified"],
  ["Room only", "Room only"],
  ["Bed & breakfast", "Bed & breakfast"],
  ["Half board", "Half board (breakfast + dinner)"],
  ["Full board", "Full board (all meals)"],
  ["All inclusive", "All inclusive"],
] as const;

export const ROOM_AMENITY_GROUPS: ChoiceGroup[] = [
  { title: "In the room", items: ["En-suite bathroom", "Hot shower", "Bathtub", "Balcony", "Sea view", "Garden view", "Air conditioning", "Ceiling fan", "TV", "Mini fridge", "Tea & coffee", "Mosquito net", "Safe", "Work desk"] },
];

export const VEHICLE_FEATURE_GROUPS: ChoiceGroup[] = [
  { title: "Comfort", icon: Car, items: ["Air conditioning", "Reclining seats", "Window seats for all", "Extra legroom", "Cool box", "Fridge"] },
  { title: "On safari", icon: Compass, items: ["Pop-up roof", "Binoculars", "Bean bags for cameras", "Wildlife guidebooks", "Radio call", "Long-range fuel tank"] },
  { title: "Power & connectivity", icon: Zap, items: ["Charging points", "Inverter (240V)", "Wi-Fi hotspot", "USB ports"] },
  { title: "Safety", icon: Star, items: ["First aid kit", "Fire extinguisher", "GPS tracking", "Seat belts on all seats", "Comprehensive insurance", "Spare tyres"] },
];

export const PACKAGE_INCLUSION_GROUPS: ChoiceGroup[] = [
  { title: "Getting around", icon: Car, items: ["Airport pick-up and drop-off", "Transport in a safari vehicle", "Pop-up roof vehicle", "Domestic flights", "SGR train tickets", "Fuel"] },
  { title: "Stay & meals", icon: BedDouble, items: ["Accommodation", "Full board meals", "Breakfast", "Drinking water in the vehicle", "Bush breakfast", "Sundowner"] },
  { title: "Fees & guiding", icon: Wallet, items: ["Park entry fees", "Conservancy fees", "Game drives", "Professional driver-guide", "Guided nature walk", "Cultural village visit", "Government taxes"] },
  { title: "Extras", icon: Sparkles, items: ["Flying Doctors evacuation cover", "Travel insurance", "Hot-air balloon safari", "Visa assistance"] },
];

export const PACKAGE_EXCLUSION_GROUPS: ChoiceGroup[] = [
  { title: "Usually not included", icon: Leaf, items: ["International flights", "Visa fees", "Travel insurance", "Tips and gratuities", "Drinks", "Laundry", "Personal expenses", "Optional activities", "Hot-air balloon safari", "Park entry fees", "Single room supplement"] },
];

export const LANGUAGE_CHOICES: ChoiceGroup[] = [
  { title: "Languages", items: ["English", "Swahili", "French", "German", "Italian", "Spanish", "Portuguese", "Dutch", "Chinese", "Japanese", "Arabic", "Hindi"] },
];
