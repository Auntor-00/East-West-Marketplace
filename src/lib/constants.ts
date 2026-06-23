export const ALLOWED_EMAIL_DOMAIN = 'std.ewubd.edu';

export const PLATFORM_COMMISSION_RATE = 0.10; // 10%

export const AUTO_DISCOUNT_HOURS = 24;
export const AUTO_DISCOUNT_PERCENTAGE = 15; // 15% discount after 24hrs

export const MAX_SUPPLEMENTAL_IMAGES = 2;

export const OTP_EXPIRY_MINUTES = 5;
export const OTP_LENGTH = 6;

export const CATEGORIES: { value: string; label: string }[] = [
  { value: 'textbooks', label: 'Textbooks & Notes' },
  { value: 'electronics', label: 'Electronics & Gadgets' },
  { value: 'clothing', label: 'Clothing & Accessories' },
  { value: 'furniture', label: 'Furniture & Dorm Items' },
  { value: 'stationery', label: 'Stationery & Supplies' },
  { value: 'sports', label: 'Sports & Fitness' },
  { value: 'other', label: 'Other' },
];

export const CONDITIONS: { value: string; label: string; description: string }[] = [
  { value: 'like_new', label: 'Like New', description: 'Barely used, excellent condition' },
  { value: 'good', label: 'Good', description: 'Minor signs of use, fully functional' },
  { value: 'fair', label: 'Fair', description: 'Noticeable wear, still works well' },
  { value: 'worn', label: 'Worn', description: 'Heavy use, priced to sell' },
];

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Pending Payment',
  paid: 'Paid - Awaiting Meetup',
  meetup_scheduled: 'Meetup Scheduled',
  verification_pending: 'Awaiting Verification',
  completed: 'Completed',
  cancelled: 'Cancelled',
  disputed: 'Disputed',
};

export const BKASH_SANDBOX_URL = 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
export const BKASH_APP_KEY = process.env.BKASH_APP_KEY || '';
export const BKASH_APP_SECRET = process.env.BKASH_APP_SECRET || '';
export const BKASH_USERNAME = process.env.BKASH_USERNAME || '';
export const BKASH_PASSWORD = process.env.BKASH_PASSWORD || '';
