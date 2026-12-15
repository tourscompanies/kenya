"use client";

import { useEffect } from "react";

/*
 * Lays the itinerary out as real A4 pages just before it is printed or saved as PDF.
 *
 * The on-screen itinerary (".itin[data-print-source]") is copied block by block into fixed 210×297mm
 * pages. A block that does not fit goes to the next page; a day list, card grid or schedule table is
 * split between pages instead of leaving a gap. If shrinking the content slightly (to 86% at most)
 * saves a page, it does: a short trip fits on one page. The last page is filled to the bottom with the
 * paper colour and the booking band sits at its foot, so there is never a blank strip or blank page.
 */

/** Containers whose children may be split across pages. */
const FLOW = ".days, .daygrid, .schedule tbody, .lists, .scrap, .pl-days";
const ZOOMS = [1, 0.95, 0.9, 0.86];

function mmToPx() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;left:-9999px;width:100mm;height:1px";
  document.body.appendChild(probe);
  const px = probe.getBoundingClientRect().width / 100;
  probe.remove();
  return px;
}

type Page = { el: HTMLDivElement; inner: HTMLDivElement };

function layout(host: HTMLElement, blocks: HTMLElement[], zoom: number, mm: number) {
  host.innerHTML = "";
  const pages: Page[] = [];
  const newPage = () => {
    const el = document.createElement("div");
    el.className = `ppage${pages.length === 0 ? " first" : ""}`;
    const inner = document.createElement("div");
    inner.className = "sheet pinner";
    inner.style.width = `${210 / zoom}mm`;
    inner.style.zoom = String(zoom);
    el.appendChild(inner);
    host.appendChild(el);
    const page = { el, inner };
    pages.push(page);
    return page;
  };
  // Content must end above the page's bottom padding (8mm).
  const fits = (pg: Page) => pg.inner.getBoundingClientRect().bottom <= pg.el.getBoundingClientRect().top + 289 * mm + 0.5;

  let page = newPage();
  for (let i = 0; i < blocks.length; i++) {
    const src = blocks[i];
    // The booking band and the small footer stay together.
    const group = src.classList.contains("booking") && blocks[i + 1]?.classList.contains("footer") ? [src, blocks[++i]] : [src];
    const clones = group.map((b) => b.cloneNode(true) as HTMLElement);
    clones.forEach((c) => page.inner.appendChild(c));
    if (fits(page)) continue;
    clones.forEach((c) => c.remove());

    // Try to split a long list inside this block between this page and the next.
    const flowSrc = group.length === 1 ? src.querySelector<HTMLElement>(FLOW) : null;
    if (flowSrc && flowSrc.children.length > 1) {
      const items = Array.from(flowSrc.children) as HTMLElement[];
      let start = 0;
      let first = true;
      while (start < items.length) {
        const part = src.cloneNode(true) as HTMLElement;
        const flow = part.querySelector<HTMLElement>(FLOW)!;
        flow.innerHTML = "";
        if (!first) part.querySelector(".section-head")?.remove();
        // Keep the day numbers right when a list continues on a new page.
        if (flow.tagName === "OL") flow.setAttribute("start", String(start + 1));
        page.inner.appendChild(part);
        let placed = 0;
        for (let k = start; k < items.length; k++) {
          const item = items[k].cloneNode(true) as HTMLElement;
          flow.appendChild(item);
          if (!fits(page)) { item.remove(); break; }
          placed++;
        }
        const pageHasOther = page.inner.children.length > 1;
        if (placed === 0) {
          part.remove();
          if (!pageHasOther) { // even one item does not fit on an empty page: place it anyway
            page.inner.appendChild(part);
            flow.appendChild(items[start].cloneNode(true));
            start++;
          }
          page = newPage();
          continue;
        }
        start += placed;
        first = false;
        if (start < items.length) page = newPage();
      }
      continue;
    }

    page = page.inner.children.length ? newPage() : page;
    clones.forEach((c) => page.inner.appendChild(c));
  }
  if (pages.length > 1 && pages[pages.length - 1].inner.children.length === 0) {
    pages.pop()!.el.remove();
  }
  return pages;
}

/** Builds the pages; returns how many. Exposed as window.__itinPaginate for testing. */
export function paginate(): number {
  const source = document.querySelector<HTMLElement>(".itin[data-print-source]");
  const sheet = source?.querySelector<HTMLElement>(".sheet");
  if (!source || !sheet) return 0;
  let host = document.getElementById("itin-pages");
  if (!host) {
    host = document.createElement("div");
    host.id = "itin-pages";
    document.body.appendChild(host);
  }
  host.className = `${source.className.replace(/\bpaged\b/, "")} paged`.trim();
  host.setAttribute("style", source.getAttribute("style") ?? "");
  const blocks = Array.from(sheet.children) as HTMLElement[];
  const mm = mmToPx();

  // Find the fewest pages, then the largest size that still gives that many.
  let best = { zoom: 1, count: Infinity };
  for (const z of ZOOMS) {
    const n = layout(host, blocks, z, mm).length;
    if (n < best.count) best = { zoom: z, count: n };
    if (n === 1) break;
  }
  const pages = layout(host, blocks, best.zoom, mm);

  // Last page: fill to the bottom and put the booking band at its foot.
  const last = pages[pages.length - 1];
  if (last) {
    last.el.classList.add("end");
    const avail = last.el.getBoundingClientRect().bottom - last.inner.getBoundingClientRect().top;
    last.inner.style.minHeight = `${avail / best.zoom}px`;
  }
  document.body.classList.add("itin-paged");
  return pages.length;
}

export function unpaginate() {
  document.body.classList.remove("itin-paged");
  const host = document.getElementById("itin-pages");
  if (host) host.innerHTML = "";
}

/** Mount once on the itinerary page. */
export function PrintPages() {
  useEffect(() => {
    const before = () => { try { paginate(); } catch { unpaginate(); } };
    const after = () => unpaginate();
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    (window as unknown as { __itinPaginate?: () => number }).__itinPaginate = paginate;
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      unpaginate();
      document.getElementById("itin-pages")?.remove();
    };
  }, []);
  return null;
}
