// useCountUp.ts — animate a number from 0 up to `target` over `duration` ms.
// Used for the big Home numbers so they "roll up" when the screen appears.
import { useEffect, useRef, useState } from 'react';

export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    startRef.current = null;

    // requestAnimationFrame calls `tick` ~60x/sec with a timestamp. Each call we
    // work out how far through the animation we are (0→1) and set the value.
    function tick(now: number) {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const t = Math.min(1, elapsed / duration); // progress 0..1
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic (fast then settle)
      setValue(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setValue(target); // land exactly on target
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf); // stop if target changes/unmounts
  }, [target, duration]);

  return value;
}
