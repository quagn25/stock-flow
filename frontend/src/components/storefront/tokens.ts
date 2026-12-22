/**
 * Storefront Design Tokens - StockFlow Mini-Supermarket
 * Fresh leaf green retail palette inspired by modern Vietnamese supermarkets.
 */

export const STOREFRONT_COLORS = {
  primary: '#16A34A', // Vibrant Fresh Market Green (icons, active accents, borders)
  primaryDark: '#15803D', // High-contrast Leaf Green (WCAG AA 5.14:1 with white text)
  primaryDeep: '#166534', // Hover state for dark green surfaces
  secondary: '#15803D', // Leaf Green for primary CTAs & headers
  secondaryLight: '#22C55E', // Spring Leaf highlight (great on dark backgrounds)
  yellow: '#D97706', // Amber for stars / warnings only
  textDark: '#0F172A',
  textMuted: '#64748B',
  textLight: '#94A3B8',
  bgLight: '#F4F6F5', // Soft neutral ground so white retail shelves pop
  cardBgIvory: '#F0FDF4', // Very light fresh green tint
  borderLight: '#E2E8E4',
  borderIvory: '#DCFCE7',
  darkBg: '#090D16',
  darkCardBg: '#111827',
  darkBorder: '#1F2937',
} as const;

export const STOREFRONT_FONTS = {
  serif: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
} as const;
