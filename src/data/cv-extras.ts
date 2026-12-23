/**
 * cv-extras.ts — CV facts that have no content collection of their own.
 * Source: the December 2026 CV. Product and company names are not translated.
 */
import type { Lang } from '../i18n/strings';

type Text = Record<Lang, string>;
interface Entry { title: Text; body: Text; href?: string; screenshot?: string }

export const AWARDS: Entry[] = [
  {
    title: { en: '1st prize, ALQAC 2023', vi: 'Giải Nhất ALQAC 2023' },
    body: { en: 'Task 2: Legal Question Answering', vi: 'Task 2: Hỏi đáp pháp luật' },
  },
  {
    title: { en: 'Sao Khuê Award 2022', vi: 'Giải thưởng Sao Khuê 2022' },
    body: { en: 'VINASA, for AX-OCR with the Cyber Eye team', vi: 'VINASA, cho AX-OCR cùng đội ngũ Cyber Eye' },
  },
  {
    title: { en: '3rd prize, Toward Data Science Vietnam 2021', vi: 'Giải Ba, Toward Data Science Vietnam 2021' },
    body: { en: 'Data Analytics', vi: 'Phân tích dữ liệu' },
  },
];

export const EDUCATION: Entry[] = [
  {
    title: { en: 'JAIST, Japan', vi: 'JAIST, Nhật Bản' },
    body: {
      en: 'Exchange student, NLP research at Nguyen Lab. June to August 2023',
      vi: 'Sinh viên trao đổi, nghiên cứu NLP tại Nguyen Lab. Tháng 6 đến tháng 8/2023',
    },
  },
  {
    title: { en: 'Electric Power University, Hà Nội', vi: 'Đại học Điện lực, Hà Nội' },
    body: {
      en: 'B.Eng. Software Engineering, GPA 3.3/4.0. 2018 to 2023',
      vi: 'Kỹ sư Công nghệ phần mềm, GPA 3,3/4,0. 2018 đến 2023',
    },
  },
];

export const CERTIFICATES = ['Machine Learning (DeepLearning.AI)', 'Data Engineering (IBM)'];

export const OPEN_SOURCE: Entry[] = [
  {
    title: { en: 'BerriAI/litellm', vi: 'BerriAI/litellm' },
    body: {
      en: 'Contributor. Co-authored a merged fix in the proxy core for whitespace in credential names, 2026.',
      vi: 'Contributor. Đồng tác giả một bản vá đã merge trong proxy core, xử lý khoảng trắng trong tên credential, 2026.',
    },
    href: 'https://github.com/BerriAI/litellm',
  },
  {
    title: { en: 'sparkDash', vi: 'sparkDash' },
    body: {
      en: 'Real-time dashboard for self-hosted vLLM inference clusters: health, metrics, upgrade watch.',
      vi: 'Dashboard thời gian thực cho cụm suy luận vLLM tự vận hành: tình trạng, số liệu, theo dõi nâng cấp.',
    },
    href: 'https://github.com/DucLong06/sparkDash',
  },
  {
    title: { en: 'vssh', vi: 'vssh' },
    body: {
      en: 'SSH manager with a desktop app and a terminal app over one Rust core.',
      vi: 'Trình quản lý SSH có ứng dụng desktop và ứng dụng terminal trên cùng một lõi Rust.',
    },
    href: 'https://github.com/DucLong06/vssh',
    screenshot: '/shots/vssh.webp',
  },
];
