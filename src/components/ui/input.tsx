import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "flex h-12 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-[#98a2b3] focus-visible:border-brand focus-visible:shadow-[0_0_0_4px_#0d948222] disabled:opacity-50 aria-[invalid=true]:border-[#d02228]";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldClass, className)} {...props} />
));
Input.displayName = "Input";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldClass, "h-auto min-h-24 py-2.5 leading-relaxed", className)} {...props} />
));
Textarea.displayName = "Textarea";

const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentProps<"select">>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn(fieldClass, "pr-8", className)} {...props} />
));
NativeSelect.displayName = "NativeSelect";

export { Input, Textarea, NativeSelect };
