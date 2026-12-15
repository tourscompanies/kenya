/* eslint-disable jsx-a11y/alt-text -- these are @react-pdf <Image> elements, which have no alt attribute */
import "server-only";
import path from "node:path";
import { Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { ItineraryDoc, TemplateId } from "./data";

/* Urbanist, read from public/ so it ships with the standalone build. */
const dir = path.join(process.cwd(), "public", "fonts", "pdf");
Font.register({
  family: "Urbanist",
  fonts: [
    { src: path.join(dir, "urbanist-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(dir, "urbanist-latin-600-normal.woff"), fontWeight: 600 },
    { src: path.join(dir, "urbanist-latin-700-normal.woff"), fontWeight: 700 },
    { src: path.join(dir, "urbanist-latin-800-normal.woff"), fontWeight: 800 },
  ],
});
Font.registerHyphenationCallback((w) => [w]); // never hyphenate place names

const C = { teal: "#0D9482", deep: "#075E53", mint: "#E3F4F1", orange: "#EF4300", orangeSoft: "#FDEEE6", ink: "#14231F", body: "#3B4A45", muted: "#66756F", line: "#E4E1D8", cream: "#F7F6F2", green: "#073E36" };

const base = StyleSheet.create({
  page: { fontFamily: "Urbanist", fontSize: 10.5, color: C.body, lineHeight: 1.5 },
  h2: { fontSize: 17, fontWeight: 800, color: C.ink, marginBottom: 10 },
  kicker: { fontSize: 8, fontWeight: 700, letterSpacing: 1.4, textTransform: "uppercase" },
});

/* ---------- small shared pieces ---------- */
function Tick({ color = C.teal, size = 9 }: { color?: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M5 12.5l4.2 4.2L19 7" stroke={color} strokeWidth={3} fill="none" /></Svg>;
}
function Cross({ color = C.orange, size = 9 }: { color?: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={3} fill="none" /></Svg>;
}
function Pin({ color = "#fff", size = 9 }: { color?: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z" stroke={color} strokeWidth={2.4} fill="none" /></Svg>;
}

function Footer({ doc, dark = false }: { doc: ItineraryDoc; dark?: boolean }) {
  return (
    <View fixed style={{ position: "absolute", bottom: 18, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: dark ? "#ffffffaa" : C.muted }}>
      <Text>{doc.company.name} · {doc.title}</Text>
      <Text render={({ pageNumber, totalPages }) => `tourcompaniesinkenya.co.ke  ·  ${pageNumber} / ${totalPages}`} />
    </View>
  );
}

function Facts({ doc, tone }: { doc: ItineraryDoc; tone: "light" | "dark" }) {
  const items: [string, string][] = [["Duration", doc.duration]];
  if (doc.destination) items.push(["Destination", doc.destination]);
  if (doc.style) items.push(["Trip type", doc.style]);
  items.push([doc.priceNote ?? "Price", doc.price ?? "On request"]);
  if (doc.groupMax) items.push(["Group size", `Up to ${doc.groupMax}`]);
  const dark = tone === "dark";
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.slice(0, 5).map(([k, v]) => (
        <View key={k} style={{ flexGrow: 1, flexBasis: 90, padding: 9, borderRadius: 8, backgroundColor: dark ? "#ffffff14" : "#fff", border: dark ? "none" : `1 solid ${C.line}` }}>
          <Text style={{ fontSize: 7.5, textTransform: "uppercase", letterSpacing: 1, color: dark ? "#ffffffb0" : C.muted }}>{k}</Text>
          <Text style={{ fontSize: 11, fontWeight: 800, color: dark ? "#fff" : C.ink, marginTop: 2 }}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

function Lists({ doc, accent }: { doc: ItineraryDoc; accent: string }) {
  if (!doc.inclusions.length && !doc.exclusions.length) return null;
  return (
    <View wrap={false} style={{ flexDirection: "row", gap: 14, marginTop: 6 }}>
      <View style={{ flex: 1 }}>
        <Text style={[base.kicker, { color: accent, marginBottom: 6 }]}>Included</Text>
        {(doc.inclusions.length ? doc.inclusions : ["Ask the operator what the price includes"]).map((x, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 6, marginBottom: 4 }}><View style={{ marginTop: 2.5 }}><Tick color={accent} /></View><Text style={{ flex: 1 }}>{x}</Text></View>
        ))}
      </View>
      {doc.exclusions.length > 0 && (
        <View style={{ flex: 1 }}>
          <Text style={[base.kicker, { color: C.orange, marginBottom: 6 }]}>Not included</Text>
          {doc.exclusions.map((x, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 6, marginBottom: 4 }}><View style={{ marginTop: 2.5 }}><Cross /></View><Text style={{ flex: 1, color: C.muted }}>{x}</Text></View>
          ))}
        </View>
      )}
    </View>
  );
}

function GoodToKnow({ doc, bg }: { doc: ItineraryDoc; bg: string }) {
  if (!doc.goodToKnow.length) return null;
  return (
    <View wrap={false} style={{ marginTop: 18, padding: 14, borderRadius: 10, backgroundColor: bg }}>
      <Text style={[base.h2, { fontSize: 13, marginBottom: 6 }]}>Good to know</Text>
      {doc.goodToKnow.map((g, i) => <Text key={i} style={{ marginBottom: 3 }}>•  {g}</Text>)}
    </View>
  );
}

function Contact({ doc, accent }: { doc: ItineraryDoc; accent: string }) {
  const c = doc.company;
  const lines = [c.whatsapp && `WhatsApp  ${c.whatsapp}`, c.phone && c.phone !== c.whatsapp && `Phone  ${c.phone}`, c.email && `Email  ${c.email}`, c.website && `Web  ${c.website.replace(/^https?:\/\//, "")}`].filter(Boolean) as string[];
  return (
    <View wrap={false} style={{ marginTop: 22, padding: 16, borderRadius: 12, border: `1.5 solid ${accent}`, flexDirection: "row", gap: 14, alignItems: "center" }}>
      {c.logo ? <Image src={c.logo} style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover" }} /> : (
        <View style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 16, fontWeight: 800, color: C.deep }}>{c.name.slice(0, 2).toUpperCase()}</Text></View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 8, color: C.muted }}>Book or ask questions with</Text>
        <Text style={{ fontSize: 13, fontWeight: 800, color: C.ink }}>{c.name}</Text>
        {lines.map((l) => <Text key={l} style={{ fontSize: 9 }}>{l}</Text>)}
        <Text style={{ fontSize: 8, color: c.licenceChecked ? C.deep : C.muted, marginTop: 3 }}>{c.licenceChecked ? "Licence documents checked by Tour Companies in Kenya" : "Ask for a valid TRA licence before you pay"}</Text>
      </View>
    </View>
  );
}

function Prepared({ doc, color }: { doc: ItineraryDoc; color: string }) {
  return (
    <Text style={{ fontSize: 8, color, marginTop: 12 }}>
      {doc.preparedFor ? `Prepared for ${doc.preparedFor} · ` : ""}{new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · Prices and dates to be confirmed with the operator{doc.sample ? " · Sample offer" : ""}
    </Text>
  );
}

/* ---------- 1. Safari Classic ---------- */
function Safari({ doc }: { doc: ItineraryDoc }) {
  return (
    <Document title={`${doc.title} — itinerary`} author={doc.company.name} creator="Tour Companies in Kenya">
      <Page size="A4" style={[base.page, { backgroundColor: C.cream }]}>
        <View style={{ height: 470, position: "relative", backgroundColor: C.deep }}>
          {doc.cover && <Image src={doc.cover} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 470, objectFit: "cover" }} />}
          {/* Stepped fade so the title reads on any photo (the PDF format has no CSS gradients). */}
          {[0.12, 0.25, 0.4, 0.55, 0.7, 0.8].map((a, i) => (
            <View key={i} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300 - i * 40, backgroundColor: "#07231e", opacity: i === 0 ? a : 0.16 }} />
          ))}
          <View style={{ position: "absolute", left: 36, right: 36, bottom: 32 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 10 }}><Pin /><Text style={[base.kicker, { color: "#fff" }]}>{[doc.destination, doc.style].filter(Boolean).join("  ·  ") || "Kenya"}</Text></View>
            <Text style={{ fontSize: 34, fontWeight: 800, color: "#fff", lineHeight: 1.08 }}>{doc.title}</Text>
            <Text style={{ fontSize: 11, color: "#ffffffd9", marginTop: 8 }}>{doc.duration} · by {doc.company.name}</Text>
          </View>
        </View>
        <View style={{ padding: "22 36 50 36" }}>
          <Facts doc={doc} tone="light" />
          {doc.summary ? <Text style={{ fontSize: 12.5, color: C.ink, marginTop: 16, lineHeight: 1.55 }}>{doc.summary}</Text> : null}
          <Prepared doc={doc} color={C.muted} />
        </View>
        <Footer doc={doc} />
      </Page>

      <Page size="A4" style={[base.page, { backgroundColor: C.cream, padding: "36 36 50 36" }]}>
        {doc.overview ? <><Text style={base.h2}>About this trip</Text><Text style={{ marginBottom: 16 }}>{doc.overview}</Text></> : null}
        {doc.highlights.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 18 }}>
            {doc.highlights.map((h) => <Text key={h} style={{ fontSize: 9, fontWeight: 700, color: C.deep, backgroundColor: C.mint, padding: "4 9", borderRadius: 20 }}>{h}</Text>)}
          </View>
        )}
        <Text style={base.h2}>Day by day</Text>
        {doc.days.map((d, i) => (
          <View key={i} wrap={false} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ alignItems: "center", width: 26 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: i === doc.days.length - 1 && i > 0 ? C.orange : C.teal, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontSize: 10, fontWeight: 800 }}>{d.day}</Text>
              </View>
              {i < doc.days.length - 1 && <View style={{ width: 1.5, flexGrow: 1, backgroundColor: "#BFDCD6", minHeight: 14 }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: 14 }}>
              <Text style={[base.kicker, { color: C.teal }]}>Day {d.day}</Text>
              <Text style={{ fontSize: 12.5, fontWeight: 800, color: C.ink, marginBottom: 3 }}>{d.title}</Text>
              {d.text ? <Text>{d.text}</Text> : null}
            </View>
          </View>
        ))}
        <View style={{ marginTop: 10 }}><Text style={base.h2}>What’s included</Text><Lists doc={doc} accent={C.teal} /></View>
        <GoodToKnow doc={doc} bg="#fff" />
        <Contact doc={doc} accent={C.teal} />
        <Footer doc={doc} />
      </Page>
    </Document>
  );
}

