import { CONTACT } from './contact';
import type { CvContent } from './types';

/** Bản tiếng Anh: chỉ dịch phần mô tả; tên dự án, cơ quan, công nghệ và số liệu giữ nguyên văn CV. */
export const en: CvContent = {
  locale: 'en',
  meta: {
    title: 'Vũ Chí Công · Senior Fullstack Developer .NET Core | Portfolio',
    description:
      'Portfolio of Vũ Chí Công: Senior Fullstack Developer with 5+ years focused on .NET Core, government-scale and payment-critical systems, heading toward Solution Architect.',
  },
  profile: {
    name: 'Vũ Chí Công',
    role: 'Senior Fullstack Developer · .NET Core | Heading toward Solution Architect',
    location: 'Hà Nội',
    summary:
      'Senior Fullstack Developer with 5+ years focused on .NET Core and hands-on experience with government-scale and payment-critical systems. Designed an idempotent payment flow (Stripe/PayPal/SePay), tuned SQL/indexing to cut report time by 50–70%, and runs the whole DevOps infra (GitLab CI + Jenkins + Docker) on an Ubuntu VPS. Heading toward Solution Architect / Technical Lead, currently researching AI-driven development and RAG.',
    contact: CONTACT,
  },
  hero: {
    kicker: 'Portfolio',
    heading: 'The Voyage',
    tagline: 'Four projects. One self-hosted DevOps infrastructure. One direction.',
    posterAlt: 'A sailing ship heads out at dawn over a sea reflecting golden sunlight.',
  },
  experience: {
    kicker: 'Work Experience · June 2021 – Present',
    company: 'AMITECH',
    position: 'Senior Fullstack Developer',
    period: 'June 2021 – Present (5+ years)',
    metric: { value: '5+ years', label: 'focused on .NET Core' },
    tech: ['.NET Core', 'SQL Server', 'ReactJS', 'Docker'],
    posterAlt: 'A sea chart on a wooden table; an ink brush draws the route past islands yet to be explored.',
  },
  charting: { subtitle: 'Four projects. One self-hosted DevOps infrastructure. One direction.' },
  chapters: [
    {
      id: 'ghg-inventory',
      kicker: 'Project 1 · Bộ Tài nguyên & Môi trường (Government Project)',
      title: 'Kiểm kê Khí Nhà Kính',
      mapLabel: 'PROJECT 1 · KIỂM KÊ KHÍ NHÀ KÍNH',
      description:
        'A system that calculates and reports greenhouse gas emissions for enterprises, collecting aggregated data for the ministries: TN&MT, Công Thương, GTVT, Nông nghiệp, Xây dựng.',
      role: 'Backend Developer & Frontend Developer',
      highlights: [
        'Business analysis and multi-module database design for a multi-ministry system.',
        'SQL query & indexing optimization → 50–70% less time to aggregate reports.',
        'Built a modular, extensible dashboard; implemented the UI from Figma.',
      ],
      metric: { value: '50–70%', label: 'less time to aggregate reports' },
      tech: ['.NET Core', 'SQL Server', 'ReactJS', 'Bootstrap 4', 'HTML/CSS/JS'],
      posterAlt: 'A pop-up paper island with green hills, a row of flags and a pine forest standing up on the chart.',
    },
    {
      id: 'grid-digitization',
      kicker: 'Project 2 · Sở Công Thương Hải Phòng',
      title: 'Số hóa Lưới Điện',
      mapLabel: 'PROJECT 2 · SỐ HÓA LƯỚI ĐIỆN',
      description:
        'A system that manages and displays power grid information by geographic location, with interactive maps and charts.',
      role: 'Backend Developer',
      highlights: [
        'Normalized geospatial data and optimized spatial queries for faster map rendering.',
        'Built APIs integrated with Highcharts → faster rendering of power grid charts.',
        'Implemented the UI from Figma, handling complex data from many sources.',
      ],
      metric: { value: 'Geospatial', label: 'spatial queries optimized for faster map rendering' },
      tech: ['.NET Core', 'SQL Server', 'ReactJS', 'Bootstrap 4', 'Highcharts'],
      posterAlt: 'A pop-up paper island with a red-striped lighthouse sweeping its beam over the chart.',
    },
    {
      id: 'hospital-guarantee',
      kicker: 'Project 3',
      title: 'Phần mềm Khai báo Bảo lãnh Viện phí',
      mapLabel: 'PROJECT 3 · PHẦN MỀM KHAI BÁO BẢO LÃNH VIỆN PHÍ',
      description:
        'A system that helps healthcare facilities look up and declare hospital fee guarantee information, synced in real time with multiple external systems.',
      role: 'Backend Developer & Frontend Developer',
      highlights: [
        'Built an API Gateway connecting and syncing multiple external healthcare systems.',
        'Implemented background workers & WebSocket for real-time status sync.',
        'Handled complex Oracle queries and tuned performance for large data.',
        'Implemented the Kendo-React UI from Figma and wrote business background jobs.',
      ],
      metric: { value: 'Real-time', label: 'sync with multiple external systems' },
      tech: ['.NET Core', 'Oracle', 'WebSocket', 'Kendo-React'],
      posterAlt: 'A pop-up paper island with a signal tower sending out waves and a red-roofed clinic.',
    },
    {
      id: 'green-ruby',
      kicker: 'Project 4 · Cruise Booking & Payment Platform',
      title: 'Green Ruby',
      mapLabel: 'PROJECT 4 · GREEN RUBY',
      description:
        'A cruise tour booking platform with multi-gateway payments and real-time state sync between booking and payment.',
      role: 'Senior Backend Developer',
      highlights: [
        'Designed an idempotent & retry-safe payment flow (Stripe, PayPal, SePay) with webhook handling that prevents duplicate transactions.',
        'Real-time state sync between payment & booking; separate domain services brought state mismatch to near 0%.',
        'Built retry and reconciliation to keep transaction data consistent.',
      ],
      metric: { value: 'near 0%', label: 'state mismatch between payment & booking' },
      tech: ['.NET Core', 'Stripe', 'PayPal', 'SePay', 'Webhook', 'SQL Server'],
      posterAlt: 'A pop-up paper island with a sparkling treasure chest and palm trees.',
    },
    {
      id: 'devops',
      kicker: 'Built and operated end to end, on my own infrastructure',
      title: 'Self-hosted DevOps Infrastructure',
      mapLabel: 'SELF-HOSTED DEVOPS INFRASTRUCTURE',
      description: 'Built and operate my entire personal infrastructure myself.',
      highlights: [
        'Ubuntu Server VPS with an auto-deploy CI/CD pipeline: GitLab CI + self-hosted Jenkins.',
        'Dockerized environment – auto deploy on push, multiple services managed with Docker Compose.',
        'Cloudflare (DNS, caching, SSL) + Nginx reverse proxy + Certbot HTTPS.',
        'Own the full lifecycle from code → build → test → deploy → monitor.',
      ],
      metric: { value: 'CI/CD', label: 'code → build → test → deploy → monitor' },
      tech: ['GitLab CI', 'Jenkins', 'Docker', 'Docker Compose', 'Nginx', 'Cloudflare', 'Certbot'],
      posterAlt: 'A pop-up paper island shaped as a shipyard with a crane and cargo crates.',
    },
    {
      id: 'architect',
      kicker: 'Direction',
      title: 'Solution Architect / Technical Lead',
      mapLabel: 'SOLUTION ARCHITECT',
      description:
        'Currently researching: AI-Driven Development (Cursor, Antigravity), RAG, Vector Database, Solution Architect.',
      highlights: [],
      tech: ['DDD', 'CQRS', 'Clean Architecture', 'Event-driven (basic)', 'Design Patterns', 'SOLID'],
      posterAlt: 'A golden guiding star in the corner of the chart, beside the words Solution Architect.',
    },
  ],
  skills: {
    kicker: 'Technical Skills',
    heading: 'Skills & education',
    groups: [
      {
        label: 'Backend (Primary)',
        items: '.NET Core – Web API, MVC, Entity Framework Core, Background Services, SignalR (real-time)',
      },
      { label: 'Backend (Secondary)', items: 'Java Spring Boot – REST API, JPA, Hibernate' },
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
      { label: 'Architecture', items: 'DDD, CQRS, Clean Architecture, Event-driven (basic), Design Patterns, SOLID' },
      {
        label: 'Currently researching',
        items: 'AI-Driven Development (Cursor, Antigravity), RAG, Vector Database, Solution Architect',
      },
    ],
    posterAlt: 'A wide view of the chart table with the red route passing all five islands.',
  },
  education: {
    kicker: 'Education',
    school: 'Đại học Kinh tế Kỹ thuật Công nghiệp',
    major: 'Công nghệ phần mềm',
    period: '2017 – 2021',
  },
  finale: {
    heading: 'The voyage continues',
    subheading: 'Next: Solution Architect / Technical Lead',
    posterAlt: 'The sailing ship sails on toward the rising sun.',
  },
};
