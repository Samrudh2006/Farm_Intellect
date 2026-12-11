import * as React from "react";
import * as CountUpModule from "react-countup";

/**
 * react-countup v6 is a CommonJS package whose component arrives as
 * `exports.default`. In the production bundle the module namespace is what the
 * import resolves to, so rendering it directly threw React error #130
 * ("Element type is invalid ... got: object") and took the whole admin
 * intelligence page down. This wrapper resolves the component at runtime and,
 * if the shape is ever something it does not recognise, renders the number
 * itself rather than crashing the page.
 */
export type CountUpProps = {
  end: number;
  start?: number;
  duration?: number;
  decimals?: number;
  separator?: string;
  delay?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
};

type Candidate = React.ComponentType<CountUpProps> | undefined;

const moduleShape = CountUpModule as unknown as {
  default?: unknown;
  CountUp?: unknown;
} & Record<string, unknown>;

const candidate = ((): Candidate => {
  const shapes = [moduleShape, moduleShape.default, moduleShape.CountUp];
  for (const shape of shapes) {
    if (typeof shape === "function") return shape as React.ComponentType<CountUpProps>;
  }
  return undefined;
})();

const formatFallback = ({ end, decimals = 0, separator }: CountUpProps) => {
  const fixed = end.toFixed(decimals);
  if (!separator) return fixed;
  const [whole, fraction] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return fraction ? `${grouped}.${fraction}` : grouped;
};

export const CountUp = (props: CountUpProps) => {
  if (candidate) return React.createElement(candidate, props);
  return React.createElement(
    "span",
    { className: props.className },
    `${props.prefix ?? ""}${formatFallback(props)}${props.suffix ?? ""}`,
  );
};
