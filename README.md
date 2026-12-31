# Fliply — Học từ vựng tiếng Anh

## Chạy trên máy

Mở terminal tại thư mục chứa [package.json](package.json). Dự án đã được kiểm tra với Node.js 24 và npm 11. Nếu đây là bản sao mới chưa cài thư viện, chạy `npm ci` trước.

```sh
npm run dev
```

Mở địa chỉ **Local** do Vite in ra, thường là http://localhost:5173/. Giữ terminal mở trong lúc học, nhấn `Ctrl+C` để dừng. Muốn thử bản build, chạy `npm run build` rồi `npm run preview` và mở địa chỉ mới mà Vite báo. Không mở trực tiếp tệp HTML trong `dist`.

**Lưu ý về tiến độ:** hãy dùng lại cùng trình duyệt, hồ sơ và địa chỉ, kể cả số cổng. `localhost` và `127.0.0.1` có vùng lưu riêng; bản dev và bản preview ở hai cổng khác nhau cũng vậy. Nếu không thấy bộ thẻ vừa tạo, kiểm tra địa chỉ trước khi nhập lại.

## Học thử

1. Đổi mục tiêu hôm nay thành **3 thẻ**, rồi chọn **Bắt đầu học**.
2. Nhìn ảnh, nhập từ hoặc cụm từ tiếng Anh rồi nhấn **Kiểm tra** hoặc Enter. Có thể mở **Gợi ý bằng phiên âm** mà không mất lượt. Nếu sai hoặc bỏ trống, bạn được thử lại.
3. Nhập đúng hai thẻ đầu. Ở thẻ thứ ba, chọn **Lật thẻ** để xem đáp án và bỏ qua. Sau mỗi đáp án, chọn **Tiếp theo**. Cuối lượt, chọn **Ôn thẻ đã bỏ qua** để thử lại đúng thẻ thứ ba.

**Tiến độ từng thẻ:** đúng 1–19 lần là **Đã học**, đủ 20 lần là **Đã nhớ**. Mỗi lần thẻ xuất hiện chỉ được cộng tối đa một lần. Có thể học lại ngay trong ngày. Lật thẻ không cộng hay trừ lần đúng, nhưng đánh dấu **Cần ôn** đến khi bạn nhập đúng ở lượt sau. Tải lại trang sau khi xem đáp án không mở lại ô nhập cho lượt đó.

**Mục tiêu ngày** chỉ tính mỗi thẻ gõ đúng một lần trong ngày, độc lập với mốc 20 lần của từng thẻ. Với dữ liệu cũ, thẻ từng tự đánh dấu **Đã nhớ** có ghi chú trong phần chi tiết, không được quy đổi thành lần gõ đúng. Các thẻ **Cần ôn** vẫn nằm trong danh sách ôn.

Đổi ngôn ngữ ở đầu trang chỉ thay đổi giao diện, không dịch lại từ tiếng Anh, nghĩa tiếng Việt hoặc nội dung tự nhập.

## Sửa hoặc thêm từ

- **Chỉ dùng cho cá nhân:** tạo bộ hoặc sửa thẻ ngay trong giao diện. Chọn ảnh có sẵn hoặc tải JPEG, PNG, WebP từ thiết bị. Ứng dụng nén ảnh tại chỗ. Bộ thẻ, ảnh tự thêm và tiến độ nằm trong IndexedDB; lựa chọn ngôn ngữ nằm trong localStorage. Không có đồng bộ giữa các thiết bị. Xóa dữ liệu trang web có thể làm mất các thay đổi này.
- **Thay đổi bộ từ mặc định:** sửa các tệp trong [data/](data/). Thay đổi trong giao diện không ghi ngược vào các tệp này. Nếu đã sửa hoặc xóa một thẻ trong trình duyệt, lựa chọn cá nhân vẫn được ưu tiên khi tải lại.

| Chủ đề | Tệp dữ liệu |
| --- | --- |
| Thiết bị gia dụng | [01-appliances.tsv](data/01-appliances.tsv) |
| Gia đình và Bạn bè | [02-family-and-friends.tsv](data/02-family-and-friends.tsv) |
| Nơi chốn và Các tòa nhà | [03-places-and-buildings.tsv](data/03-places-and-buildings.tsv) |

Giữ định dạng **UTF-8**, cột cách nhau bằng **tab**, mỗi bản ghi một dòng. Khi sửa chính tả hay đổi thứ tự, giữ nguyên `id` vì tiến độ gắn với mã này. Khi thêm từ hoặc nghĩa mới, dùng `id` mới không trùng trong toàn bộ kho, kể cả khi từ tiếng Anh trùng nhau. Không tái sử dụng mã của thẻ đã xóa cho một nghĩa khác.

