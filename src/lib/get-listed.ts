/** Business types on the Get listed page, with the presets each form offers. */
export type ListingType = {
  slug: string; title: string; short: string; text: string; cta: string; icon: "compass" | "bed" | "car" | "plane" | "users";
  category?: string; categoryChoices?: { slug: string; name: string }[]; hotel?: boolean;
  services: string[]; amenities: string[]; destinations: boolean; popular?: boolean;
};

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const DAY_NAMES: Record<(typeof DAYS)[number], string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };
export { DAYS };

export const DESTINATIONS = ["Maasai Mara", "Amboseli", "Tsavo East", "Tsavo West", "Samburu", "Lake Nakuru", "Lake Naivasha", "Hell's Gate", "Mount Kenya", "Ol Pejeta", "Diani", "Watamu", "Malindi", "Lamu", "Mombasa", "Nairobi National Park"];

export const LISTING_TYPES: ListingType[] = [
  {
    slug: "tour-operator", title: "Tour & Safari Operator", short: "Tour operator", popular: true, icon: "compass", category: "safari-operators", destinations: true,
    text: "Companies that plan and run safaris, day trips and holidays across Kenya.", cta: "List my tour company",
    services: ["Wildlife safaris", "Private safaris", "Group joining safaris", "Day trips", "Beach holidays", "Honeymoons", "Family holidays", "Mountain climbing", "Cultural tours", "Bird watching", "Photography safaris", "Airport transfers", "Tailor-made trips"],
    amenities: ["4x4 Land Cruisers", "Safari vans", "Pop-up roof vehicles", "English-speaking guides", "Multilingual guides", "M-Pesa payments", "Card payments", "Bank transfer", "WhatsApp support", "24/7 support", "Free consultation"],
  },
  {
    slug: "hotel", title: "Hotel, Lodge or Camp", short: "Hotel or lodge", icon: "bed", category: "hotels-lodges", hotel: true, destinations: false,
    text: "Hotels, safari lodges, tented camps, resorts, guest houses and serviced apartments.", cta: "List my property",
    services: ["Accommodation", "Conference facilities", "Weddings & events", "Restaurant", "Bar", "Spa", "Game drives", "Airport transfers", "Excursions", "Room service"],
    amenities: ["Free Wi-Fi", "Swimming pool", "Parking", "Restaurant", "Bar", "Gym", "Spa", "Air conditioning", "Family rooms", "Wheelchair access", "Pet friendly", "Beach access", "Garden", "Laundry", "M-Pesa payments", "Card payments"],
  },
  {
    slug: "car-hire", title: "Car Hire & Transfers", short: "Car hire", icon: "car", category: "car-hire-transfers", destinations: false,
    text: "Self-drive and chauffeured car hire, safari vehicles and airport transfers.", cta: "List my car hire",
    services: ["Self-drive hire", "Chauffeur-driven hire", "Safari vehicle hire", "Airport transfers", "Wedding cars", "Corporate hire", "Long-term lease", "Cross-border hire"],
    amenities: ["Airport pick-up", "Delivery to your hotel", "Comprehensive insurance", "Unlimited mileage", "4x4 vehicles", "Automatic cars", "Child seats", "GPS", "M-Pesa payments", "Card payments", "24/7 roadside support"],
  },
  {
    slug: "travel-agency", title: "Travel Agency", short: "Travel agency", icon: "plane", category: "travel-agencies", destinations: true,
    text: "Agencies booking flights, hotels, holiday packages, visas and corporate travel.", cta: "List my agency",
    services: ["Flight bookings", "Hotel bookings", "Holiday packages", "Visa assistance", "Travel insurance", "Corporate travel", "Group travel", "Pilgrimages", "Cruises", "Study abroad travel"],
    amenities: ["IATA accredited", "Online booking", "M-Pesa payments", "Card payments", "Bank transfer", "WhatsApp support", "24/7 support", "Multiple branches"],
  },
  {
    slug: "other", title: "Guide, Air Charter or Events", short: "Other travel business", icon: "users", destinations: true,
    categoryChoices: [
      { slug: "tour-guides", name: "Tour guide" }, { slug: "air-charter", name: "Air charter" }, { slug: "conference-events", name: "Conference & events" },
      { slug: "adventure-tours", name: "Adventure tours" }, { slug: "holiday-specialists", name: "Holiday specialist" }, { slug: "corporate-travel", name: "Corporate travel" },
    ],
    text: "Licensed guides, charter airlines, adventure providers, conference venues and organisers.", cta: "List my business",
    services: ["Guided walks", "Game drives", "Scenic flights", "Charter flights", "Hiking", "Rafting", "Camping", "Conferences", "Team building", "Events"],
    amenities: ["Licensed guides", "First aid trained", "Equipment provided", "M-Pesa payments", "Card payments", "WhatsApp support"],
  },
];

export const HOTEL_STARS = ["1", "2", "3", "4", "5"];

export type Draft = {
  name: string; tagline: string; description: string; categorySlug: string; additionalCategorySlugs: string[];
  county: string; locationId: string; address: string; phone: string; whatsapp: string; email: string; website: string;
  services: string[]; amenities: string[]; destinations: string[]; licenceNumber: string;
  hours: Record<string, { open: string; close: string } | null>;
  hotelType: string; stars: string; confirm: boolean;
};

export function emptyDraft(t: ListingType): Draft {
  return {
    name: "", tagline: "", description: "", categorySlug: t.category ?? "", additionalCategorySlugs: [], county: "", locationId: "", address: "", phone: "", whatsapp: "", email: "", website: "",
    services: [], amenities: [], destinations: [], licenceNumber: "",
    hours: Object.fromEntries(DAYS.map((d) => [d, d === "sun" ? null : { open: "08:00", close: "17:00" }])),
    hotelType: "Hotel", stars: "", confirm: false,
  };
}
