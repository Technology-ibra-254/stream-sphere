import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./SplashScreen.css";

interface SplashScreenProps {
  onComplete?: () => void;
  ready?: boolean;
  minMs?: number;
  maxWaitMs?: number;
}

// Arched iBliX wordmark, traced from the reference design, one path per letter.
const LETTERS = [
  "M221.2 892.0L183.6 896.1L179.6 897.5L178.9 898.8L178.9 993.4L180.1 995.1L219.5 989.4L222.2 988.2L222.5 896.0L222.2 892.8ZM222.0 854.5L220.1 852.0L215.4 850.0L186.6 852.6L183.8 853.6L178.8 859.2L179.2 877.5L182.8 880.9L209.6 878.5L220.2 876.0L222.8 872.6Z",
  "M381.1 848.6L377.1 845.9L369.2 842.6L353.4 839.6L296.8 841.8L265.9 844.0L261.6 845.2L261.1 981.2L261.9 983.4L307.2 979.5L352.8 977.2L361.2 975.9L378.1 970.2L386.9 964.4L395.1 955.0L399.1 942.9L399.0 931.0L396.2 921.6L391.4 914.6L385.1 909.5L371.5 903.9L372.2 902.5L383.0 896.4L386.1 893.0L390.5 885.2L392.2 878.5L392.4 870.1L391.2 863.9L388.1 856.8ZM357.2 928.8L358.4 932.6L358.1 939.2L355.4 945.1L350.2 949.6L338.5 952.9L307.1 954.6L303.6 953.8L303.8 922.5L304.9 921.0L341.9 918.9L350.2 921.6ZM351.1 871.5L352.5 875.5L352.2 883.1L350.5 887.4L344.2 892.5L332.6 895.2L307.8 896.5L303.9 895.9L303.5 869.4L304.5 866.5L337.1 864.4L347.2 867.4Z",
  "M429.8 846.5L428.8 850.4L428.6 973.5L431.4 975.2L466.2 975.9L468.1 973.8L468.1 848.6L467.1 847.4Z",
  "M498.2 883.8L497.1 885.4L497.1 976.1L499.5 978.0L534.4 979.6L535.8 977.5L535.6 885.9L533.8 884.8ZM497.5 846.5L497.2 864.4L500.5 868.5L533.0 870.1L535.9 867.2L535.9 848.6L532.2 844.4L516.6 842.6L501.5 842.8Z",
  "M561.6 857.6L561.8 860.4L597.2 918.4L599.0 922.8L557.6 981.2L560.5 982.4L595.8 985.6L619.8 952.6L640.9 991.4L681.6 998.5L685.2 998.4L685.9 997.2L642.2 925.2L645.4 919.6L675.2 880.2L683.4 868.4L683.9 866.1L678.4 864.6L644.8 861.6L623.5 893.1L621.2 895.1L618.8 892.2L600.2 860.0L576.2 857.9Z",
];

// The X leads, so no letter ever has to pass through one already in place.
const STAGGER_S = 0.3;

const EXIT_MS = 600;

/**
 * Splash: the letters of iBliX are pulled in one by one from the left while the ring
 * spins,
 * then the whole screen fades into the app.
 */
export const SplashScreen = ({
  onComplete,
  ready = true,
  minMs = 3600,
  maxWaitMs = 9000,
}: SplashScreenProps) => {
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const leaving = timedOut || (minElapsed && ready);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const min = setTimeout(() => setMinElapsed(true), minMs);
    const max = setTimeout(() => setTimedOut(true), maxWaitMs);
    return () => {
      clearTimeout(min);
      clearTimeout(max);
    };
  }, [minMs, maxWaitMs]);

  useEffect(() => {
    if (!leaving) return;
    const done = setTimeout(() => onCompleteRef.current?.(), EXIT_MS);
    return () => clearTimeout(done);
  }, [leaving]);

  return (
    <div
      className={`iblix-splash keep-icon-bg${leaving ? " iblix-splash--leaving" : ""}`}
      role="status"
      aria-label="Loading iBliX"
    >
      {/* viewBox is centred on the screen's midpoint, matching the reference */}
      <svg className="iblix-splash__art" viewBox="0 638 838 600" aria-hidden="true">
        {LETTERS.map((d, i) => (
          <path
            key={i}
            className="iblix-splash__letter"
            style={{ "--delay": `${(LETTERS.length - 1 - i) * STAGGER_S}s` } as CSSProperties}
            d={d}
            fill="#fb000d"
            fillRule="evenodd"
          />
        ))}
        <path
          className="iblix-splash__ring"
          d="M 434.3 1150 A 35.5 35.5 0 1 0 457.5 1196.6"
          fill="none"
          stroke="#fb000d"
          strokeWidth="8"
        />
      </svg>
    </div>
  );
};
