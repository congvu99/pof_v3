import { CONTACT } from './contact';
import type { CvContent } from './types';

export const vi: CvContent = {
  locale: 'vi',
  meta: {
    title: 'Vũ Chí Công · Senior Fullstack Developer .NET Core | Portfolio',
    description:
      'Portfolio của Vũ Chí Công: Senior Fullstack Developer 5+ năm chuyên sâu .NET Core, hệ thống government-scale và payment-critical, định hướng Solution Architect.',
  },
  profile: {
    name: 'Vũ Chí Công',
    role: 'Senior Fullstack Developer · .NET Core | Định hướng Solution Architect',
    location: 'Hà Nội',
    summary:
      'Senior Fullstack Developer 5+ năm chuyên sâu .NET Core, với kinh nghiệm thực chiến trên hệ thống government-scale và payment-critical. Đã thiết kế idempotent payment flow (Stripe/PayPal/SePay), tối ưu SQL/indexing giảm 50–70% thời gian báo cáo, và tự vận hành toàn bộ DevOps infra (GitLab CI + Jenkins + Docker) trên Ubuntu VPS. Định hướng Solution Architect / Technical Lead, đang nghiên cứu AI-driven development và RAG.',
    contact: CONTACT,
  },
  hero: {
    kicker: 'Portfolio',
    heading: 'Hải trình',
    tagline: 'Bốn dự án. Một hạ tầng DevOps tự vận hành. Một định hướng.',
    posterAlt: 'Tàu buồm ra khơi lúc bình minh trên mặt biển phản chiếu nắng vàng.',
  },
  experience: {
    kicker: 'Work Experience · Tháng 6.2021 – Hiện tại',
    company: 'AMITECH',
    position: 'Senior Fullstack Developer',
    period: 'Tháng 6.2021 – Hiện tại (5+ năm)',
    metric: { value: '5+ năm', label: 'chuyên sâu .NET Core' },
    tech: ['.NET Core', 'SQL Server', 'ReactJS', 'Docker'],
    posterAlt: 'Tấm hải đồ trên bàn gỗ, bút lông vạch tuyến đường qua các hòn đảo chưa khám phá.',
  },
  charting: { subtitle: 'Bốn dự án. Một hạ tầng DevOps tự vận hành. Một định hướng.' },
  chapters: [
    {
      id: 'ghg-inventory',
      kicker: 'Dự án 1 · Bộ Tài nguyên & Môi trường (Government Project)',
      title: 'Kiểm kê Khí Nhà Kính',
      mapLabel: 'DỰ ÁN 1 · KIỂM KÊ KHÍ NHÀ KÍNH',
      description:
        'Hệ thống tính toán và báo cáo phát thải khí nhà kính cho doanh nghiệp, thu thập dữ liệu tổng hợp phục vụ các Bộ: TN&MT, Công Thương, GTVT, Nông nghiệp, Xây dựng.',
      role: 'Backend Developer & Frontend Developer',
      highlights: [
        'Phân tích nghiệp vụ, thiết kế cơ sở dữ liệu đa module cho hệ thống đa bộ ngành.',
        'Tối ưu SQL query & indexing → giảm thời gian tổng hợp báo cáo 50–70%.',
        'Xây dựng dashboard modular, dễ mở rộng; dựng giao diện theo Figma.',
      ],
      metric: { value: '50–70%', label: 'giảm thời gian tổng hợp báo cáo' },
      tech: ['.NET Core', 'SQL Server', 'ReactJS', 'Bootstrap 4', 'HTML/CSS/JS'],
      posterAlt: 'Đảo giấy gấp với đồi xanh, hàng cờ và rừng thông bật dựng trên hải đồ.',
    },
    {
      id: 'grid-digitization',
      kicker: 'Dự án 2 · Sở Công Thương Hải Phòng',
      title: 'Số hóa Lưới Điện',
      mapLabel: 'DỰ ÁN 2 · SỐ HÓA LƯỚI ĐIỆN',
      description:
        'Hệ thống quản lý và hiển thị thông tin lưới điện theo vị trí địa lý, hỗ trợ bản đồ và biểu đồ trực quan.',
      role: 'Backend Developer',
      highlights: [
        'Chuẩn hóa dữ liệu geospatial, tối ưu truy vấn không gian để tăng hiệu năng hiển thị bản đồ.',
        'Xây dựng API tích hợp Highcharts → cải thiện tốc độ render biểu đồ lưới điện.',
        'Dựng giao diện theo Figma, xử lý dữ liệu phức tạp từ nhiều nguồn.',
      ],
      metric: { value: 'Geospatial', label: 'tối ưu truy vấn không gian, tăng hiệu năng hiển thị bản đồ' },
      tech: ['.NET Core', 'SQL Server', 'ReactJS', 'Bootstrap 4', 'Highcharts'],
      posterAlt: 'Đảo giấy gấp có ngọn hải đăng sọc đỏ quét đèn trên hải đồ.',
    },
    {
      id: 'hospital-guarantee',
      kicker: 'Dự án 3',
      title: 'Phần mềm Khai báo Bảo lãnh Viện phí',
      mapLabel: 'DỰ ÁN 3 · PHẦN MỀM KHAI BÁO BẢO LÃNH VIỆN PHÍ',
      description:
        'Hệ thống hỗ trợ cơ sở y tế tra cứu và khai báo thông tin bảo lãnh viện phí, đồng bộ real-time với nhiều hệ thống bên ngoài.',
      role: 'Backend Developer & Frontend Developer',
      highlights: [
        'Viết API Gateway kết nối và đồng bộ nhiều hệ thống y tế bên ngoài.',
        'Triển khai background workers & WebSocket xử lý đồng bộ trạng thái real-time.',
        'Xử lý truy vấn Oracle phức tạp, tối ưu performance cho dữ liệu lớn.',
        'Dựng giao diện Kendo-React theo Figma, viết tiến trình chạy ngầm theo nghiệp vụ.',
      ],
      metric: { value: 'Real-time', label: 'đồng bộ với nhiều hệ thống bên ngoài' },
      tech: ['.NET Core', 'Oracle', 'WebSocket', 'Kendo-React'],
      posterAlt: 'Đảo giấy gấp có tháp tín hiệu phát sóng và trạm y tế mái đỏ.',
    },
    {
      id: 'green-ruby',
      kicker: 'Dự án 4 · Cruise Booking & Payment Platform',
      title: 'Green Ruby',
      mapLabel: 'DỰ ÁN 4 · GREEN RUBY',
      description:
        'Nền tảng đặt tour du lịch cruise với hệ thống thanh toán đa cổng, đồng bộ trạng thái real-time giữa booking và payment.',
      role: 'Senior Backend Developer',
      highlights: [
        'Thiết kế payment flow idempotent & retry-safe (Stripe, PayPal, SePay), xử lý webhook tránh duplicate transaction.',
        'Đồng bộ trạng thái real-time giữa payment & booking, tách domain service giảm sai lệch trạng thái gần 0%.',
        'Xây dựng cơ chế retry và reconciliation đảm bảo tính nhất quán dữ liệu giao dịch.',
      ],
      metric: { value: 'gần 0%', label: 'sai lệch trạng thái giữa payment & booking' },
      tech: ['.NET Core', 'Stripe', 'PayPal', 'SePay', 'Webhook', 'SQL Server'],
      posterAlt: 'Đảo giấy gấp có rương kho báu lấp lánh và hàng dừa.',
    },
    {
      id: 'devops',
      kicker: 'Tự xây dựng và vận hành toàn bộ infrastructure cá nhân',
      title: 'Self-hosted DevOps Infrastructure',
      mapLabel: 'SELF-HOSTED DEVOPS INFRASTRUCTURE',
      description: 'Tự xây dựng và vận hành toàn bộ infrastructure cá nhân.',
      highlights: [
        'Ubuntu Server VPS với CI/CD pipeline tự động deploy: GitLab CI + Jenkins self-hosted.',
        'Dockerized environment – auto deploy on push, quản lý đa service với Docker Compose.',
        'Tích hợp Cloudflare (DNS, caching, SSL) + Nginx reverse proxy + Certbot HTTPS.',
        'Chủ động toàn bộ lifecycle từ code → build → test → deploy → monitor.',
      ],
      metric: { value: 'CI/CD', label: 'code → build → test → deploy → monitor' },
      tech: ['GitLab CI', 'Jenkins', 'Docker', 'Docker Compose', 'Nginx', 'Cloudflare', 'Certbot'],
      posterAlt: 'Đảo giấy gấp là xưởng đóng tàu với cần cẩu và các thùng hàng.',
    },
    {
      id: 'architect',
      kicker: 'Định hướng',
      title: 'Solution Architect / Technical Lead',
      mapLabel: 'SOLUTION ARCHITECT',
      description:
        'Đang nghiên cứu: AI-Driven Development (Cursor, Antigravity), RAG, Vector Database, Solution Architect.',
      highlights: [],
      tech: ['DDD', 'CQRS', 'Clean Architecture', 'Event-driven (basic)', 'Design Patterns', 'SOLID'],
      posterAlt: 'Ngôi sao dẫn đường vàng ở góc hải đồ, cạnh dòng chữ Solution Architect.',
    },
  ],
  skills: {
    kicker: 'Technical Skills',
    heading: 'Kỹ năng & học vấn',
    groups: [
      {
        label: 'Backend (Chính)',
        items: '.NET Core – Web API, MVC, Entity Framework Core, Background Services, SignalR (real-time)',
      },
      { label: 'Backend (Phụ)', items: 'Java Spring Boot – REST API, JPA, Hibernate' },
      { label: 'Frontend', items: 'ReactJS, Redux, Kendo-React, HTML/CSS, Bootstrap 4, Webpack' },
      {
        label: 'Database',
        items: 'SQL Server, PostgreSQL, MySQL, Oracle – Query optimization, indexing, execution plan analysis',
      },
      { label: 'Payment', items: 'Stripe, PayPal, SePay – Webhook handling, retry mechanism, transaction consistency' },
      {
        label: 'DevOps & Infra',
        items: 'Docker, Docker Compose, Jenkins, GitLab CI, GitHub Actions, Ubuntu Server, Cloudflare, AWS (EC2, S3)',
      },
      { label: 'Kiến trúc', items: 'DDD, CQRS, Clean Architecture, Event-driven (basic), Design Patterns, SOLID' },
      {
        label: 'Đang nghiên cứu',
        items: 'AI-Driven Development (Cursor, Antigravity), RAG, Vector Database, Solution Architect',
      },
    ],
    posterAlt: 'Toàn cảnh bàn hải đồ với tuyến đường đỏ đã đi qua năm hòn đảo.',
  },
  education: {
    kicker: 'Education',
    school: 'Đại học Kinh tế Kỹ thuật Công nghiệp',
    major: 'Công nghệ phần mềm',
    period: 'Năm 2017 – Năm 2021',
  },
  finale: {
    heading: 'Hải trình còn tiếp diễn',
    subheading: 'Định hướng Solution Architect / Technical Lead',
    posterAlt: 'Tàu buồm tiếp tục ra khơi về phía mặt trời đang lên.',
  },
};
