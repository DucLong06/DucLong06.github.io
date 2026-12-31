---
company: "FPT Telecom"
role:
  en: "Engineer"
  vi: "Kỹ sư"
period:
  start: "2023-01"
  end: null
unit:
  en: "CSOC, Cyber Security Operations Center"
  vi: "CSOC, Trung tâm Điều hành An ninh mạng"
stack:
  - Python
  - vLLM
  - Kubernetes
  - "GitLab CI/CD"
  - Django
  - FastAPI
  - Vue3
  - TailwindCSS
  - Langchain
  - ChromaDB
  - "Vertex AI"
  - GCP
  - Docker
order: 1
highlights:
  - title: { en: "AI Gateway & LLM Guardrails", vi: "AI Gateway & LLM Guardrails" }
    scene: hero
    body:
      en: "I own the internal gateway end to end: a self-hosted LLM proxy routing traffic to a vLLM inference cluster on 2× NVIDIA DGX Spark, deployed on Kubernetes with GitLab CI/CD. The guardrails on top filter prompts and responses and detect abuse, aligned with the OWASP LLM Top 10. I wrote the integration design, run day-2 operations, and guide a small team building the test harness."
      vi: "Tôi phụ trách toàn bộ gateway nội bộ: LLM proxy tự vận hành, định tuyến traffic đến cụm suy luận vLLM trên 2× NVIDIA DGX Spark, triển khai trên Kubernetes với GitLab CI/CD. Lớp guardrail phía trên lọc prompt và phản hồi, phát hiện lạm dụng, bám theo OWASP LLM Top 10. Tôi viết thiết kế tích hợp, lo vận hành day-2 và hướng dẫn một nhóm nhỏ xây bộ kiểm thử."
  - title: { en: "GitLab Bot: AI code review", vi: "GitLab Bot: review code bằng AI" }
    scene: review
    body:
      en: "Automated review across 5,000+ repos, up to 3,000 merge requests a day, with 90%+ accuracy on security issues. Summaries, SAST scanning, and fix suggestions with full codebase impact analysis."
      vi: "Review tự động trên hơn 5.000 repo, tối đa 3.000 merge request mỗi ngày, độ chính xác trên 90% với lỗi bảo mật. Có tóm tắt, quét SAST và gợi ý sửa kèm phân tích ảnh hưởng toàn codebase."
    metric: { value: { en: "3,000", vi: "3.000" }, label: { en: "merge requests a day at peak", vi: "merge request mỗi ngày lúc cao điểm" } }
  - title: { en: "Customer service RAG chatbot", vi: "Chatbot RAG chăm sóc khách hàng" }
    scene: rag
    body:
      en: "dvkh247.fpt.net, on Vertex AI, ChromaDB and GCS. 75.5% response accuracy on telecom package consultation."
      vi: "dvkh247.fpt.net, chạy trên Vertex AI, ChromaDB và GCS. Độ chính xác câu trả lời 75,5% khi tư vấn gói cước."
    metric: { value: { en: "75.5%", vi: "75,5%" }, label: { en: "response accuracy", vi: "độ chính xác câu trả lời" } }
  - title: { en: "Blacklist Bot", vi: "Blacklist Bot" }
    scene: blacklist
    body:
      en: "Near-real-time crawler of government SOC threat feeds that blocks malicious domains across the network for FPT Telecom users."
      vi: "Crawler gần thời gian thực lấy dữ liệu đe dọa từ các SOC của chính phủ, chặn tên miền độc hại trên toàn mạng cho người dùng FPT Telecom."
  - title: { en: "TechHub and event apps", vi: "TechHub và ứng dụng sự kiện" }
    body:
      en: "A Reddit-style internal knowledge platform in Django and Vue 3 with 5,000+ users, plus event apps for 1,000+ executives built in 2-week sprints."
      vi: "Nền tảng chia sẻ kiến thức nội bộ kiểu Reddit bằng Django và Vue 3 với hơn 5.000 người dùng, cùng các ứng dụng sự kiện cho hơn 1.000 lãnh đạo, làm trong sprint 2 tuần."
    metric: { value: { en: "5,000+", vi: "5.000+" }, label: { en: "internal users", vi: "người dùng nội bộ" } }
  - title: { en: "Talks and labs", vi: "Chia sẻ và thực hành" }
    body:
      en: "Internal talks and hands-on labs on LLM security: the OWASP LLM Top 10, real-world incidents and CVEs."
      vi: "Các buổi chia sẻ và lab nội bộ về bảo mật LLM: OWASP LLM Top 10, sự cố thực tế và CVE."
---

#### GitLab Bot — AI Code Review

Automated code review across **5,000+ repos**, processing up to **3,000 MRs/day**. Achieved **90%+ accuracy** on security issues and **70%** on general quality.

- MR summarization, SAST scanning, fix suggestions with full codebase impact analysis.
- Detects vulnerabilities, secrets, and anti-patterns; posts structured review comments per MR.

#### Customer Service RAG Chatbot

RAG chatbot (`dvkh247.fpt.net`) built on **Vertex AI + ChromaDB + GCS**, achieving **75.5% response accuracy** for telecom package consultation at scale.

- GCP infrastructure: GCS for document storage, ChromaDB as vector store.
- Context-aware responses drawn from internal documentation corpus.

#### Blacklist Bot — Real-Time Web Security

Near-real-time crawler ingesting government SOC threat feeds → instant domain blocking across FPT Telecom's network.

- BeautifulSoup + Selenium pipeline; enriched with [web-check](https://github.com/Lissy93/web-check) for threat intelligence.

#### TechHub — Internal Knowledge Platform

Reddit-style social knowledge-sharing platform for FPT Telecom's technology division, now serving **5,000+ internal users**.

- UI/UX designed in Figma; full-stack delivered with Django + Vue3.

#### Enterprise Event Solutions

4-person team delivered full-stack conference apps for **1,000+ executives** within **2-week sprints** (FPT Telecom Strategic Conference 2022 & 2023).

- End-to-end: UI/UX design → backend → AI gamification features for team competitions.
