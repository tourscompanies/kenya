import { loadShopProducts, merchantImage, SHOP_POLICY, unitPrice, type ShopProduct } from "@/lib/shop";
import { abs, SITE_NAME } from "@/lib/schema";

/*
 * Google Merchant Center product feed for the Safari Shop (RSS 2.0 with the g: namespace).
 * Main image: the white-background photo when one exists; the coloured photo goes in as a lifestyle image.
 * Products without a real brand are sent with identifier_exists = no (no GTIN or MPN claims).
 */
export const revalidate = 3600;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const money = (n: number) => `${n.toFixed(2)} KES`;
const plain = (t: string | null) => (t ?? "")
  .replace(/<\/(p|h[1-6]|li|tr)>/gi, "\n").replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/^#{1,3}\s+/gm, "").replace(/^[-*•]\s+/gm, "• ").replace(/\n{2,}/g, "\n").trim();

function item(p: ShopProduct) {
  const main = merchantImage(p.image_url);
  const extra = [p.image_url !== main ? p.image_url : null, ...(p.gallery ?? [])].filter((x): x is string => Boolean(x)).slice(0, 10);
  const price = unitPrice(p);
  const tags: [string, string | number | null | undefined][] = [
    ["g:id", p.slug],
    ["g:title", p.name.slice(0, 150)],
    ["g:description", plain([p.short_description, p.description].filter(Boolean).join("\n\n")).slice(0, 5000)],
    ["g:link", abs(`/shop/${p.slug}`)],
    ["g:image_link", main ? abs(main) : null],
    ["g:availability", p.stock === null || p.stock > 0 ? "in_stock" : "out_of_stock"],
    ["g:price", money(p.price)],
    ["g:sale_price", p.sale_price ? money(p.sale_price) : null],
    ["g:condition", "new"],
    ["g:product_type", p.category ? `Safari Shop > ${p.category.name}` : "Safari Shop"],
  ];
  if (p.brand) tags.push(["g:brand", p.brand]);
  tags.push(["g:identifier_exists", "no"]);
  const lines = tags.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => `      <${k}>${esc(String(v))}</${k}>`);
  for (const u of extra) lines.push(`      <g:additional_image_link>${esc(abs(u))}</g:additional_image_link>`);
  if (p.image_url && p.image_url !== main) lines.push(`      <g:lifestyle_image_link>${esc(abs(p.image_url))}</g:lifestyle_image_link>`);
  lines.push(`      <g:shipping>
        <g:country>KE</g:country>
        <g:service>Standard delivery</g:service>
        <g:price>${money(price >= SHOP_POLICY.freeOver ? 0 : SHOP_POLICY.deliveryFee)}</g:price>
        <g:min_handling_time>0</g:min_handling_time>
        <g:max_handling_time>1</g:max_handling_time>
        <g:min_transit_time>${SHOP_POLICY.transitDays[0]}</g:min_transit_time>
        <g:max_transit_time>${SHOP_POLICY.transitDays[1]}</g:max_transit_time>
      </g:shipping>`);
  return `    <item>\n${lines.join("\n")}\n    </item>`;
}

export async function GET() {
  const products = (await loadShopProducts()).filter((p) => unitPrice(p) > 0 && p.image_url);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${esc(SITE_NAME)} Safari Shop</title>
    <link>${esc(abs("/shop"))}</link>
    <description>Hiking, camping and safari gear sold in Kenya.</description>
${products.map(item).join("\n")}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" } });
}
