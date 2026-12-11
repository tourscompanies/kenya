import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[9px] text-sm font-bold transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-brand text-white hover:bg-brand-dark hover:-translate-y-0.5",
        accent: "bg-accent text-white hover:bg-accent-dark hover:-translate-y-0.5",
        outline: "border border-[#cbd4ca] bg-transparent text-brand hover:bg-brand-mint",
        white: "bg-white text-brand hover:bg-brand-mint",
        ghost: "text-ink hover:bg-brand-mint",
        dark: "bg-[#0f4f46] text-white hover:bg-brand-deep",
        destructive: "bg-accent-soft text-accent-dark hover:bg-[#fbd1bd]",
        link: "text-brand underline-offset-4 hover:underline px-0",
      },
      size: {
        default: "h-11 px-[18px]",
        sm: "h-9 px-3 text-xs",
        lg: "h-[52px] px-7 text-[15px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