/* ---------- 2. Modern Minimal ---------- */
function Minimal({ doc }: { doc: ItineraryDoc }) {
  return (
    <Document title={`${doc.title} — itinerary`} author={doc.company.name} creator="Tour Companies in Kenya">
      <Page size="A4" style={[base.page, { padding: "36 40 50 40" }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {doc.company.logo && <Image src={doc.company.logo} style={{ width: 26, height: 26, borderRadius: 6 }} />}
            <Text style={{ fontSize: 10, fontWeight: 800, color: C.ink }}>{doc.company.name}</Text>
          </View>
          <Text style={[base.kicker, { color: C.teal }]}>Itinerary</Text>
        </View>
        {doc.cover && <Image src={doc.cover} style={{ width: "100%", height: 250, objectFit: "cover", borderRadius: 14 }} />}
        <Text style={{ fontSize: 30, fontWeight: 800, color: C.ink, marginTop: 20, lineHeight: 1.1 }}>{doc.title}</Text>
        <View style={{ height: 2, width: 48, backgroundColor: C.teal, marginVertical: 12 }} />
        {doc.summary ? <Text style={{ fontSize: 12, color: C.body, marginBottom: 14 }}>{doc.summary}</Text> : null}
        <Facts doc={doc} tone="light" />
        {doc.overview ? <Text style={{ marginTop: 16 }}>{doc.overview}</Text> : null}
        <Prepared doc={doc} color={C.muted} />
        <Footer doc={doc} />
      </Page>

      <Page size="A4" style={[base.page, { padding: "40 40 50 40" }]}>
        <Text style={[base.kicker, { color: C.teal }]}>The plan</Text>
        <Text style={[base.h2, { fontSize: 22 }]}>Day by day</Text>
        {doc.days.map((d, i) => (
          <View key={i} wrap={false} style={{ flexDirection: "row", gap: 16, paddingVertical: 12, borderTop: `1 solid ${C.line}` }}>
            <Text style={{ width: 54, fontSize: 30, fontWeight: 800, color: "#BFDCD6", lineHeight: 1 }}>{String(d.day).padStart(2, "0")}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: 800, color: C.ink, marginBottom: 3 }}>{d.title}</Text>
              {d.text ? <Text>{d.text}</Text> : null}
            </View>
          </View>
        ))}
        {doc.highlights.length > 0 && (
          <View wrap={false} style={{ marginTop: 14, paddingTop: 12, borderTop: `1 solid ${C.line}` }}>
            <Text style={[base.kicker, { color: C.teal, marginBottom: 6 }]}>Highlights</Text>
            {doc.highlights.map((h) => <View key={h} style={{ flexDirection: "row", gap: 6, marginBottom: 3 }}><View style={{ marginTop: 2.5 }}><Tick /></View><Text>{h}</Text></View>)}
          </View>
        )}
        <View style={{ marginTop: 14, paddingTop: 12, borderTop: `1 solid ${C.line}` }}><Lists doc={doc} accent={C.teal} /></View>
        <GoodToKnow doc={doc} bg={C.cream} />
        <Contact doc={doc} accent={C.ink} />
        <Footer doc={doc} />
      </Page>
    </Document>
  );
}

