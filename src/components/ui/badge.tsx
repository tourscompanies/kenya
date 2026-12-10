import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold", {
  variants: {
    variant: {
      default: "bg-brand-mint text-brand",
      sample: "bg-accent-soft text-[#a51b21]",
      muted: "bg-[#f0f4ee] text-[#4f6554]",
      warning: "bg-[#fff4e0] text-[#8a5300]",
      solid: "bg-brand text-white",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
