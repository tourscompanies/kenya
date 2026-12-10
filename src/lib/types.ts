export type Category = { id: number; slug: string; name: string; description: string | null; icon: string };
export type Location = { id: number; slug: string; name: string; county: string | null; kind: "town" | "destination" };

export type CompanyResult = {
  id: string; slug: string; name: string; tagline: string | null; description: string | null;
  category: string | null; category_slug: string | null; location: string | null; location_slug: string | null;
  lat: number | null; lng: number | null; logo_url: string | null; cover_url: string | null;
  services: string[]; destinations: string[]; licence_verified: boolean; featured: boolean; is_sample: boolean;
  distance_km: number | null; total: number;
};

export type PackageResult = {
  id: string; slug: string; title: string; summary: string | null; destination: string | null; travel_style: string | null;
  duration_days: number; duration_nights: number; price_from: number | null; currency: string; cover_url: string | null;
  inclusions: string[]; is_sample: boolean; company_name: string; company_slug: string; next_departure: string | null; total: number;
};

export type Departure = { id: string; start_date: string; end_date: string; seats_total: number; seats_left: number; price: number | null };
export type Suit = { title: string; text: string };
export type ItineraryDay = { day: number; title: string; text: string };