/* ---------- 3. Travel Journal ---------- */
function Journal({ doc }: { doc: ItineraryDoc }) {
  return (
    <Document title={`${doc.title} — itinerary`} author={doc.company.name} creator="Tour Companies in Kenya">
      <Page size="A4" style={[base.page, { backgroundColor: C.green, padding: "40 40 50 40", color: "#fff" }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={[base.kicker, { color: "#FFB18D" }]}>{doc.duration}</Text>
          <Text style={{ fontSize: 10, fontWeight: 700 }}>{doc.company.name}</Text>
        </View>
        <Text style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.05, marginTop: 26, color: "#fff" }}>{doc.title}</Text>
        <View style={{ height: 4, width: 60, backgroundColor: C.orange, marginTop: 14, borderRadius: 2 }} />
        {doc.summary ? <Text style={{ fontSize: 12, color: "#ffffffd9", marginTop: 14, maxWidth: 420 }}>{doc.summary}</Text> : null}
        {doc.cover && (
          <View style={{ marginTop: 24, padding: 8, backgroundColor: "#fff", borderRadius: 6, transform: "rotate(-1.5deg)" }}>
            <Image src={doc.cover} style={{ width: "100%", height: 260, objectFit: "cover", borderRadius: 3 }} />
          </View>
        )}
        <View style={{ marginTop: 24 }}><Facts doc={doc} tone="dark" /></View>
        <Prepared doc={doc} color="#ffffff99" />
        <Footer doc={doc} dark />
      </Page>

      <Page size="A4" style={[base.page, { backgroundColor: "#FFFDF8", padding: "40 40 50 40" }]}>
        {doc.overview ? <><Text style={[base.h2, { color: C.green }]}>The journey</Text><Text style={{ marginBottom: 14 }}>{doc.overview}</Text></> : null}
        {doc.photos.length > 0 && (
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 18 }}>
            {doc.photos.slice(0, 3).map((ph, i) => <Image key={i} src={ph} style={{ flex: 1, height: 110, objectFit: "cover", borderRadius: 6 }} />)}
          </View>
        )}
        {doc.days.map((d, i) => (
          <View key={i} wrap={false} style={{ marginBottom: 10, padding: 14, borderRadius: 10, backgroundColor: "#fff", border: `1 solid ${C.line}`, flexDirection: "row", gap: 12 }}>
            <View style={{ backgroundColor: C.orangeSoft, borderRadius: 8, paddingVertical: 6, width: 46, alignItems: "center", alignSelf: "flex-start" }}>
              <Text style={{ fontSize: 7, fontWeight: 700, color: C.orange, letterSpacing: 1 }}>DAY</Text>
              <Text style={{ fontSize: 18, fontWeight: 800, color: C.orange, lineHeight: 1 }}>{d.day}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: 800, color: C.green, marginBottom: 3 }}>{d.title}</Text>
              {d.text ? <Text>{d.text}</Text> : null}
            </View>
          </View>
        ))}
        <View style={{ marginTop: 8 }}><Lists doc={doc} accent={C.deep} /></View>
        <GoodToKnow doc={doc} bg={C.orangeSoft} />
        <Contact doc={doc} accent={C.orange} />
        <Footer doc={doc} />
      </Page>
    </Document>
  );
}

export function ItineraryPdf({ doc, template }: { doc: ItineraryDoc; template: TemplateId }) {
  if (template === "minimal") return <Minimal doc={doc} />;
  if (template === "journal") return <Journal doc={doc} />;
  return <Safari doc={doc} />;
}
