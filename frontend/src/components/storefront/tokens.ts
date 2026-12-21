/**
 * Storefront Design Tokens - StockFlow Mini-Supermarket
 * One neutral ground, one deep ink, one brand accent (#0D9468).
 */

export const STOREFRONT_COLORS = {
  primary: '#0D9468', // StockFlow Brand Emerald
  primaryDark: '#0A7552',
  secondary: '#0F766E', // Deep Teal-Green accent for secondary CTAs
  secondaryLight: '#10B981',
  yellow: '#D97706', // Amber for stars / warnings only
  textDark: '#0F172A',
  textMuted: '#64748B',
  textLight: '#94A3B8',
  bgLight: '#F8FAFC', // Clean neutral storefront ground
  cardBgIvory: '#F1F5F9', // Subtle neutral tone step
  borderLight: '#E2E8F0',
  borderIvory: '#E2E8F0',
  darkBg: '#090D16',
  darkCardBg: '#111827',
  darkBorder: '#1F2937',
} as const;

export const STOREFRONT_FONTS = {
  serif: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
} as const;
