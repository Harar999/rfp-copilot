import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a date string to a more readable format
 */
export function formatDateString(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Format file size from bytes to a human-readable string
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Format currency with symbol
 */
export function formatCurrency(value: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Calculate days remaining until a date
 * Returns negative number if date is in the past
 */
export function daysRemaining(dateString: string): number {
  const targetDate = new Date(dateString);
  const today = new Date();

  // Reset time part for accurate day calculation
  today.setHours(0, 0, 0, 0);
  targetDate.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/**
 * Get the file extension from a filename or URL
 */
export function getFileExtension(filePathOrUrl: string): string {
  // Handle empty strings
  if (!filePathOrUrl) return '';

  // For URLs, extract just the filename part
  let filename = filePathOrUrl;

  // Handle URLs with query parameters
  if (filePathOrUrl.includes('?')) {
    filename = filePathOrUrl.split('?')[0];
  }

  // Extract just the filename from paths or URLs
  if (filename.includes('/')) {
    filename = filename.split('/').pop() || '';
  }

  // Get the extension
  const parts = filename.split('.');
  if (parts.length <= 1) return ''; // No extension

  return parts.pop()?.toLowerCase() || '';
}
