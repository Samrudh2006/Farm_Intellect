import * as React from "react";
import * as CountUpModule from "react-countup";

/**
 * react-countup v6 ships a default export, but the production bundle resolves
 * the module namespace instead, so `import CountUp from "react-countup"` gave
 * React an object and the admin intelligence pages died with React error #130
 * ("Element type is invalid ... got: object"). Resolving the default at runtime
 * works whether the bundler hands us the component or the namespace.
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

const ResolvedCountUp = (((CountUpModule as unknown as { default?: unknown }).default ??
  CountUpModule) as unknown) as React.ComponentType<CountUpProps>;

export const CountUp = (props: CountUpProps) => React.createElement(ResolvedCountUp, props);
