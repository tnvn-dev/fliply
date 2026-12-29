# Quy tắc đặt tên trong dự án Flashcard

Áp dụng cho mã JavaScript và TypeScript do dự án viết, kể cả mã kiểm thử. Quy ước chính: **đặt tên biến bằng tiếng Anh, dùng `camelCase` và mô tả rõ giá trị mà biến lưu giữ**. Quy tắc viết hoa tham khảo phần *Identifiers* của [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html#identifiers). Các ví dụ và thuật ngữ dưới đây thống nhất cách áp dụng trong dự án.

## 1. Chọn tên theo vai trò

| Vai trò | Quy tắc | Nên dùng | Tránh dùng |
| --- | --- | --- | --- |
| Biến, tham số, thuộc tính nội bộ | `camelCase`, danh từ hoặc cụm danh từ | `currentCard`, `selectedTopicId` | `data1`, `theHienTai`, `selectedTopicID` |
| Danh sách | Danh từ số nhiều | `reviewCards`, `cardIds` | `reviewCard` cho cả danh sách |
| Bảng tra cứu | Nêu rõ khóa tra cứu | `cardsById`, `progressByCardId` | `map1`, `lookup` |
| Giá trị đúng/sai | Câu hỏi khẳng định với `is`, `has`, `can`, `should` | `isFlipped`, `hasImage`, `canReview` | `flag`, `isNotHidden` |
| Số lượng | Kết thúc bằng `Count` | `reviewCardCount` | `num`, `total` khi chưa rõ đang đếm gì |
| Đại lượng có đơn vị | Ghi đơn vị ở cuối tên | `delayMs`, `imageSizeBytes`, `imageWidthPx` | `delay`, `size`, `width` khi có thể nhầm đơn vị |
| Hàm | `camelCase`, động từ + đối tượng; hàm kiểm tra dùng dạng đúng/sai | `loadTopics`, `saveProgress`, `isCardDue` | `doStuff`, `processData`, `check` |
| Hằng số cấu hình cố định ở cấp mô-đun | `UPPER_SNAKE_CASE` | `DEFAULT_LOCALE`, `MAX_IMAGE_WIDTH_PX` | `MAX_WIDTH` khi chưa rõ đối tượng và đơn vị |
| Lớp, kiểu, interface, component nếu có | `PascalCase`, không thêm tiền tố chỉ kiểu | `StudySession`, `CardProgress`, `FlashcardView` | `IStudySession`, `TCardProgress` |

**Không phải mọi `const` đều là hằng số cấu hình.** Giá trị lấy từ người dùng hoặc tính trong một lượt học vẫn dùng `camelCase`, chẳng hạn `const currentCard = cards[currentCardIndex]`.

## 2. Dùng cùng một từ cho cùng một khái niệm

- `topic` là chủ đề, `deck` là bộ thẻ, `card` là một thẻ, `word` là từ hoặc cụm từ trên thẻ. Không dùng `word` làm ID: `love (n)` và `love (v)` là hai thẻ khác nhau.
- `currentCardId` là mã ổn định để lưu tiến độ. `currentCardIndex` là vị trí trong mảng, bắt đầu từ 0. `currentCardNumber` là số thứ tự hiển thị, bắt đầu từ 1. Xáo trộn thẻ có thể đổi vị trí nhưng không được đổi ID.
- `uiLocale` là ngôn ngữ giao diện. `meaningVi` là nghĩa tiếng Việt của thẻ, không đổi theo `uiLocale`.
- Coi chữ viết tắt thông dụng là một từ: `cardId`, `imageUrl`, `parseTsv`. Không tự rút gọn thành `crd`, `imgU` hoặc `prg`. Không thêm tiền tố kiểu dữ liệu như `strWord` hay `arrCards`.
- Giữ tên ngắn khi ngữ cảnh đã rõ: trong `cards.map(...)`, dùng `card` cho từng phần tử. Tên một chữ như `i` chỉ dùng cho chỉ số trong vòng lặp ngắn, không dùng để lưu ID thẻ.

## 3. Tên ở ranh giới giữa các phần của dự án

- **TSV:** giữ nguyên tên cột `snake_case` trong dữ liệu gốc. Chuyển sang `camelCase` tại nơi đọc dữ liệu: `part_of_speech` → `partOfSpeech`, `meaning_vi` → `meaningVi`, `image_id` → `imageId`. Khi xuất lại TSV, dùng đúng tên cột gốc. Không đổi giá trị ID.
- **i18n:** dùng khóa theo chức năng, mỗi phần viết `camelCase`, ví dụ `study.flip`, `study.showPhotoHint`. Dùng cùng khóa ở các ngôn ngữ, giữ hậu tố số nhiều theo thư viện. Không dùng câu đã dịch làm tên biến hoặc khóa lưu trữ.
- **Sự kiện giao diện:** dùng `on` cho hàm được truyền vào, `handle` cho hàm xử lý tại chỗ, ví dụ `onCardFlip` và `handleCardFlip`. Nếu dùng React, tên hook bắt đầu bằng `use`, ví dụ `useStudySession`.
- **Tệp và thư mục mới:** dùng `kebab-case`, ví dụ `study-session/`, `calculate-progress.ts` và `calculate-progress.test.ts`. Nếu dùng React, tệp component theo tên component, ví dụ `FlashcardView.tsx`. Giữ tên do công cụ quy định và mã ngôn ngữ chuẩn như `zh-Hans`.

## 4. Kiểm tra khi thêm hoặc đổi tên

- [ ] Đọc tên ở nơi sử dụng có phân biệt được một thẻ, danh sách thẻ, số lượng, vị trí và ID không?
- [ ] Đã dùng đúng thuật ngữ, kiểu viết hoa và đơn vị trong mã lẫn kiểm thử chưa?
- [ ] Đã cập nhật mọi nơi tham chiếu mà không vô tình đổi tên cột TSV, khóa i18n, ID hoặc khóa dữ liệu đã lưu chưa? Nếu bắt buộc đổi dữ liệu đã lưu, cần có cách chuyển đổi và kiểm thử với bản cũ.
