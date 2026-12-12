import { Body, Button, Column, Container, Font, Head, Heading, Hr, Html, Img, Link, Preview, Row, Section, Text } from "react-email";
import type { CSSProperties, ReactNode } from "react";

/** Brand kit for every email. Inline styles only: email clients ignore most stylesheets. */
export const brand = {
  teal: "#0D9482",
  tealDeep: "#075E53",
  mint: "#E3F4F1",
  orange: "#EF4300",
  orangeSoft: "#FDEEE6",
  ink: "#14231A",
  body: "#3D4A40",
  muted: "#6B7A70",
  line: "#E6EBE3",
  paper: "#F3F6F4",
  gold: "#F4B400",
};

const font = "Poppins, 'Segoe UI', Helvetica, Arial, sans-serif";

export function siteBase() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.tourcompaniesinkenya.co.ke").replace(/\/$/, "");
}

type LayoutProps = {
  preview: string;
  /** Small coloured label above the heading, e.g. "New enquiry". */
  eyebrow?: string;
  heading: string;
  /** Hero colour: teal for most mail, orange for action needed, gold for good news. */
  tone?: "teal" | "orange" | "gold";
  children: ReactNode;
  /** Extra footer line, e.g. why they got the email or an unsubscribe link. */
  footerNote?: ReactNode;
};

export function EmailLayout({ preview, eyebrow, heading, tone = "teal", children, footerNote }: LayoutProps) {
  const base = siteBase();
  const hero = tone === "orange" ? { bg: brand.orange, eyebrow: "#FFD9C7" } : tone === "gold" ? { bg: "#0B7B6C", eyebrow: "#FFE08A" } : { bg: brand.teal, eyebrow: "#B9ECE3" };
  return (
    <Html lang="en">
      <Head>
        <Font fontFamily="Poppins" fallbackFontFamily={["Helvetica", "Arial"] as never} webFont={{ url: "https://fonts.gstatic.com/s/poppins/v22/pxiEyp8kv8JHgFVrJJfecg.woff2", format: "woff2" }} fontWeight={400} fontStyle="normal" />
        <Font fontFamily="Poppins" fallbackFontFamily={["Helvetica", "Arial"] as never} webFont={{ url: "https://fonts.gstatic.com/s/poppins/v22/pxiByp8kv8JHgFVrLCz7Z1xlFQ.woff2", format: "woff2" }} fontWeight={700} fontStyle="normal" />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Body style={{ margin: 0, backgroundColor: brand.paper, fontFamily: font, color: brand.body, padding: "28px 0" }}>
        <Preview>{preview}</Preview>
        <Container style={{ maxWidth: 600, width: "100%", margin: "0 auto", padding: "0 12px" }}>
          {/* Logo bar */}
          <Section style={{ padding: "4px 8px 18px" }}>
            <Row>
              <Column>
                <Link href={base}>
                  <Img src={`${base}/brand/logo.png`} width="150" height="56" alt="Tour Companies in Kenya" style={{ display: "block", height: 56, width: 150 }} />
                </Link>
              </Column>
              <Column align="right" style={{ fontSize: 12, color: brand.muted }}>
                <Link href={`${base}/companies`} style={{ color: brand.teal, fontWeight: 700, textDecoration: "none" }}>Find a company →</Link>
              </Column>
            </Row>
          </Section>

          {/* Card */}
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: 22, overflow: "hidden", border: `1px solid ${brand.line}` }}>
            <Section style={{ backgroundColor: hero.bg, padding: "34px 36px 30px" }}>
              {eyebrow && <Text style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, letterSpacing: "1.6px", textTransform: "uppercase", color: hero.eyebrow }}>{eyebrow}</Text>}
              <Heading as="h1" style={{ margin: 0, fontSize: 27, lineHeight: "34px", fontWeight: 700, color: "#FFFFFF", letterSpacing: "-0.3px" }}>{heading}</Heading>
            </Section>
            <Section style={{ padding: "30px 36px 34px" }}>{children}</Section>
          </Section>

          {/* Footer */}
          <Section style={{ padding: "26px 16px 8px", textAlign: "center" }}>
            <Text style={{ margin: "0 0 10px", fontSize: 13 }}>
              <Link href={`${base}/companies`} style={footLink}>Tour companies</Link>
              <span style={dot}>·</span>
              <Link href={`${base}/packages`} style={footLink}>Packages</Link>
              <span style={dot}>·</span>
              <Link href={`${base}/hotels`} style={footLink}>Hotels</Link>
              <span style={dot}>·</span>
              <Link href={`${base}/blog`} style={footLink}>Travel guides</Link>
            </Text>
            <Text style={{ margin: "0 0 6px", fontSize: 12, lineHeight: "18px", color: brand.muted }}>
              Tour Companies in Kenya connects travellers with safari operators, travel agencies, hotels and car hire across all 47 counties. No booking fees.
            </Text>
            {footerNote && <Text style={{ margin: "0 0 6px", fontSize: 12, lineHeight: "18px", color: brand.muted }}>{footerNote}</Text>}
            <Text style={{ margin: 0, fontSize: 12, color: "#9AA79E" }}>© {new Date().getFullYear()} Tour Companies in Kenya</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const footLink: CSSProperties = { color: brand.tealDeep, fontWeight: 700, textDecoration: "none" };
const dot: CSSProperties = { color: "#B5C0B8", padding: "0 8px" };

