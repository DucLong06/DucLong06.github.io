/**
 * featured-projects-order.ts
 * Explicit project order, not date-sorted. The home page shows the entries with
 * a screenshot as tiles, in this order, and the rest as a list.
 */
export const FEATURED_ORDER = [
  'techleague',
  'booking-duongcam-art',
  'face-detection-ml-system',
  'legal-prompts',
  'alqac-2023',
  'text2sql-vietnamese',
  'ocr-api',
] as const;

export type FeaturedSlug = typeof FEATURED_ORDER[number];
