/**
 * strings.ts — All static UI strings keyed by locale.
 * Usage: import { STRINGS } from '../i18n/strings';
 *        const s = STRINGS[lang];
 */

export type Lang = 'en' | 'vi';

export const STRINGS = {
  en: {
    // Accessibility
    skip_to_content: 'Skip to content',

    // Nav
    nav_about:   'About',
    nav_work:    'Work',
    nav_papers:  'Papers',
    nav_contact: 'Contact',
    nav_home_label: 'Hoàng Đức Long — home',

    // Hero
    hero_tech_stack:       'Python · C++ · .NET · TypeScript.',
    hero_meta:             'Currently at FPT Telecom. 1st author IEEE paper.',
    hero_award_alqac:      'ALQAC 2023',
    hero_award_saokhe:     'Sao Khuê 2022',
    hero_cta_work:         'View work',
    hero_cta_cv:           'Download CV',
    hero_cta_email:        'Email',
    hero_scroll_hint_label: 'Scroll down',

    // About section
    about_eyebrow: 'About me',
    about_title:   'Engineer by trade, researcher by curiosity.',
    stat_mrs_month:   'MRs / month',
    stat_users:       'Internal users',
    stat_security:    'Security accuracy',
    stat_rag:         'RAG accuracy',
    stat_repos:       'Repos automated',
    stat_ocr:         'OCR accuracy',
    stat_alqac:       'ALQAC 2023 prize',
    stat_saokhe:      'Award 2022',

    // Experience section
    experience_eyebrow: 'Work history',
    experience_title:   'Where I\'ve shipped things.',

    // Skills section
    skills_eyebrow: 'Expertise',
    skills_title:   'Tools I reach for.',

    // Projects section
    projects_eyebrow: 'Work',
    projects_title:   'Things I\'ve built.',

    // Papers section
    papers_eyebrow: 'Research',
    papers_title:   'Papers & Awards',

    // GitHub stats section
    github_eyebrow:          'Open Source',
    github_title:            'GitHub Activity',
    github_stat_repos:       'Public repos',
    github_stat_stars:       'Total stars',
    github_stat_languages:   'Top languages',
    github_stat_handle:      'GitHub handle',
    github_language_label:   'Language distribution (by repo size)',
    github_stats_footer:     'Stats fetched at build time · data as of',

    // Contact section
    contact_eyebrow:    'Get in touch',
    contact_title:      'Let\'s talk.',
    contact_open_badge: 'Currently open to opportunities',
    contact_email_label: 'Reach me directly',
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
    flow_in:             'Requests',
    flow_gate:           'Guardrails',
    flow_out:            'vLLM on 2× DGX Spark',
    stage_wave:          'Wave to Long',
    stage_attack:        'Send an attack',
    stage_blocked:       'Blocked',
    flow_caption:        'Diagram of the gateway I run: requests come in, guardrails stop the bad ones, the rest reach vLLM on two DGX Sparks.',
    about_based:         'Based in',
    about_now:           'Now',
    about_studied:       'Studied',
    about_status:        'Status',
    experience_now:      'now',
    experience_more:     'Project notes',
    skills_hint:         'Brighter means I know it better. Pick a tool to see where I used it.',
    skills_used_in:      'Used in',
    research_paper_label: 'First-author paper, 2023',
    research_read:       'Read it on IEEE Xplore',
    research_awards:     'Awards',
    research_education:  'Education',
    research_certs:      'Certificates',
    projects_more:       'NLP and OCR',
    projects_oss:        'Open source',
    projects_oss_note:   'Tools and patches outside the day job.',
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
    scene_csoc:           'Every prompt is scanned. Attacks stop here.',
    scene_csoc_do:        'Send an attack wave',
    scene_review:         'A bot reviews every merge request for bugs.',
    scene_review_do:      'Next merge request',
    scene_rag:            'Questions find their documents, then an answer.',
    scene_rag_do:         'Ask another',
    scene_blacklist:      'Crawlers clear bad domains from the network.',
    scene_blacklist_do:   'Infect a node',
    scene_ocr:            '2020 to 2023: handwriting in, digital text out.',
    scene_ocr_do:         'Scan another page',
    scene_research:       'Row times column, until the network comes alive.',
    scene_research_do:    'Train again',
    scene_contact:        'This envelope goes straight to my inbox.',
    scene_contact_do:     'Email me',
    scene_pause:          'Pause',
    scene_play:           'Play',

    // Quantum HUD panels (3D scene)
    panel_about_eyebrow:        'Identity',
    panel_exp_eyebrow:          'Experience',
    panel_exp_title:            '5 years shipping ML',
    panel_exp_subhead:          'Career timeline',
    panel_skills_eyebrow:       'Skills · Stack',
    panel_skills_title:         'Backend + AI, end to end',
    panel_skills_punch:         'LLM / RAG · Docker · Kubernetes',
    panel_skills_narrative:     'From research prototype to a system that survives production traffic — Python and C++ are my sharpest tools; TypeScript, Vue3, React and Django round out the full-stack side.',
    panel_skills_stat_accuracy: 'model accuracy',
    panel_skills_stat_uptime:   'pipeline uptime',
    panel_skills_levels:        'Skill levels',
    panel_proj_eyebrow:         'Projects',
    panel_proj_shipped:         'shipped systems',
    panel_proj_subhead:         'Selected work',
    panel_papers_eyebrow:       'Papers · Awards',
    panel_papers_title:         'Recognised research',
    panel_papers_punch:         'peer-reviewed venues',
    panel_papers_subhead:       'Peer-reviewed & awards',
    panel_contact_eyebrow:      'Contact · Comms',
    panel_contact_title:        'Let’s build',
    panel_contact_cv:           'Download CV',

    // Guided tour pill
    tour_touring:  'Touring…',
    tour_idle:     'Idle · re-arming…',
    tour_stopped:  'Tour stopped',
    tour_stop:     'Stop',

    // Scene chrome / dock
    scene_back:     '← Back to overview',
    scene_classic:  'Classic view',
    scene_sections: 'Sections',

    // Footer
    footer_rights:      'All rights reserved.',
    footer_built_with:  'Built with',
    footer_deployed_on: '& deployed on',

    // 404
    not_found_eyebrow:  'Error',
    not_found_message:  'Oops — this page doesn\'t exist or has been moved.',
    not_found_back:     'Back to home',

    // Project detail
    project_back_link:  'All projects',
    project_stars_label: 'GitHub stars',
    project_source:     'Source code',
    project_demo:       'Live demo',
    project_readme_heading: 'From the README',
    project_readme_vi_note: 'Technical content in English',
    project_updated_label: 'Updated',
  },

  vi: {
    // Accessibility
    skip_to_content: 'Bỏ qua để đến nội dung',

    // Nav
    nav_about:   'Giới thiệu',
    nav_work:    'Dự án',
    nav_papers:  'Bài báo',
    nav_contact: 'Liên hệ',
    nav_home_label: 'Hoàng Đức Long — trang chủ',

    // Hero
    hero_tech_stack:       'Python · C++ · .NET · TypeScript.',
    hero_meta:             'Hiện công tác tại FPT Telecom. Tác giả đầu bài báo IEEE.',
    hero_award_alqac:      'ALQAC 2023',
    hero_award_saokhe:     'Sao Khuê 2022',
    hero_cta_work:         'Xem dự án',
    hero_cta_cv:           'Tải CV',
    hero_cta_email:        'Email',
    hero_scroll_hint_label: 'Cuộn xuống',

    // About section
    about_eyebrow: 'Về tôi',
    about_title:   'Kỹ sư lập trình, nhà nghiên cứu tò mò.',
    stat_mrs_month:   'MR / tháng',
    stat_users:       'Người dùng nội bộ',
    stat_security:    'Độ chính xác bảo mật',
    stat_rag:         'Độ chính xác RAG',
    stat_repos:       'Repo tự động hóa',
    stat_ocr:         'Độ chính xác OCR',
    stat_alqac:       'Giải thưởng ALQAC 2023',
    stat_saokhe:      'Giải thưởng 2022',

    // Experience section
    experience_eyebrow: 'Kinh nghiệm',
    experience_title:   'Nơi tôi đã đóng góp.',

    // Skills section
    skills_eyebrow: 'Chuyên môn',
    skills_title:   'Công cụ tôi sử dụng.',

    // Projects section
    projects_eyebrow: 'Dự án',
    projects_title:   'Những gì tôi đã xây dựng.',

    // Papers section
    papers_eyebrow: 'Nghiên cứu',
    papers_title:   'Bài báo & Giải thưởng',

    // GitHub stats section
    github_eyebrow:          'Mã nguồn mở',
    github_title:            'Hoạt động GitHub',
    github_stat_repos:       'Repo công khai',
    github_stat_stars:       'Tổng số sao',
    github_stat_languages:   'Ngôn ngữ hàng đầu',
    github_stat_handle:      'Tên GitHub',
    github_language_label:   'Phân bổ ngôn ngữ (theo kích thước repo)',
    github_stats_footer:     'Thống kê lấy lúc build · dữ liệu tính đến',

    // Contact section
    contact_eyebrow:    'Liên hệ',
    contact_title:      'Hãy nói chuyện.',
    contact_open_badge: 'Đang mở đón cơ hội nghề nghiệp',
    contact_email_label: 'Liên hệ trực tiếp',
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
    flow_in:             'Yêu cầu',
    flow_gate:           'Guardrail',
    flow_out:            'vLLM trên 2× DGX Spark',
    stage_wave:          'Vẫy chào Long',
    stage_attack:        'Thử tấn công',
    stage_blocked:       'Đã chặn',
    flow_caption:        'Sơ đồ gateway tôi đang vận hành: yêu cầu đi vào, guardrail chặn yêu cầu xấu, phần còn lại đến vLLM trên hai máy DGX Spark.',
    about_based:         'Nơi ở',
    about_now:           'Hiện tại',
    about_studied:       'Học vấn',
    about_status:        'Trạng thái',
    experience_now:      'nay',
    experience_more:     'Ghi chú dự án (tiếng Anh)',
    skills_hint:         'Chữ càng sáng, tôi càng thành thạo. Chọn một công cụ để xem tôi đã dùng ở đâu.',
    skills_used_in:      'Đã dùng tại',
    research_paper_label: 'Bài báo tác giả đầu, 2023',
    research_read:       'Đọc trên IEEE Xplore',
    research_awards:     'Giải thưởng',
    research_education:  'Học vấn',
    research_certs:      'Chứng chỉ',
    projects_more:       'NLP và OCR',
    projects_oss:        'Mã nguồn mở',
    projects_oss_note:   'Công cụ và bản vá ngoài giờ làm.',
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
    rag_title:           'Chatbot chăm sóc khách hàng',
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
    scene_csoc:           'Mọi prompt đều được quét, tấn công dừng ở đây.',
    scene_csoc_do:        'Thả một đợt tấn công',
    scene_review:         'Bot review từng merge request để bắt lỗi.',
    scene_review_do:      'Merge request tiếp theo',
    scene_rag:            'Câu hỏi tìm đúng tài liệu, rồi thành câu trả lời.',
    scene_rag_do:         'Hỏi câu khác',
    scene_blacklist:      'Crawler gỡ tên miền độc hại khỏi mạng.',
    scene_blacklist_do:   'Lây nhiễm một nút',
    scene_ocr:            '2020 đến 2023: chữ viết tay vào, văn bản số ra.',
    scene_ocr_do:         'Quét trang khác',
    scene_research:       'Hàng nhân cột, đến khi mạng nơ-ron sống dậy.',
    scene_research_do:    'Huấn luyện lại',
    scene_contact:        'Phong bì này gửi thẳng đến hộp thư của tôi.',
    scene_contact_do:     'Gửi email',
    scene_pause:          'Tạm dừng',
    scene_play:           'Chạy tiếp',

    // Quantum HUD panels (3D scene)
    panel_about_eyebrow:        'Hồ sơ',
    panel_exp_eyebrow:          'Kinh nghiệm',
    panel_exp_title:            '5 năm xây dựng hệ thống ML',
    panel_exp_subhead:          'Dòng thời gian sự nghiệp',
    panel_skills_eyebrow:       'Kỹ năng · Công nghệ',
    panel_skills_title:         'Backend + AI, từ đầu đến cuối',
    panel_skills_punch:         'LLM / RAG · Docker · Kubernetes',
    panel_skills_narrative:     'Từ nguyên mẫu nghiên cứu đến hệ thống chịu được tải production — Python và C++ là thế mạnh; TypeScript, Vue3, React và Django bổ trợ phần full-stack.',
    panel_skills_stat_accuracy: 'độ chính xác mô hình',
    panel_skills_stat_uptime:   'pipeline ổn định',
    panel_skills_levels:        'Mức độ kỹ năng',
    panel_proj_eyebrow:         'Dự án',
    panel_proj_shipped:         'hệ thống đã triển khai',
    panel_proj_subhead:         'Dự án tiêu biểu',
    panel_papers_eyebrow:       'Bài báo · Giải thưởng',
    panel_papers_title:         'Nghiên cứu được ghi nhận',
    panel_papers_punch:         'hội nghị bình duyệt',
    panel_papers_subhead:       'Bình duyệt & giải thưởng',
    panel_contact_eyebrow:      'Liên hệ',
    panel_contact_title:        'Cùng xây dựng',
    panel_contact_cv:           'Tải CV',

    // Guided tour pill
    tour_touring:  'Đang tham quan…',
    tour_idle:     'Chờ · sắp chạy lại…',
    tour_stopped:  'Đã dừng tham quan',
    tour_stop:     'Dừng',

    // Scene chrome / dock
    scene_back:     '← Về tổng quan',
    scene_classic:  'Xem bản cổ điển',
    scene_sections: 'Mục',

    // Footer
    footer_rights:      'Đã đăng ký bản quyền.',
    footer_built_with:  'Xây dựng với',
    footer_deployed_on: '& triển khai trên',

    // 404
    not_found_eyebrow:  'Lỗi',
    not_found_message:  'Ối — trang này không tồn tại hoặc đã được di chuyển.',
    not_found_back:     'Về trang chủ',

    // Project detail
    project_back_link:  'Tất cả dự án',
    project_stars_label: 'Sao GitHub',
    project_source:     'Mã nguồn',
    project_demo:       'Xem demo',
    project_readme_heading: 'Từ README',
    project_readme_vi_note: 'Nội dung kỹ thuật bằng tiếng Anh',
    project_updated_label: 'Cập nhật',
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type StringKey = keyof typeof STRINGS.en;
