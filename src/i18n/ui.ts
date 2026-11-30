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

/** Đường dẫn trang liên hệ theo từng ngôn ngữ (slug dịch theo ngôn ngữ). */
export const CONTACT_SLUGS: Record<Locale, string> = { vi: 'lien-he', en: 'contact' };

/** Đường dẫn tuyệt đối của trang liên hệ, có dấu `/` cuối theo `trailingSlash: 'always'`. */
export function contactPath(locale: Locale): string {
  return `/${locale}/${CONTACT_SLUGS[locale]}/`;
}

/** Chuỗi của trang liên hệ dạng lá thư. `{name}` trong `thanksTitle` được thay bằng tên người gửi. */
export interface ContactPageStrings {
  metaTitle: string;
  metaDescription: string;
  logbook: string;
  coordinates: string;
  kicker: string;
  greeting: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  signOff: string;
  submit: string;
  sending: string;
  errorNameRequired: string;
  errorNameTooLong: string;
  errorEmailInvalid: string;
  errorMessageTooShort: string;
  errorMessageTooLong: string;
  formInvalid: string;
  sendFailed: string;
  sendFallback: string;
  envelopeTo: string;
  writeDirect: string;
  thanksKicker: string;
  thanksTitle: string;
  thanksBody: string;
  thanksStamp: string;
  backToVoyage: string;
  writeAnother: string;
  emailSubject: string;
}

export const CONTACT_UI: Record<Locale, ContactPageStrings> = {
  vi: {
    metaTitle: 'Liên hệ · Vũ Chí Công',
    metaDescription: 'Gửi thư cho Vũ Chí Công: trao đổi công việc, dự án hoặc hợp tác.',
    logbook: 'Sổ hải trình',
    coordinates: '21°01′B · 105°51′Đ',
    kicker: 'Liên hệ',
    greeting: 'Gửi Vũ Chí Công,',
    nameLabel: 'Tên của bạn',
    namePlaceholder: 'Nguyễn Văn A',
    emailLabel: 'Email',
    emailPlaceholder: 'ban@vidu.com',
    messageLabel: 'Nội dung',
    messagePlaceholder: 'Bạn muốn trao đổi điều gì?',
    signOff: 'Trân trọng,',
    submit: 'Niêm phong & gửi',
    sending: 'Đang gửi…',
    errorNameRequired: 'Vui lòng nhập tên.',
    errorNameTooLong: 'Tên tối đa 100 ký tự.',
    errorEmailInvalid: 'Email chưa đúng định dạng.',
    errorMessageTooShort: 'Nội dung cần ít nhất 10 ký tự.',
    errorMessageTooLong: 'Nội dung tối đa 5000 ký tự.',
    formInvalid: 'Thư còn chỗ chưa đúng, vui lòng kiểm tra lại.',
    sendFailed: 'Chưa gửi được thư. Nội dung vẫn còn nguyên, bạn thử lại sau nhé.',
    sendFallback: 'Hoặc gửi email trực tiếp:',
    envelopeTo: 'Gửi: Vũ Chí Công',
    writeDirect: 'Hoặc viết thẳng tới',
    thanksKicker: 'Đã gửi thư',
    thanksTitle: 'Cảm ơn {name}.',
    thanksBody: 'Tôi đã nhận được thư và sẽ trả lời sớm.',
    thanksStamp: 'Đã gửi',
    backToVoyage: 'Về hải trình',
    writeAnother: 'Viết thư khác',
    emailSubject: 'Thư mới từ trang portfolio',
  },
  en: {
    metaTitle: 'Contact · Vũ Chí Công',
    metaDescription: 'Write to Vũ Chí Công about work, projects or collaboration.',
    logbook: 'Logbook',
    coordinates: '21°01′N · 105°51′E',
    kicker: 'Contact',
    greeting: 'Dear Vũ Chí Công,',
    nameLabel: 'Your name',
    namePlaceholder: 'Jane Doe',
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'Message',
    messagePlaceholder: 'What would you like to talk about?',
    signOff: 'Best regards,',
    submit: 'Seal & send',
    sending: 'Sending…',
    errorNameRequired: 'Please enter your name.',
    errorNameTooLong: 'Name must be at most 100 characters.',
    errorEmailInvalid: 'Please enter a valid email.',
    errorMessageTooShort: 'Message needs at least 10 characters.',
    errorMessageTooLong: 'Message must be at most 5000 characters.',
    formInvalid: 'Some fields need a fix, please check again.',
    sendFailed: 'The letter could not be sent. Your text is still here, please try again later.',
    sendFallback: 'Or email directly:',
    envelopeTo: 'To: Vũ Chí Công',
    writeDirect: 'Or write directly to',
    thanksKicker: 'Letter sent',
    thanksTitle: 'Thank you, {name}.',
    thanksBody: 'I have received your letter and will reply soon.',
    thanksStamp: 'Sent',
    backToVoyage: 'Back to the voyage',
    writeAnother: 'Write another',
    emailSubject: 'New letter from the portfolio site',
  },
};

/** Ngôn ngữ còn lại, dùng cho nút đổi ngôn ngữ. */
export function otherLocale(locale: Locale): Locale {
  return locale === 'vi' ? 'en' : 'vi';
}
