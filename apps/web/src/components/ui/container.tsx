import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cx } from "./cx";

type Props<T extends ElementType> = {
  as?: T;
} & ComponentPropsWithoutRef<T>;

/**
 * Centres content at --page-max with the fluid page margin. Use one per
 * section; put background colours on the section, not the container.
 */
export function Container<T extends ElementType = "div">({
  as,
  className,
  ...props
}: Props<T>) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      className={cx(
        "mx-auto w-full max-w-(--page-max) px-(--space-page)",
        className,
      )}
      {...props}
    />
  );
}
