/** Ngôn ngữ trang hỗ trợ. */
export const LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'vi';

/**
 * Mã chặng cố định: nối section HTML với cảnh 3D và giữ vị trí khi đổi ngôn ngữ.
 * Thứ tự trong mảng chính là thứ tự tàu ghé đảo.
 */
export const CHAPTER_IDS = [
  'ghg-inventory',
  'grid-digitization',
  'hospital-guarantee',
  'green-ruby',
  'devops',
  'architect',
] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

/** Mã các section không phải chặng dự án. */
export const SECTION_IDS = { top: 'top', experience: 'experience', skills: 'skills', contact: 'contact' } as const;

export interface Metric {
  /** Con số hoặc từ khoá nổi bật, giữ nguyên văn CV. */
  value: string;
  label: string;
}

export interface Chapter {
  id: ChapterId;
  /** Nhãn nhỏ phía trên tên dự án (số thứ tự, cơ quan, loại dự án). */
  kicker: string;
  /** Tên dự án nguyên văn CV, không dịch. */
  title: string;
  /** Nhãn khắc trên hải đồ trong cảnh 3D. */
  mapLabel: string;
  description: string;
  role?: string;
  highlights: string[];
  metric?: Metric;
  tech: string[];
  /** Mô tả ảnh poster nền cho trình đọc màn hình. */
  posterAlt: string;
}

export interface Contact {
  email: string;
  phone: string;
  /** Số điện thoại dạng E.164 cho liên kết `tel:`. */
  phoneHref: string;
  portfolioUrl: string;
  cvPath: string;
}

export interface SkillGroup {
  label: string;
  items: string;
}

export interface CvContent {
  locale: Locale;
  meta: { title: string; description: string };
  profile: {
    name: string;
    role: string;
    location: string;
    summary: string;
    contact: Contact;
  };
  hero: { kicker: string; heading: string; tagline: string; posterAlt: string };
  experience: {
    kicker: string;
    company: string;
    position: string;
    period: string;
    metric: Metric;
    tech: string[];
    posterAlt: string;
  };
  charting: { subtitle: string };
  chapters: Chapter[];
  skills: { kicker: string; heading: string; groups: SkillGroup[]; posterAlt: string };
  education: { kicker: string; school: string; major: string; period: string };
  finale: { heading: string; subheading: string; posterAlt: string };
}