/* ---------- Building blocks ---------- */

export function P({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <Text style={{ margin: "0 0 16px", fontSize: 15, lineHeight: "25px", color: brand.body, ...style }}>{children}</Text>;
}

export function Greeting({ name }: { name?: string | null }) {
  const first = name?.trim().split(/\s+/)[0];
  return <P style={{ fontSize: 16, color: brand.ink, fontWeight: 700 }}>{first ? `Hi ${first},` : "Hello,"}</P>;
}

export function CTA({ href, children, color = "teal" }: { href: string; children: ReactNode; color?: "teal" | "orange" }) {
  const bg = color === "orange" ? brand.orange : brand.teal;
  return (
    <Section style={{ margin: "8px 0 22px" }}>
      <Button href={href} style={{ backgroundColor: bg, color: "#FFFFFF", fontSize: 15, fontWeight: 700, textDecoration: "none", borderRadius: 12, padding: "15px 28px", display: "inline-block", boxSizing: "border-box" }}>
        {children}
      </Button>
    </Section>
  );
}

/** Two-column label/value list in a soft panel. Empty values are skipped. */
export function Details({ rows }: { rows: [string, string | number | null | undefined][] }) {
  const list = rows.filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (!list.length) return null;
  return (
    <Section style={{ backgroundColor: "#F7FAF8", border: `1px solid ${brand.line}`, borderRadius: 16, padding: "6px 20px", margin: "4px 0 22px" }}>
      {list.map(([k, v], i) => (
        <Row key={k} style={{ borderTop: i ? `1px solid ${brand.line}` : "none" }}>
          <Column style={{ width: "38%", padding: "11px 0", fontSize: 13, color: brand.muted, verticalAlign: "top" }}>{k}</Column>
          <Column style={{ padding: "11px 0", fontSize: 14, fontWeight: 700, color: brand.ink, verticalAlign: "top" }}>{String(v)}</Column>
        </Row>
      ))}
    </Section>
  );
}

/** Quoted message from a traveller, keeping their line breaks. */
export function Quote({ children, label }: { children: string; label?: string }) {
  return (
    <Section style={{ margin: "0 0 22px", borderLeft: `4px solid ${brand.orange}`, backgroundColor: brand.orangeSoft, borderRadius: "0 14px 14px 0", padding: "14px 18px" }}>
      {label && <Text style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: brand.orange }}>{label}</Text>}
      <Text style={{ margin: 0, fontSize: 14, lineHeight: "22px", color: brand.ink, whiteSpace: "pre-wrap" }}>{children}</Text>
    </Section>
  );
}

/** Numbered "what happens next" steps. */
export function Steps({ title, items }: { title: string; items: string[] }) {
  return (
    <Section style={{ margin: "6px 0 18px" }}>
      <Text style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", color: brand.teal }}>{title}</Text>
      {items.map((t, i) => (
        <Row key={t} style={{ marginBottom: 10 }}>
          <Column style={{ width: 38, verticalAlign: "top" }}>
            <div style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: brand.mint, color: brand.tealDeep, fontSize: 13, fontWeight: 700, lineHeight: "28px", textAlign: "center" }}>{i + 1}</div>
          </Column>
          <Column style={{ fontSize: 14, lineHeight: "22px", color: brand.body, paddingTop: 3 }}>{t}</Column>
        </Row>
      ))}
    </Section>
  );
}

/** Highlighted tip or warning box. */
export function Note({ children, tone = "mint" }: { children: ReactNode; tone?: "mint" | "gold" }) {
  const s = tone === "gold" ? { bg: "#FFF6DC", bd: "#F1D58A", fg: "#6B4A00" } : { bg: brand.mint, bd: "#BFE5DD", fg: brand.tealDeep };
  return (
    <Section style={{ backgroundColor: s.bg, border: `1px solid ${s.bd}`, borderRadius: 14, padding: "14px 18px", margin: "4px 0 20px" }}>
      <Text style={{ margin: 0, fontSize: 13, lineHeight: "21px", color: s.fg }}>{children}</Text>
    </Section>
  );
}

/** One-time code shown large, for reauthentication. */
export function Code({ code }: { code: string }) {
  return (
    <Section style={{ textAlign: "center", backgroundColor: "#F7FAF8", border: `1px dashed ${brand.teal}`, borderRadius: 16, padding: "18px 0", margin: "6px 0 22px" }}>
      <Text style={{ margin: 0, fontSize: 32, letterSpacing: "10px", fontWeight: 700, color: brand.ink, fontFamily: "'SFMono-Regular', Menlo, Consolas, monospace" }}>{code}</Text>
    </Section>
  );
}

/** Fallback link under a button, for clients that block buttons. */
export function LinkFallback({ href }: { href: string }) {
  return (
    <>
      <Hr style={{ borderColor: brand.line, borderStyle: "solid", borderWidth: "1px 0 0", margin: "6px 0 16px" }} />
      <Text style={{ margin: 0, fontSize: 12, lineHeight: "19px", color: brand.muted }}>
        Button not working? Copy this link into your browser:<br />
        <Link href={href} style={{ color: brand.teal, wordBreak: "break-all" }}>{href}</Link>
      </Text>
    </>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={{ margin: "0 0 4px", fontSize: 13, lineHeight: "21px", color: brand.muted }}>{children}</Text>;
}
