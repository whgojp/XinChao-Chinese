# XinChao Chinese

[English](README.md) | [中文](README.zh-CN.md)

XinChao Chinese là một ứng dụng nhập môn tiếng Trung, tổ chức nội dung theo bốn hướng học: phát âm, chữ Hán, diễn đạt và ôn tập. Ứng dụng hướng tới trải nghiệm luyện tập thực tế, không chỉ là trang tham khảo.

## Lộ Trình Học

**Phát âm**

- Âm pinyin cơ bản
- Kết hợp pinyin
- Luyện âm dễ nhầm

**Chữ Hán**

- Nhập môn chữ Hán
- Thứ tự nét
- Ghép chữ thành từ

**Diễn đạt**

- Mẫu câu cơ bản
- Từ vựng tần suất cao
- Câu ngắn / bài học

**Ôn tập**

- Sổ lỗi sai
- Tiến độ học tập

## Tính Năng

- Bảng chữ cái pinyin tương tác với 23 thanh mẫu và 24 vận mẫu.
- Bảng kết hợp pinyin với 418 âm tiết tiếng Phổ thông hợp lệ.
- Âm thanh phát âm cục bộ, được đối chiếu và bổ sung từ nguồn âm thanh pinyin mã nguồn mở.
- Luyện âm dễ nhầm với cặp âm tối thiểu, giao diện nghe phân biệt, giao diện đọc nhại và trạng thái học tập.
- Từ điển HSK được tách theo cấp độ để tải nhanh và duyệt đầy đủ.
- Học chữ Hán với pinyin, nghĩa, từ ví dụ và luyện thứ tự nét.
- Module diễn đạt gồm mẫu câu, ghi chú ngữ pháp và bài học theo tình huống.
- Theo dõi tiến độ cục bộ với các trạng thái: chưa học, đang học, dễ sai, đã nắm vững.
- Hỗ trợ triển khai production bằng Docker + nginx.

## Phạm Vi MVP

- Chưa có hệ thống tài khoản.
- Chưa có backend hoặc đồng bộ đám mây.
- Trạng thái học được lưu trong `localStorage` của trình duyệt.
- Các phần nghe phân biệt và đọc nhại hiện là giao diện quy trình luyện tập; có thể mở rộng thêm nhận diện giọng nói hoặc chấm điểm sau.
- Dữ liệu từ điển HSK nằm trong `public/data/hsk-dictionary`, không đóng gói toàn bộ vào JavaScript frontend.

## Công Nghệ

- React
- TypeScript
- Vite
- Hanzi Writer
- nginx
- Docker

## Chạy Cục Bộ

```bash
npm install
npm run dev
```

Địa chỉ dev mặc định:

```text
http://localhost:5174/
```

## Build

```bash
npm run build
```

## Triển Khai Docker

```bash
docker compose up -d --build
```

Địa chỉ Docker mặc định:

```text
http://localhost:8080/
```

## Nguồn Âm Thanh

Tài nguyên âm thanh pinyin được đối chiếu và bổ sung từ:

- https://github.com/zispace/hanyu-pinyin-audio

## License

Dự án hiện chưa khai báo giấy phép. Nên bổ sung License trước khi phân phối công khai hoặc nhận đóng góp bên ngoài.
