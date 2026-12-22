// The framework seam for clio.css-react: packages/components imports "clio-jsx", which the
// React build, tsconfig and Vitest project resolve to this file.
import type { CSSProperties, JSX, ReactNode } from "react";
export { useEffect, useId, useLayoutEffect, useRef } from "react";
export type Node = ReactNode;
export type Style = CSSProperties;
/** A native element's attributes, as this framework types them. `class` is Preact's; React has className. */
export type Attrs<T extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[T] & { class?: undefined };
