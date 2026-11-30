import type { Locale } from '../content/types';

export interface UiStrings {
  htmlLang: string;
  ogLocale: string;
  skipToContent: string;
  primaryNav: string;
  downloadCv: string;
  contact: string;
  switchLanguage: string;
  otherLanguageLabel: string;
  role: string;
  techStack: string;
  highlights: string;
  scrollHint: string;
  email: string;
  phone: string;
  location: string;
  chapterNav: string;
  experienceNav: string;
  skillsNav: string;
  backToTop: string;
  /** Dòng trạng thái trên màn chờ lúc trang và cảnh 3D đang tải. */
  loading: string;
}

/** Chuỗi giao diện (nút, nhãn điều hướng, nhãn trợ năng) theo ngôn ngữ. */
export const UI: Record<Locale, UiStrings> = {
  vi: {
    htmlLang: 'vi',
    ogLocale: 'vi_VN',
    skipToContent: 'Bỏ qua tới nội dung',
    primaryNav: 'Điều hướng chính',
    downloadCv: 'Tải CV',
    contact: 'Liên hệ',
    switchLanguage: 'Switch to English',
    otherLanguageLabel: 'EN',
    role: 'Vai trò',
    techStack: 'Công nghệ',
    highlights: 'Công việc chính',
    scrollHint: 'Cuộn để bắt đầu hải trình',
    email: 'Email',
    phone: 'Điện thoại',
    location: 'Nơi ở',
    chapterNav: 'Các chặng',
    experienceNav: 'Kinh nghiệm',
    skillsNav: 'Kỹ năng',
    backToTop: 'Về đầu trang',
    loading: 'Đang dong buồm',
  },
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    skipToContent: 'Skip to content',
    primaryNav: 'Main navigation',
    downloadCv: 'Download CV',
    contact: 'Get in touch',
    switchLanguage: 'Chuyển sang tiếng Việt',
    otherLanguageLabel: 'VI',
    role: 'Role',
    techStack: 'Tech stack',
    highlights: 'Key work',
    scrollHint: 'Scroll to begin the voyage',
    email: 'Email',
    phone: 'Phone',
    location: 'Based in',
    chapterNav: 'Chapters',
    experienceNav: 'Experience',
    skillsNav: 'Skills',
    backToTop: 'Back to top',
    loading: 'Setting sail',
  },
};

/** Ngôn ngữ còn lại, dùng cho nút đổi ngôn ngữ. */
export function otherLocale(locale: Locale): Locale {
  return locale === 'vi' ? 'en' : 'vi';
}
