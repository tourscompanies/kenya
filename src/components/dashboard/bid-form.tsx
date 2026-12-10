"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { placeBid } from "@/app/actions/bids";
import { NativeSelect, Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BidForm({ categories, counties }: { categories: { slug: string; name: string }[]; counties: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(placeBid, undefined);
  const [board, setBoard] = useState("overall");
  const [scope, slug] = board.includes(":") ? board.split(":") : ["overall", ""];
  return (
    <form action={action} className="grid gap-4 md:grid-cols-[1fr_200px_auto] md:items-end">
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="scopeSlug" value={slug} />
      <div>
        <Label htmlFor="board">Board</Label>
        <NativeSelect id="board" value={board} onChange={(e) => setBoard(e.target.value)}>
          <option value="overall">Overall</option>
          <optgroup label="Category boards">{categories.map((c) => <option key={c.slug} value={`category:${c.slug}`}>{c.name}</option>)}</optgroup>
          <optgroup label="County boards">{counties.map((c) => <option key={c.slug} value={`county:${c.slug}`}>{c.name}</option>)}</optgroup>
        </NativeSelect>
      </div>
      <div>
        <Label htmlFor="amount">Amount (KSh)</Label>
        <Input id="amount" name="amount" type="number" min={100} step={100} defaultValue={1000} required />
      </div>
      <Button type="submit" variant="accent" disabled={pending}>{pending ? "Sending…" : "Place bid"}</Button>
      {state?.message && <p className={`md:col-span-3 rounded-lg p-3 text-sm ${state.ok ? "bg-brand-mint text-brand-deep" : "bg-accent-soft text-[#a51b21]"}`}>{state.message}</p>}
    </form>
  );
}
