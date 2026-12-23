import { Bus, ReceiptText, Shapes, Utensils } from 'lucide-react';

export { CATEGORIES, TYPES } from './utils/rules.js';

export const CATEGORY_ICONS = { Food: Utensils, Travel: Bus, Bills: ReceiptText, Other: Shapes };

export const PERIODS = [
  { value: 'all', label: 'All time' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'this-year', label: 'This year' },
];

export const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
];
