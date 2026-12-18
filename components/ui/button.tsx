import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonStyles = cva("btn", {
  variants: {
    variant: {
      primary: "btn-primary",
      dark: "btn-dark",
      outline: "btn-outline",
      ghost: "btn-ghost",
      danger: "btn border-ink bg-red-700 text-ivory hover:bg-red-800",
    },
    size: {
      sm: "btn-sm",
      md: "",
      lg: "px-8 py-4 text-[14px]",
      icon: "h-11 w-11 p-0",
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles>;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, ...props },
  ref
) {
  return <button ref={ref} className={cn(buttonStyles({ variant, size }), className)} {...props} />;
});

export function ButtonLink({
  href,
  className,
  variant,
  size,
  children,
  ...rest
}: { href: string; children: React.ReactNode; className?: string } & VariantProps<typeof buttonStyles> &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const internal = href.startsWith("/") && !href.startsWith("//");
  const cls = cn(buttonStyles({ variant, size }), className);
  if (internal) {
    return (
      <Link href={href} className={cls} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" {...rest}>
      {children}
    </a>
  );
}
