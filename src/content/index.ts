import { en } from './en';
import type { CvContent, Locale } from './types';
import { vi } from './vi';

const CONTENT: Record<Locale, CvContent> = { vi, en };

/** Lấy toàn bộ nội dung CV theo ngôn ngữ. */
export function getContent(locale: Locale): CvContent {
  return CONTENT[locale];
}

export * from './types';
