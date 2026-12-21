import type { ComponentPropsWithoutRef, ElementType } from "react";

type Props<T extends ElementType> = {
  as?: T;
} & ComponentPropsWithoutRef<T>;

/** Hides content visually while keeping it available to assistive tech. */
export function VisuallyHidden<T extends ElementType = "span">({
  as,
  ...props
}: Props<T>) {
  const Tag = (as ?? "span") as ElementType;
  return <Tag className="sr-only" {...props} />;
}
