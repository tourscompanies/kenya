import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { ItineraryPdf } from "./templates";
import type { ItineraryDoc, TemplateId } from "./data";

export async function renderItinerary(doc: ItineraryDoc, template: TemplateId): Promise<Buffer> {
  return renderToBuffer(<ItineraryPdf doc={doc} template={template} />);
}

export function pdfFileName(slug: string) {
  return `${slug.replace(/[^a-z0-9-]/gi, "").slice(0, 80) || "itinerary"}-itinerary.pdf`;
}
