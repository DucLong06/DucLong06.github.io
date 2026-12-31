---
company: "Cyber Eye Technology"
role:
  en: "Software Engineer"
  vi: "Kỹ sư phần mềm"
period:
  start: "2020-06"
  end: "2023-01"
stack:
  - Python
  - "C#"
  - C++
  - OpenCV
  - PyTorch
  - Django
  - ReactJS
  - Docker
  - Nginx
order: 2
highlights:
  - title: { en: "AX-OCR", vi: "AX-OCR" }
    scene: ocr
    body:
      en: "Vietnamese OCR engine, winner of the Sao Khuê Award 2022 (VINASA). I led text segmentation and post-processing: 98% on digits, 96% on handwritten characters. Inference runs offline in C++ on CPU, for scanners and printers. PDF to DOCX keeps about 80% of the formatting."
      vi: "Engine OCR tiếng Việt, đạt Giải thưởng Sao Khuê 2022 (VINASA). Tôi phụ trách phân đoạn văn bản và hậu xử lý: 98% với chữ số, 96% với chữ viết tay. Suy luận chạy offline bằng C++ trên CPU, dùng cho máy quét và máy in. Chuyển PDF sang DOCX giữ khoảng 80% định dạng."
    metric: { value: { en: "98%", vi: "98%" }, label: { en: "accuracy on digits", vi: "độ chính xác với chữ số" } }
  - title: { en: "API Marketplace", vi: "API Marketplace" }
    body:
      en: "A RapidAPI-style platform that packages AX-OCR as a consumable service with trial and billing, plus data pipelines for bidding statistics."
      vi: "Nền tảng kiểu RapidAPI, đóng gói AX-OCR thành dịch vụ có dùng thử và tính phí, cùng các data pipeline thống kê đấu thầu."
---

#### AX-OCR — Vietnamese OCR Engine

Core team on AX, Vietnam's leading Vietnamese OCR engine — winner of the **Sao Khuê Award 2022 (VINASA)**. Led text segmentation and post-processing pipeline.

- **98% accuracy** on digits · **96%** on handwritten chars, names, addresses · **97%** on handwritten dates.
- Offline C++ CPU-only inference for edge deployment on scanners and printers.
- PDF→DOCX converter maintaining **~80% formatting fidelity** on non-searchable scanned PDFs.
- Extracting structured fields from ID cards, resumes, insurance forms, and more.

#### API Marketplace

RapidAPI-style intermediary system allowing sellers to register and package APIs for sale, and customers to purchase and trial them.

- Packaged AX OCR as a consumable API service with trial and billing system.
- Stack: Python · Django · ReactJS · Docker · Nginx.

#### BID Statistics

Data pipeline crawling bidding data from the internet, cleaning raw data into structured relational data, and importing into the database.

- Stack: Python · C# · SQL · Selenium · BeautifulSoup.
