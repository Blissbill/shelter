import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md focus-visible:outline-2 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default: "primary",
        ghost: "bg-transparent",
        outline: "border border-stone-600",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  className,
  variant,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      className={twMerge(clsx(buttonVariants({ variant }), className))}
      {...props}
    />
  );
}
