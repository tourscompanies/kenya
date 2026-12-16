export const HOTEL_TYPES = ["Hotel", "Lodge", "Tented camp", "Resort", "Guest house", "Apartment", "Villa", "Cottage"];
export const VEHICLE_TYPES = ["4x4 Safari Land Cruiser", "Safari van", "SUV", "Saloon", "Minibus", "Bus", "Pickup", "Luxury"];
export const TRAVEL_STYLES = ["Wildlife Safari", "Beach Holiday", "Adventure", "Cultural", "Family Holiday", "Honeymoon", "Day Trip", "Mountain Climbing", "Business & Events"];

/** Package trip types. Group joining and hike packages get their own public departure pages. */
export const TRIP_TYPES = [
  ["private", "Private trip"],
  ["group_joining", "Group joining safari (shared seats)"],
  ["hike", "Hike or outdoor day out"],
] as const;
export type TripType = (typeof TRIP_TYPES)[number][0];
