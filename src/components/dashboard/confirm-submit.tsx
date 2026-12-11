"use client";
import { Button } from "@/components/ui/button";

/** Submit button that asks before a destructive action. */
export function ConfirmSubmit({ message, children, ...rest }: { message: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button type="submit" {...rest} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </Button>
  );
}
