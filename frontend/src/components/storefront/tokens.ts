/**
 * Storefront Design Tokens - Vegist Home 17 Aesthetic
 * Centralized theme constants for high consistency across all customer pages.
 */

export const STOREFRONT_COLORS = {
  primary: '#cb4b27', // Terracotta Rust Orange
  primaryDark: '#ba3e1a',
  secondary: '#6ca027', // Olive Green
  secondaryLight: '#79a206', // Leaf Green
  yellow: '#f5be05', // Gold / Star / Discount
  textDark: '#222222',
  textMuted: '#777777',
  textLight: '#999999',
  bgLight: '#faf8f5', // Warm Cream Storefront Background
  cardBgIvory: '#fcfbf7', // Ivory Category Card Background
  borderLight: '#eee8e0',
  borderIvory: '#f2ede4',
  darkBg: '#0f172a',
  darkCardBg: '#1e293b',
  darkBorder: '#334155',
} as const;

export const STOREFRONT_FONTS = {
  serif: "'Playfair Display', Georgia, serif",
  sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
} as const;
