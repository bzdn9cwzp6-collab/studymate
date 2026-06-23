/**
 * Modern Design System
 * Inspired by Linear, Notion, Vercel, Stripe, Framer, Clerk, Supabase
 * 
 * Core Principles:
 * - Clean, minimal aesthetic
 * - Premium feel with subtle details
 * - Consistent spacing and typography
 * - Smooth micro-interactions
 * - Mobile-first responsive design
 */

// ============================================================================
// SPACING SCALE (based on 4px units)
// ============================================================================
export const SPACING = {
  xs: '4px',     // 1 unit
  sm: '8px',     // 2 units
  md: '12px',    // 3 units
  lg: '16px',    // 4 units
  xl: '24px',    // 6 units
  '2xl': '32px', // 8 units
  '3xl': '48px', // 12 units
  '4xl': '64px', // 16 units
} as const;

// ============================================================================
// TYPOGRAPHY SCALE
// ============================================================================
export const TYPOGRAPHY = {
  // Page Headers
  pageTitle: 'text-4xl md:text-5xl font-black tracking-tight',     // ~40px
  sectionTitle: 'text-3xl md:text-4xl font-black tracking-tight',   // ~32px
  
  // Card/Component Headers
  cardTitle: 'text-lg md:text-xl font-bold tracking-tight',         // ~18px
  subTitle: 'text-base md:text-lg font-semibold tracking-tight',    // ~16px
  
  // Body Text
  bodyLarge: 'text-base font-normal',                               // ~16px
  bodyRegular: 'text-sm font-normal',                               // ~14px
  bodySmall: 'text-xs font-normal',                                 // ~12px
  
  // Labels & Helpers
  label: 'text-sm font-semibold uppercase tracking-wide',           // ~12px
  caption: 'text-xs font-medium uppercase tracking-wider',          // ~11px
  hint: 'text-xs font-normal',                                      // ~11px
  
  // Code
  code: 'font-mono text-sm',                                        // ~14px
} as const;

// ============================================================================
// BORDER RADIUS SCALE
// ============================================================================
export const BORDER_RADIUS = {
  none: '0px',
  xs: '4px',
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '20px',
  '3xl': '24px',
  full: '9999px',
} as const;

// ============================================================================
// SHADOW SCALE (premium, subtle)
// ============================================================================
export const SHADOWS = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
} as const;

// ============================================================================
// ANIMATION CONSTANTS
// ============================================================================
export const ANIMATIONS = {
  // Transition durations (ms)
  duration: {
    fast: '150ms',
    base: '200ms',
    slow: '300ms',
    slower: '400ms',
  },
  // Easing functions
  easing: {
    easeOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.6, 1)',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    smooth: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
  },
  // Common transition classes
  transition: {
    fast: 'transition-all duration-150 ease-out',
    base: 'transition-all duration-200 ease-out',
    slow: 'transition-all duration-300 ease-out',
  },
} as const;

// ============================================================================
// COMPONENT STYLES
// ============================================================================
export const COMPONENT_STYLES = {
  // Card styling
  card: {
    base: 'rounded-xl border border-border/50 bg-card shadow-sm transition-all duration-200',
    hover: 'hover:shadow-md hover:border-border/80',
    interactive: 'cursor-pointer hover:shadow-md hover:border-border/80 hover:bg-card/80',
  },

  // Button styling
  button: {
    base: 'inline-flex items-center justify-center rounded-lg font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    primary: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm hover:shadow-md',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/90',
    ghost: 'hover:bg-accent',
    outline: 'border border-input bg-background hover:bg-accent',
  },

  // Input styling
  input: {
    base: 'flex h-10 rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground transition-all duration-200',
    focus: 'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:border-transparent',
    hover: 'hover:border-border/80',
  },

  // Badge styling
  badge: {
    base: 'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200',
    primary: 'bg-primary/10 text-primary border border-primary/20',
    secondary: 'bg-secondary/10 text-secondary border border-secondary/20',
    success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/50',
    warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-100 dark:border-amber-800/50',
    danger: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 border border-red-100 dark:border-red-800/50',
  },

  // Sidebar item styling
  sidebarItem: {
    base: 'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 relative',
    inactive: 'text-muted-foreground hover:text-foreground hover:bg-accent/50',
    active: 'text-foreground bg-primary/10 font-semibold before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:rounded-r-lg before:bg-primary',
  },

  // Status indicator
  statusIndicator: {
    base: 'flex items-center gap-2 text-xs font-semibold',
    active: 'text-emerald-700 dark:text-emerald-400',
    pending: 'text-amber-700 dark:text-amber-400',
    inactive: 'text-muted-foreground',
  },
} as const;

// ============================================================================
// RESPONSIVE BREAKPOINTS (Tailwind defaults)
// ============================================================================
export const BREAKPOINTS = {
  mobile: '640px',    // sm
  tablet: '768px',    // md
  desktop: '1024px',  // lg
  widescreen: '1280px', // xl
  ultrawide: '1536px',  // 2xl
} as const;

// ============================================================================
// COLOR SEMANTIC MEANINGS
// ============================================================================
export const COLOR_SEMANTICS = {
  success: '#10b981',     // Emerald
  warning: '#f59e0b',     // Amber
  danger: '#ef4444',      // Red
  info: '#3b82f6',        // Blue
  neutral: '#6b7280',     // Gray
} as const;

// ============================================================================
// UTILITY CLASS GENERATORS
// ============================================================================
export const UTILITY_CLASSES = {
  // Flex center
  flexCenter: 'flex items-center justify-center',
  
  // Absolute cover
  absoluteCover: 'absolute inset-0',
  
  // Text truncate
  textTruncate: 'overflow-hidden text-ellipsis whitespace-nowrap',
  textClamp: 'line-clamp-2',
  
  // Focus ring
  focusRing: 'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  
  // Smooth transition
  smoothTransition: 'transition-all duration-200 ease-out',
  
  // Backdrop blur
  blurBackground: 'backdrop-blur-sm bg-background/50',
} as const;

// ============================================================================
// RESPONSIVE PADDING/MARGIN HELPERS
// ============================================================================
export const RESPONSIVE_SPACING = {
  // Page padding
  pagePaddingMobile: 'p-4',
  pagePaddingTablet: 'md:p-6',
  pagePaddingDesktop: 'lg:p-8',
  pageFullPadding: 'p-4 md:p-6 lg:p-8',
  
  // Container max width
  containerSmall: 'max-w-2xl',
  containerMedium: 'max-w-4xl',
  containerLarge: 'max-w-6xl',
  containerFull: 'max-w-7xl',
  
  // Card spacing
  cardGapMobile: 'gap-3',
  cardGapTablet: 'md:gap-4',
  cardGapDesktop: 'lg:gap-6',
  cardFullGap: 'gap-3 md:gap-4 lg:gap-6',
} as const;

// ============================================================================
// SKELETON & LOADING STYLES
// ============================================================================
export const LOADING_STYLES = {
  skeleton: 'animate-pulse bg-muted rounded-lg',
  shimmer: 'bg-gradient-to-r from-muted via-background to-muted animate-shimmer',
  spinner: 'inline-block animate-spin',
} as const;

// ============================================================================
// STATE STYLES
// ============================================================================
export const STATE_STYLES = {
  disabled: 'opacity-50 cursor-not-allowed',
  loading: 'opacity-60',
  error: 'border-red-300 dark:border-red-800',
  success: 'border-green-300 dark:border-green-800',
  focus: 'ring-2 ring-ring ring-offset-2 ring-offset-background',
} as const;
