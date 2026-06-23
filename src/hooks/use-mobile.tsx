import * as React from "react"

const MOBILE_BREAKPOINT = 768

/**
 * Hook to detect if the viewport is mobile-sized.
 * Uses matchMedia to reactively track screen size changes.
 * @returns true if viewport width is below the mobile breakpoint, false if above, undefined during SSR
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
