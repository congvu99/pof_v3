import { describe, expect, it } from 'vitest';
import { en } from '../../src/content/en';
import { CHAPTER_IDS, type CvContent } from '../../src/content/types';
import { vi } from '../../src/content/vi';

/** Chuỗi chép nguyên văn từ CV PDF: tên dự án, cơ quan, số liệu, thuật ngữ. Phải có mặt đúng từng ký tự. */
const CV_VERBATIM_VI = [
  'Kiểm kê Khí Nhà Kính',
  'Bộ Tài nguyên & Môi trường (Government Project)',
  'Số hóa Lưới Điện',
  'Sở Công Thương Hải Phòng',
  'Phần mềm Khai báo Bảo lãnh Viện phí',
  'Green Ruby',
  'Cruise Booking & Payment Platform',
  'Self-hosted DevOps Infrastructure',
  'AMITECH',
  'Senior Fullstack Developer',
  '50–70%',
  'gần 0%',
  'Tối ưu SQL query & indexing → giảm thời gian tổng hợp báo cáo 50–70%.',
  'Thiết kế payment flow idempotent & retry-safe (Stripe, PayPal, SePay), xử lý webhook tránh duplicate transaction.',
  'Đồng bộ trạng thái real-time giữa payment & booking, tách domain service giảm sai lệch trạng thái gần 0%.',
  'Viết API Gateway kết nối và đồng bộ nhiều hệ thống y tế bên ngoài.',
  'Ubuntu Server VPS với CI/CD pipeline tự động deploy: GitLab CI + Jenkins self-hosted.',
  'Chủ động toàn bộ lifecycle từ code → build → test → deploy → monitor.',
  '.NET Core – Web API, MVC, Entity Framework Core, Background Services, SignalR (real-time)',
  'SQL Server, PostgreSQL, MySQL, Oracle – Query optimization, indexing, execution plan analysis',
  'Docker, Docker Compose, Jenkins, GitLab CI, GitHub Actions, Ubuntu Server, Cloudflare, AWS (EC2, S3)',
  'AI-Driven Development (Cursor, Antigravity), RAG, Vector Database, Solution Architect',
  'Đại học Kinh tế Kỹ thuật Công nghiệp',
  'Công nghệ phần mềm',
  'Solution Architect / Technical Lead',
];

/** Công nghệ của từng dự án theo đúng thứ tự trong CV. */
const CV_TECH: Record<string, string[]> = {
  'ghg-inventory': ['.NET Core', 'SQL Server', 'ReactJS', 'Bootstrap 4', 'HTML/CSS/JS'],
  'grid-digitization': ['.NET Core', 'SQL Server', 'ReactJS', 'Bootstrap 4', 'Highcharts'],
  'hospital-guarantee': ['.NET Core', 'Oracle', 'WebSocket', 'Kendo-React'],
  'green-ruby': ['.NET Core', 'Stripe', 'PayPal', 'SePay', 'Webhook', 'SQL Server'],
};

/** Chuỗi phải giữ nguyên ở cả hai ngôn ngữ (tên riêng, số liệu, công nghệ). */
const SHARED_VERBATIM = [
  'Kiểm kê Khí Nhà Kính',
  'Số hóa Lưới Điện',
  'Phần mềm Khai báo Bảo lãnh Viện phí',
  'Green Ruby',
  'Self-hosted DevOps Infrastructure',
  'Bộ Tài nguyên & Môi trường (Government Project)',
  'Sở Công Thương Hải Phòng',
  'AMITECH',
  '50–70%',
  'Stripe, PayPal, SePay',
  'Đại học Kinh tế Kỹ thuật Công nghiệp',
];

const flatten = (content: CvContent): string => JSON.stringify(content);

describe('nội dung CV tiếng Việt', () => {
  const text = flatten(vi);

  it.each(CV_VERBATIM_VI)('có chuỗi nguyên văn CV: %s', (fact) => {
    expect(text).toContain(fact);
  });

  it('dùng "5+ năm" theo quyết định của chủ hồ sơ, không còn "4+ năm"', () => {
    expect(text).toContain('5+ năm');
    expect(text).not.toContain('4+ năm');
  });
});

describe('đồng nhất giữa hai ngôn ngữ', () => {
  it.each(SHARED_VERBATIM)('bản EN giữ nguyên: %s', (fact) => {
    expect(flatten(en)).toContain(fact);
  });

  it('cùng danh sách chặng, cùng thứ tự với CHAPTER_IDS', () => {
    expect(vi.chapters.map((c) => c.id)).toEqual([...CHAPTER_IDS]);
    expect(en.chapters.map((c) => c.id)).toEqual([...CHAPTER_IDS]);
  });

  it('tên dự án, công nghệ và số liệu số giống hệt nhau', () => {
    vi.chapters.forEach((chapter, i) => {
      const other = en.chapters[i];
      expect(other?.title).toBe(chapter.title);
      expect(other?.tech).toEqual(chapter.tech);
      const digits = (s?: string) => s?.replace(/[^\d–%+]/g, '');
      expect(digits(other?.metric?.value)).toBe(digits(chapter.metric?.value));
    });
  });

  it('công nghệ từng dự án khớp CV', () => {
    for (const [id, tech] of Object.entries(CV_TECH)) {
      expect(vi.chapters.find((c) => c.id === id)?.tech).toEqual(tech);
    }
  });

  it('liên hệ dùng chung một nguồn', () => {
    expect(en.profile.contact).toBe(vi.profile.contact);
  });

  it('cùng số nhóm kỹ năng và cùng nội dung kỹ năng', () => {
    expect(en.skills.groups.map((g) => g.items)).toEqual(vi.skills.groups.map((g) => g.items));
  });
});
