/* Delivery and returns (same terms as the Hiking Outdoor Gear Hub store that ships these orders). */
export const SHOP_POLICY = {
  deliveryFee: 400,
  freeOver: 10000,
  transitDays: [1, 3] as const,
  pickup: "Mountain Mall, 3rd Floor, Shop D39, Thika Road, Nairobi",
  pickupHours: "Mon to Fri 8:30am to 6:00pm, Sat 9:00am to 2:00pm, Sun by appointment",
  returnDays: 7,
  warrantyDays: 30,
};
/** Delivery fee for an order's item total (pickup is always free). */
export const deliveryFee = (itemsTotal: number, method: "delivery" | "pickup") =>
  method === "pickup" || itemsTotal >= SHOP_POLICY.freeOver ? 0 : SHOP_POLICY.deliveryFee;

/** White-background main photo for Google Shopping, when one exists for a /gear/ photo. */
export const merchantImage = (url: string | null) => (url && /^\/gear\/[a-z0-9-]+-kenya\.webp$/.test(url) ? url.replace(/\.webp$/, "-white.jpg") : url);
