"use client";

import { lazy, Suspense, type ComponentProps } from "react";
import { Label } from "@/components/ui/label";

const Editor = lazy(() => import("./rich-editor-impl").then(({ RichEditor }) => ({ default: RichEditor })));

export function RichEditor(props: ComponentProps<typeof Editor>) {
  // Preserve the field if the form is submitted before the editor loads.
  const fallback = (
    <div aria-busy="true">
      {props.label && <Label>{props.label}</Label>}
      <input type="hidden" name={props.name} value={props.defaultValue ?? ""} />
      <div className="rounded-xl border bg-white p-4 text-sm text-muted" role="status"
        style={{ minHeight: props.minHeight ?? 240 }}>
        Loading editor…
      </div>
    </div>
  );
  return <Suspense fallback={fallback}><Editor {...props} /></Suspense>;
}
