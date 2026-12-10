"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NearMeButton() {
  const router = useRouter();
  const params = useSearchParams();
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const active = params.has("lat");
  return (
    <div>
      <Button
        type="button"
        variant={active ? "default" : "outline"}
        size="sm"
        className="w-full"
        disabled={state === "busy"}
        onClick={() => {
          const next = new URLSearchParams(params);
          if (active) {
            ["lat", "lng", "radius"].forEach((k) => next.delete(k));
            router.push(`/companies?${next}`);
            return;
          }
          if (!navigator.geolocation) return setState("error");
          setState("busy");
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              next.set("lat", pos.coords.latitude.toFixed(4));
              next.set("lng", pos.coords.longitude.toFixed(4));
              next.set("radius", next.get("radius") ?? "100");
              next.delete("loc");
              setState("idle");
              router.push(`/companies?${next}`);
            },
            () => setState("error"),
            { timeout: 10000 },
          );
        }}
      >
        <LocateFixed /> {active ? "Clear “near me”" : state === "busy" ? "Finding you…" : "Companies near me"}
      </Button>
      {state === "error" && <p className="mt-1.5 text-xs text-accent">Your location isn’t available. Choose a town instead.</p>}
    </div>
  );
}
