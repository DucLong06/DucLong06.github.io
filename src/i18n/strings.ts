/**
 * strings.ts — All static UI strings keyed by locale.
 * Usage: import { STRINGS } from '../i18n/strings';
 *        const s = STRINGS[lang];
 */

export type Lang = 'en' | 'vi';

export const STRINGS = {
  en: {
    // Nav
    nav_about:   'About',
    nav_contact: 'Contact',
    nav_home_label: 'Hoàng Đức Long — home',

    // Contact section
    contact_open_badge: 'Currently open to opportunities',
    contact_download_cv: 'Download CV',

    // Home page
    nav_experience:      'Experience',
    nav_skills:          'Skills',
    nav_research:        'Research',
    nav_projects:        'Projects',
    nav_sections_label:  'Sections',
    nav_menu:            'Menu',
    nav_close:           'Close',
    hero_role:           'Full-stack AI engineer at FPT Telecom',
    hero_statement:      'I build, break and automate AI infrastructure.',
    hero_now:            'Right now I run the AI gateway and LLM guardrail stack for FPT Telecom\'s Cyber Security Operations Center.',
    hero_cta_projects:   'See projects',
    hero_cta_write:      'Email me',
    stage_wave:          'Wave to Long',
    stage_attack:        'Send an attack',
    about_based:         'Based in',
    about_studied:       'Studied',
    about_status:        'Status',
    experience_now:      'now',
    experience_more:     'Project notes',
    skills_used_in:      'Used in',
    research_paper_label: 'First-author paper, 2023',
    research_read:       'Read it on IEEE Xplore',
    research_awards:     'Awards',
    research_education:  'Education',
    research_certs:      'Certificates',
    projects_more:       'NLP and OCR',
    projects_oss:        'Open source',
    projects_stack:      'Stack',
    projects_year:       'Year',
    projects_repos:      'public repos',
    projects_stars:      'stars',
    contact_copy:        'Copy address',
    contact_copied:      'Copied',

    // Home page stations: one or two sentences each, and the names of what opens
    about_text:          'I work across the whole stack, from a Figma sketch to Kubernetes. What I like most is closing the gap between a research prototype and a system that holds up in production.',
    about_more:          'Location, education, status',
    review_text:         'It reads every merge request, finds the bug and suggests the fix. Over 90% accurate on security issues across 5,000+ repos.',
    review_more:         'More from FPT Telecom',
    rag_title:           'Customer service chatbot',
    rag_text:            'A question finds its nearest documents, and those become the answer. It advises on telecom packages.',
    rag_more:            'Stack and address',
    blacklist_text:      'Crawlers read government threat feeds in near real time. Malicious domains are blocked for FPT Telecom users across the network.',
    ocr_text:            'Handwriting in, digital text out, offline on a CPU. Sao Khuê Award 2022.',
    ocr_more:            'Cyber Eye and FSI Technology',
    research_prize:      '1st prize',
    research_prize_label: 'ALQAC 2023, Task 2',
    research_more:       'Awards, education, certificates',
    skills_text:         'Pick a group to see the tools and where I used them.',
    projects_other:      'Other projects and open source',
    act_bug:             'Slip in a bug',
    act_flip:            'Show the handwriting',

    // Story scenes: one caption line each, and what the button does
    scene_rag_do:         'Ask another',
    scene_blacklist_do:   'Infect a node',
    scene_research_do:    'Train again',
    scene_pause:          'Pause',
    scene_play:           'Play',
    scene_motion_on:      'Turn on motion',

    // Footer
    footer_built_with:  'Built with',
    footer_deployed_on: '& deployed on',

    // Project detail
    project_back_link:  'All projects',
    project_stars_label: 'GitHub stars',
    project_source:     'Source code',
    project_demo:       'Live demo',
    project_readme_heading: 'From the README',
    project_readme_vi_note: 'Technical content in English',
  },

  vi: {
    // Nav
    nav_about:   'Giới thiệu',
    nav_contact: 'Liên hệ',
    nav_home_label: 'Hoàng Đức Long — trang chủ',

    // Contact section
    contact_open_badge: 'Đang mở đón cơ hội nghề nghiệp',
    contact_download_cv: 'Tải CV',

    // Home page
    nav_experience:      'Kinh nghiệm',
    nav_skills:          'Kỹ năng',
    nav_research:        'Nghiên cứu',
    nav_projects:        'Dự án',
    nav_sections_label:  'Các mục',
    nav_menu:            'Menu',
    nav_close:           'Đóng',
    hero_role:           'Kỹ sư AI full-stack tại FPT Telecom',
    hero_statement:      'Tôi xây, phá và tự\u00a0động\u00a0hóa hạ\u00a0tầng\u00a0AI.',
    hero_now:            'Hiện tôi vận hành AI gateway và lớp guardrail cho LLM tại Trung tâm Điều hành An ninh mạng của FPT Telecom.',
    hero_cta_projects:   'Xem dự án',
    hero_cta_write:      'Gửi email',
    stage_wave:          'Vẫy chào Long',
    stage_attack:        'Thử tấn công',
    about_based:         'Nơi ở',
    about_studied:       'Học vấn',
    about_status:        'Trạng thái',
    experience_now:      'nay',
    experience_more:     'Ghi chú dự án (tiếng Anh)',
    skills_used_in:      'Đã dùng tại',
    research_paper_label: 'Bài báo tác giả đầu, 2023',
    research_read:       'Đọc trên IEEE Xplore',
    research_awards:     'Giải thưởng',
    research_education:  'Học vấn',
    research_certs:      'Chứng chỉ',
    projects_more:       'NLP và OCR',
    projects_oss:        'Mã nguồn mở',
    projects_stack:      'Công nghệ',
    projects_year:       'Năm',
    projects_repos:      'repo công khai',
    projects_stars:      'sao',
    contact_copy:        'Sao chép địa chỉ',
    contact_copied:      'Đã sao chép',

    // Home page stations
    about_text:          'Tôi làm trọn từ bản thiết kế Figma đến Kubernetes. Phần tôi thích nhất là thu hẹp khoảng cách giữa prototype nghiên cứu và hệ thống chạy ổn định trên production.',
    about_more:          'Nơi ở, học vấn, trạng thái',
    review_text:         'Bot đọc từng merge request, tìm ra lỗi và gợi ý cách sửa. Độ chính xác trên 90% với lỗi bảo mật, trên hơn 5.000 repo.',
    review_more:         'Thêm về công việc ở FPT Telecom',
    rag_title:           'Chatbot chăm\u00a0sóc khách\u00a0hàng',
    rag_text:            'Câu hỏi tìm đến những tài liệu gần nhất, và chúng trở thành câu trả lời. Chatbot tư vấn các gói cước viễn thông.',
    rag_more:            'Công nghệ và địa chỉ',
    blacklist_text:      'Crawler đọc nguồn cảnh báo của cơ quan nhà nước gần như theo thời gian thực. Tên miền độc hại bị chặn trên toàn mạng cho người dùng FPT Telecom.',
    ocr_text:            'Chữ viết tay vào, văn bản số ra, chạy offline trên CPU. Giải thưởng Sao Khuê 2022.',
    ocr_more:            'Cyber Eye và FSI Technology',
    research_prize:      'Giải Nhất',
    research_prize_label: 'ALQAC 2023, Task 2',
    research_more:       'Giải thưởng, học vấn, chứng chỉ',
    skills_text:         'Chọn một nhóm để xem công cụ và nơi tôi đã dùng.',
    projects_other:      'Dự án khác và mã nguồn mở',
    act_bug:             'Cài một lỗi',
    act_flip:            'Xem chữ viết tay',

    // Story scenes: one caption line each, and what the button does
    scene_rag_do:         'Hỏi câu khác',
    scene_blacklist_do:   'Lây nhiễm một nút',
    scene_research_do:    'Huấn luyện lại',
    scene_pause:          'Tạm dừng',
    scene_play:           'Chạy tiếp',
    scene_motion_on:      'Bật chuyển động',

    // Footer
    footer_built_with:  'Xây dựng với',
    footer_deployed_on: '& triển khai trên',

    // Project detail
    project_back_link:  'Tất cả dự án',
    project_stars_label: 'Sao GitHub',
    project_source:     'Mã nguồn',
    project_demo:       'Xem demo',
    project_readme_heading: 'Từ README',
    project_readme_vi_note: 'Nội dung kỹ thuật bằng tiếng Anh',
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type StringKey = keyof typeof STRINGS.en;
