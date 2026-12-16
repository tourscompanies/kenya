/** One room type on a hotel or lodge listing. Fields after sleeps are optional details. */
export type Room = {
  name: string; price: number | null; sleeps: number | null;
  beds?: string; meal_plan?: string; units?: number | null; description?: string; photos?: string[]; amenities?: string[];
};

export type Category = { id: number; slug: string; name: string; description: string | null; icon: string };
export type Location = { id: number; slug: string; name: string; county: string | null; kind: "town" | "destination" | "sub_county"; sort?: number };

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
  featured?: boolean;
  external_rating?: number | null; external_reviews?: number | null;
  // Deals and earned labels (search_packages_v2)
  deal_price?: number | null; deal_ends?: string | null; trip_type?: string | null; pickup?: boolean; free_cancel?: boolean;
  own_rating?: number | null; own_reviews?: number | null; top100?: boolean; popular?: boolean;
};

export type Departure = { id: string; start_date: string; end_date: string; seats_total: number; seats_left: number; price: number | null };
export type Suit = { title: string; text: string };
export type Meal = "breakfast" | "lunch" | "dinner";
/** One day of a trip. `stay` (where the night is spent) and `meals` are optional extras. */
export type ItineraryDay = { day: number; title: string; text: string; stay?: string | null; meals?: Meal[] };

export type CountyStat = {
  id: number; slug: string; name: string; description: string | null; image_url: string | null; featured: boolean;
  flag_url: string | null; capital: string | null;
  tours: number; companies: number; hotels: number; vehicles: number; experts: number;
};

export type Hotel = {
  id: string; slug: string; name: string; hotel_type: string; star_rating: number | null; summary: string | null; description: string | null;
  price_from: number | null; currency: string; amenities: string[]; rooms: Room[];
  check_in: string | null; check_out: string | null; cover_url: string | null; gallery: string[]; phone: string | null; whatsapp: string | null; email: string | null;
  address: string | null; featured: boolean; is_sample: boolean; status: string; location_id: number | null;
  location?: { name: string; slug: string; county?: { name: string; slug: string } | null } | null;
  company?: { id: string; name: string; slug: string; whatsapp: string | null; phone: string | null; is_sample: boolean; owner_id?: string | null } | null;
};

export type Vehicle = {
  id: string; slug: string; name: string; vehicle_type: string; seats: number | null; transmission: string | null; fuel: string | null;
  daily_rate: number | null; currency: string; with_driver: boolean; self_drive: boolean; pop_up_roof: boolean; features: string[];
  description: string | null; cover_url: string | null; gallery: string[]; featured: boolean; is_sample: boolean; status: string; location_id: number | null;
  location?: { name: string; slug: string; county?: { name: string; slug: string } | null } | null;
  company?: { id: string; name: string; slug: string; whatsapp: string | null; phone: string | null; is_sample: boolean; owner_id?: string | null } | null;
};

export type Expert = {
  id: string; name: string; title: string | null; bio: string | null; photo_url: string | null; whatsapp: string | null; phone: string | null;
  email: string | null; languages: string[]; specialties: string[]; popular: boolean; is_sample: boolean; active: boolean; sort: number;
  county_id: number | null; county?: { name: string; slug: string } | null;
};

export type Partner = { id: string; name: string; logo_url: string | null; website: string | null; description: string | null; kind: string; active: boolean; sort: number };
export type Extra = { name: string; price: number; per: "person" | "booking" };
export type Faq = { q: string; a: string };
export type BoardRow = {
  place: number; company_id: string; name: string; slug: string; tagline: string | null; logo_url: string | null; category: string | null;
  location: string | null; is_sample: boolean; amount: number; claims: number; last_claim: string | null; total: number;
};
