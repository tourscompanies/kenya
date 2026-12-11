"use client";
import { bulkReview } from "@/app/actions/bulk";
import { Bulk, type BulkOp } from "./bulk";

/** Bulk wrapper for request queues reviewed through their database functions. */
export function BulkReview({ kind, ops, children }: { kind: "listing_claims" | "memberships" | "verifications" | "rank_claims"; ops: BulkOp[]; children: React.ReactNode }) {
  return <Bulk ops={ops} run={(ids, op) => bulkReview(kind, ids, op)}>{children}</Bulk>;
}
