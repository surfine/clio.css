// The framework seam for clio.css-preact: packages/components imports "clio-jsx", which the
// Preact build, tsconfig and Vitest project resolve to this file.
import type { ComponentChildren, CSSProperties, JSX } from "preact";
export { useEffect, useId, useLayoutEffect, useRef } from "preact/hooks";
export type Node = ComponentChildren;
export type Style = string | CSSProperties;
/** A native element's attributes, as this framework types them. The components join class names, so
 * `class` and `className` are strings here, not signals. */
export type Attrs<T extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[T] & { class?: string | undefined; className?: string | undefined };
