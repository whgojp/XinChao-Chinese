# XinChao Chinese

## Tiếng Việt

XinChao Chinese là một công cụ học phát âm tiếng Trung dành cho người Việt. Ứng dụng tập trung vào pinyin, thanh mẫu, vận mẫu, âm dễ nhầm, bảng âm tiết và từ vựng HSK. Giao diện mặc định hiển thị tiếng Việt để người học bắt đầu nhanh hơn.

### Tính năng chính

- Bảng pinyin tương tác với thanh mẫu, vận mẫu và âm tiết đầy đủ.
- Âm thanh MP3 cục bộ cho thanh mẫu, vận mẫu và hơn 1.700 âm tiết pinyin.
- Luyện âm dễ nhầm cho người Việt, ví dụ `b / p`, `zh / ch / sh / r`, `z / c / s`.
- Từ điển HSK mới với 11.091 mục từ, bộ lọc theo cấp độ, loại từ và tìm kiếm.
- Phân trang trong từ điển HSK để xem đầy đủ từng cấp.
- Theo dõi trạng thái học: mới, đang học, dễ nhầm và đã nắm vững.
- Hỗ trợ ba ngôn ngữ giao diện: Tiếng Việt, 中文, English.
- Có thể chạy bằng Vite hoặc triển khai bằng Docker + nginx.

### Chạy trên máy local

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal, thường là:

```text
http://localhost:5175/
```

### Build production

```bash
npm run build
```

### Triển khai bằng Docker

```bash
docker compose up -d --build
```

Mặc định container expose website tại:

```text
http://localhost:8080/
```

### Nguồn âm thanh

Âm thanh pinyin được đối chiếu và bổ sung từ dự án mã nguồn mở:

- https://github.com/zispace/hanyu-pinyin-audio

---

## 中文

XinChao Chinese 是一个面向越南语学习者的中文发音入门工具。项目围绕拼音、声母、韵母、易混音、音节表和 HSK 词汇学习设计，默认首页语言为越南语。

### 功能

- 交互式拼音表，覆盖声母、韵母和拼音组合。
- 本地 MP3 发音资源，包含声母、韵母和 1,700+ 拼音音节。
- 针对越南语学习者的易混音训练。
- 新版 HSK 字典，共 11,091 个词条，支持等级、单字/词语和搜索筛选。
- HSK 字典支持分页，能够完整浏览每个等级。
- 学习状态标记：新内容、学习中、易错、已掌握。
- 支持越南语、中文、英文三种界面语言。
- 支持本地 Vite 开发和 Docker + nginx 部署。

### 本地运行

```bash
npm install
npm run dev
```

### 生产构建

```bash
npm run build
```

### Docker 部署

```bash
docker compose up -d --build
```

默认访问地址：

```text
http://localhost:8080/
```

### 音频来源

拼音音频参考并整合自开源项目：

- https://github.com/zispace/hanyu-pinyin-audio

---

## English

XinChao Chinese is a Mandarin pronunciation learning tool built for Vietnamese speakers. It focuses on pinyin, initials, finals, confusing sounds, syllable practice, and HSK vocabulary. The default interface language is Vietnamese.

### Features

- Interactive pinyin workspace for initials, finals, and syllable combinations.
- Local MP3 audio for initials, finals, and 1,700+ pinyin syllables.
- Confusing-sound practice tailored to Vietnamese learners.
- New HSK dictionary with 11,091 entries, level filters, entry-type filters, and search.
- Paginated HSK dictionary browsing so every level can be fully explored.
- Learning status tracking: new, learning, difficult, and mastered.
- Three interface languages: Vietnamese, Chinese, and English.
- Vite development workflow and Docker + nginx production deployment.

### Run Locally

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
```

### Docker Deployment

```bash
docker compose up -d --build
```

Default local Docker URL:

```text
http://localhost:8080/
```

### Audio Credits

Pinyin audio assets were matched and supplemented from the open-source project:

- https://github.com/zispace/hanyu-pinyin-audio