- Mỗi thẻ mặc định cần `id`, `word`, `part_of_speech`, `meaning_vi`, `image_id` và `ipa`. Có thể thêm cột `example` và `translation` cho câu ví dụ và bản dịch. Nếu `word` có nhiều cách viết hoặc tên gọi, ngăn cách bằng `/` (ví dụ `fridge/refrigerator`); nhập một trong hai là đủ. Khi chấm, ứng dụng bỏ qua khác biệt chữ hoa, khoảng trắng thừa và dấu nháy đơn, coi dấu gạch nối như khoảng trắng.
- Cột `ipa` ghi phiên âm trong dấu `/…/`, ví dụ `/ˈfrɪdʒ/, /rəˈfrɪdʒɝˌeɪtɝ/`. Nguồn: [ipa-dict, tiếng Anh Mỹ](https://github.com/open-dict-data/ipa-dict#credits), dựa trên cmudict-ipa và CMUdict. Một số ký hiệu đã được chuẩn hóa, một số cụm từ và chữ viết tắt đã được ghép hoặc hiệu chỉnh thủ công. Xem [ghi công và giấy phép](public/ipa-licenses.txt). Phiên âm nằm sẵn trong ứng dụng, không cần gửi câu trả lời đi tra cứu. Với thẻ tự tạo, phiên âm là tùy chọn; nếu để trống, nút gợi ý sẽ không hiện.
- Tra `image_id` trong [images.tsv](data/images.tsv). Các thẻ cùng nghĩa có thể dùng chung mã ảnh. Với ảnh mới, đặt một bản WebP đã tối ưu trong [public/images/](public/images/) và thêm một dòng mô tả Việt–Anh, nguồn, tác giả, giấy phép, liên kết giấy phép và cách chỉnh sửa. Cột `file` dùng dạng `images/ten-anh.webp`. Chỉ dùng ảnh cho phép chỉnh sửa và phân phối lại; giữ đúng điều kiện ghi công và chia sẻ cùng giấy phép nếu có.
- Muốn thêm chủ đề, tạo tệp TSV cùng cấu trúc và đăng ký `id`, `name_en`, `name_vi`, `file` trong [topics.tsv](data/topics.tsv). Không dùng tên đã dịch làm mã. Dữ liệu được đóng gói lúc build; chạy lại `npm run build` để cập nhật bản preview.
- Mỗi chủ đề có một ảnh bìa WebP ngang (khoảng 2:1) trong [public/covers/](public/covers/). Thêm một dòng trong [covers.tsv](data/covers.tsv) với `topic_id` trùng `id` của chủ đề, `file` dạng `covers/ten-anh.webp`, mô tả Việt–Anh và thông tin ghi công như ảnh từ vựng. Trang chủ và hộp thoại nguồn ảnh dùng chung bảng này.

## Kiểm tra khi thay đổi dự án

Quy tắc đặt tên nằm trong [docs/naming-conventions.md](docs/naming-conventions.md). Mã quản lý bộ thẻ ở [src/features/decks/](src/features/decks/), quy tắc học ở [src/features/study/](src/features/study/) và bản dịch giao diện ở [src/locales/](src/locales/).

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Nếu máy mới chưa có trình duyệt cho Playwright, chạy `npx playwright install chromium webkit` sau `npm ci`. Bộ kiểm thử trình duyệt tự mở máy chủ cục bộ ở cổng 5196. Khi chủ động đổi danh sách chủ đề hoặc số thẻ mặc định, đối chiếu lại các kỳ vọng trong [catalog.test.ts](src/features/decks/catalog.test.ts) và [e2e/](e2e/). Mô phỏng cảm ứng không thay thế việc thử bàn phím ảo, chọn ảnh và xoay màn hình trên điện thoại thật.

## Triển khai tự động với GitHub và Cloudflare

Website là ứng dụng tĩnh: Cloudflare chỉ cần chạy `npm run build` và phục vụ thư mục `dist`. Cấu hình [wrangler.jsonc](wrangler.jsonc) đã đặt sẵn tên Worker `fliply`, thư mục tài sản `dist` và Node `24.16.0` trong [.nvmrc](.nvmrc). Không có máy chủ hay biến bí mật phía máy chủ.

1. Tạo một kho **GitHub trống** (không thêm README hay `.gitignore`), rồi đẩy nhánh `main` của dự án lên kho đó.
2. Trong Cloudflare, mở **Workers & Pages → Create application → From Git repository** và cấp quyền cho Cloudflare đọc kho vừa tạo.
3. Chọn kho GitHub và đặt tên ứng dụng `fliply` (trùng `name` trong `wrangler.jsonc`). Giữ nhánh sản xuất là `main`, thư mục gốc `/`.
4. Với lệnh build, dùng `npm run build`; với lệnh deploy, dùng `npx wrangler deploy`. Nếu bảng nhập liệu có mục Node version, đặt `24.16.0` (hoặc thêm biến build `NODE_VERSION=24.16.0`).
5. Hoàn tất tạo ứng dụng. Từ đó mỗi lần đẩy commit lên `main`, Cloudflare cài thư viện, build và phát hành bản mới. Pull request hoặc nhánh khác có thể tạo bản xem trước nếu bật trong cài đặt Git.

Địa chỉ Workers thường có dạng `https://fliply.<tên-tài-khoản>.workers.dev`. Khi đổi tên Worker, sửa `name` trong `wrangler.jsonc` rồi commit để Cloudflare tạo Worker mới. Tên miền riêng có thể nối sau trong phần cài đặt tên miền của Worker. Dữ liệu học vẫn nằm riêng trong trình duyệt ở từng địa chỉ; dữ liệu ở bản chạy cục bộ không được chuyển lên đám mây.

