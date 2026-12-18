import { useEffect, useState } from 'react';

export enum Breakpoint {
  Mobile,
  TabletSmall,
  Tablet,
  Desktop,
  DesktopLarge,
}

const BREAKPOINT_MAX_WIDTH = {
  mobile: 375,
  tabletSmall: 640,
  tablet: 961,
  desktop: 1400,
} as const;

function resolveBreakpoint(width: number): Breakpoint {
  if (width <= BREAKPOINT_MAX_WIDTH.mobile) return Breakpoint.Mobile;
  if (width <= BREAKPOINT_MAX_WIDTH.tabletSmall) return Breakpoint.TabletSmall;
  if (width <= BREAKPOINT_MAX_WIDTH.tablet) return Breakpoint.Tablet;
  if (width <= BREAKPOINT_MAX_WIDTH.desktop) return Breakpoint.Desktop;
  return Breakpoint.DesktopLarge;
}

export function useBreakpoint() {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(Breakpoint.Mobile);

  useEffect(() => {
    const handleResize = () => {
      setBreakpoint(resolveBreakpoint(window.innerWidth));
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return breakpoint;
}
