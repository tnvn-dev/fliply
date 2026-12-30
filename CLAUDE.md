# Flashcard học tiếng Anh

## Ba nguyên tắc phát triển bắt buộc — ưu tiên cao nhất

1. **Tổ chức thư mục rõ ràng, dễ tìm và dễ mở rộng.** Nhóm mã theo tính năng. Đặt giao diện, quy tắc xử lý và kiểm thử của từng tính năng gần nhau, trong các tệp riêng theo trách nhiệm. Chỉ chuyển mã sang phần dùng chung khi nhiều tính năng thực sự cần đến nó.
2. **Viết mã dễ hiểu, dễ kiểm thử và dễ thay đổi.** Mỗi hàm và mô-đun có một trách nhiệm rõ ràng. Tách quy tắc học và tính tiến độ khỏi giao diện, cách đọc TSV và cách lưu dữ liệu. Ví dụ, phải kiểm thử được việc chọn thẻ cần ôn mà không cần mở trình duyệt hay kết nối IndexedDB. Không sao chép cùng một quy tắc vào nhiều màn hình.
3. **Đặt tên nhất quán theo [quy tắc đặt tên của dự án](docs/naming-conventions.md).** Đọc và áp dụng tài liệu này trước khi viết hoặc sửa mã. Dùng tiếng Anh và `camelCase` cho biến, tham số và thuộc tính nội bộ. Phân biệt `currentCardId` (mã thẻ ổn định) với `currentCardIndex` (vị trí có thể thay đổi). Giữ nguyên tên cột TSV khi đọc và xuất dữ liệu.

### Cách tổ chức thư mục khi triển khai

Chỉ tạo thư mục khi có nội dung. Sơ đồ dưới đây minh họa nơi đặt từng loại tệp, không yêu cầu tạo sẵn toàn bộ cấu trúc.

```text
flashcard-web/
├── docs/                  Tài liệu và quy ước phát triển
├── data/                  Dữ liệu TSV về chủ đề, từ vựng và ảnh
├── public/images/         Ảnh minh họa đã tối ưu
└── src/
    ├── app/               Khởi tạo ứng dụng và kết nối các tính năng
    ├── features/
    │   ├── decks/         Quản lý bộ thẻ và từ vựng
    │   └── study/         Lật thẻ, đánh giá và chọn thẻ cần ôn
    ├── shared/            Mã dùng chung, không phụ thuộc vào tính năng cụ thể
    ├── i18n/              Cấu hình và chuyển đổi ngôn ngữ
    └── locales/           Bản dịch giao diện
```

**Trước khi bàn giao thay đổi mã:** kiểm tra vị trí tệp và cách đặt tên, bổ sung hoặc cập nhật kiểm thử cho hành vi thay đổi. Chạy các bước dự án đã cấu hình: kiểm tra mã (lint), kiểm tra kiểu, kiểm thử và build. Báo rõ bước nào lỗi hoặc chưa chạy.

## Trạng thái dự án

**Bản nháp chờ duyệt.** Chỉ bắt đầu viết mã hoặc cài đặt công cụ khi người dùng yêu cầu triển khai. Phiên bản đầu phải hoạt động tốt trên điện thoại, dùng i18n cho giao diện Việt – Anh và có ảnh minh họa chân thực, dung lượng nhỏ cho từng thẻ. Thiết kế để có thể thêm tiếng Trung sau này. Các thông số kỹ thuật dưới đây là đề xuất.

## Mục tiêu

Giúp người học tự ôn từ vựng tiếng Anh qua các phiên học ngắn. Người học thử nhớ nghĩa trước khi lật thẻ, sau đó đối chiếu nghĩa với ảnh và chọn những từ cần ôn lại.

## Yêu cầu bắt buộc

### Ảnh minh họa chân thực, dung lượng nhỏ

- Mỗi thẻ có một ảnh ổn định, đúng với nghĩa đang học. Ưu tiên ảnh chụp thật, chủ thể rõ ở kích thước điện thoại, không có chữ tiết lộ đáp án. Ví dụ, `iron` trong chủ đề thiết bị gia dụng là bàn ủi, không phải kim loại. Với `friendly`, chọn cảnh một người mỉm cười chào đón người khác.
- Mặc định hiện ảnh ở mặt sau cùng nghĩa. Mặt trước có nút **Gợi ý bằng ảnh / Show photo hint** để người học tự chọn xem ảnh mà chưa cần lật thẻ. Chỉ hiển thị ảnh và mô tả thay thế khi mở gợi ý hoặc lật thẻ. Dịch nhãn và mô tả theo ngôn ngữ giao diện.
- Chọn ảnh tự chụp hoặc ảnh có giấy phép cho phép chỉnh sửa và phân phối lại. Lưu nguồn, tác giả, giấy phép và thông tin chỉnh sửa; hiển thị ghi công khi cần. Không phụ thuộc vào liên kết ảnh ngẫu nhiên của bên thứ ba.
- Đề xuất liên kết thẻ với ảnh bằng `image_id`. Mỗi ảnh chỉ có một bản ghi trong `data/images.tsv` gồm ID, đường dẫn, mô tả Việt – Anh và thông tin nguồn. Các thẻ cùng nghĩa như `gas cooker` và `gas stove` có thể dùng chung ảnh. Không nhân bản ảnh khi đổi ngôn ngữ.
- Chỉ lưu một bản WebP đã cắt và nén cho mỗi ảnh trong website. Thử khung 4:3, tối đa 640 × 480 px, mục tiêu 20–40 kB/ảnh. Kiểm tra độ rõ trên điện thoại trước khi giảm chất lượng. Không đưa ảnh gốc, chuỗi Base64 hoặc bản sao ảnh vào dữ liệu tiến độ.
- Không tải cả kho ảnh khi mở trang. Chỉ tải ảnh khi cần hiển thị, tận dụng bộ nhớ đệm HTTP của trình duyệt và dành sẵn chỗ cho ảnh để nút không bị xê dịch. Nếu ảnh lỗi, vẫn cho phép lật thẻ và đánh giá.

### Phát âm từ vựng (audio mẫu)

- Thêm nút nghe phát âm trên thẻ đang học, ở **cả hai chế độ Nhập và Nói**. Nút này là **gợi ý**: chỉ phát âm, không lật thẻ, không hiện nghĩa tiếng Việt và không ghi kết quả hay đổi trạng thái thẻ. Người học dùng nó để nghe mẫu rồi tự nhập hoặc nói để hoàn thành — đặc biệt khi nhớ từ nhưng chưa phát âm đúng.
- **Vị trí:** đặt trong vùng thao tác của mặt trước, cạnh nút gợi ý IPA (cùng vùng `.flash-tools` / cụm gợi ý của mode hiện tại), để người học bấm mà không cần lật thẻ. Vùng chạm tối thiểu 44 × 44 CSS px và có `aria-label` dịch theo i18n.
- **Nguồn âm thanh:** ưu tiên file âm thanh thật của từ, lấy từ nguồn uy tín. Ưu tiên **Oxford Learner's Dictionaries** (âm đọc US/UK phát sẵn); nếu điều khoản hoặc kỹ thuật không cho tải được, dùng nguồn tương đương (ví dụ Forvo, Wikimedia Commons, hoặc âm thanh người bản xứ phát hành cho phép dùng). Không hotlink trực tiếp vào site bên thứ ba — phải tải hoặc có quyền dùng rồi lưu về.
- **Bản quyền & lưu trữ:** áp dụng nguyên tắc giống ảnh — mỗi âm thanh là một file nhỏ trong `public/audio/` (hoặc thư mục tương đương), ghi nguồn, tác giả, giấy phép trong `data/` (ví dụ thêm `data/audio.tsv` hoặc mở rộng `images.tsv`), chỉ hiển thị credit khi cần. Không dùng chuỗi Base64 hay nhúng audio vào code. Một từ có thể dùng chung một âm thanh; không nhân bản file khi đổi ngôn ngữ giao diện.
- **Định dạng & dung lượng:** dùng định dạng nén nhẹ cho web (`.mp3` hoặc `.ogg`/`opus`), mục tiêu khoảng **10–30 kB cho mỗi âm thanh** (chỉ đọc một từ, không phải bài nói). Không tải cả kho audio khi mở trang — chỉ tải khi người học bấm nghe, tận dụng HTTP cache, và **không tự phát**.
- **Phương án dự phòng:** với từ chưa có file audio, có thể dùng Web Speech API `speechSynthesis` của trình duyệt làm phương án tạm để không để nút bị hỏng — nhưng ưu tiên file audio thật vì chất giọng ổn định hơn. Nếu cả hai đều không khả dụng, ẩn nút hoặc hiện trạng thái “chưa có âm thanh” thay vì để lỗi.
- **Hành vi:** bấm một lần là phát hết âm thanh (hoặc dừng nếu đang phát). Dùng icon loa phù hợp, có trạng thái “đang phát” cho cả nhìn thấy và trình đọc màn hình. Tôn trọng `prefers-reduced-motion`, không lặp vô hạn, và vẫn phát được khi trình duyệt chặn autoplay vì chỉ chạy sau một cử chỉ người dùng.
- **i18n:** dịch toàn bộ nhãn nút, `aria-label`, trạng thái “Đang phát / Playing” và thông báo thiếu âm thanh theo ngôn ngữ giao diện; phát âm từ tiếng Anh thì dùng `lang="en"` và giữ nguyên nội dung học.
- **Không ảnh hưởng học:** nút chỉ để nghe; không tự đánh giá, không thay kết quả Nhập/Nói, không đổi thẻ đang xem. Khi đổi ngôn ngữ giao diện, không tải lại audio đang phát hay làm mất thẻ.

### Ưu tiên điện thoại

- Thiết kế cho màn hình nhỏ trước, sau đó điều chỉnh cho máy tính bảng và máy tính. Hỗ trợ Safari trên iPhone và Chrome trên Android, cả chiều dọc và chiều ngang.
- Mỗi lần hiển thị một thẻ kèm vị trí trong lượt học, ví dụ **Thẻ 3/10**. Cho phép từ dài, nghĩa và nhãn nút xuống dòng, không cắt chữ hoặc buộc người học cuộn ngang.
- Đặt nút lật thẻ và đánh giá ở vị trí dễ chạm bằng một tay. Vùng chạm tối thiểu 44 × 44 CSS px. Không để thanh điều hướng hệ thống hay bàn phím ảo che nội dung đang nhập hoặc cản thao tác.
- Hoàn thành được lượt học chỉ bằng cách chạm. Nếu hỗ trợ vuốt, vẫn phải có nút tương ứng. Hỗ trợ cả bàn phím, không phụ thuộc vào thao tác rê chuột hay chỉ dùng màu để phân biệt kết quả.

### Giao diện đa ngôn ngữ (i18n)

- **Bắt buộc dùng i18n cho toàn bộ giao diện ngay từ phiên bản đầu.** Đề xuất dùng `i18next` với JavaScript thuần hoặc kết hợp `react-i18next` nếu chọn React.
- Cho phép chọn **Tiếng Việt** (`vi`) hoặc **English** (`en`) ngay trong giao diện. Ghi nhớ lựa chọn trên thiết bị. Nếu chưa có lựa chọn hợp lệ, dùng tiếng Việt. Khi đổi ngôn ngữ, cập nhật thuộc tính `lang` của trang và nội dung giao diện ngay, không tải lại trang, đổi mặt thẻ hay đặt lại tiến độ.
- Lưu bản dịch giao diện riêng trong `src/locales/vi.json` và `src/locales/en.json`. Dùng khóa theo chức năng, ví dụ `study.flip` tương ứng với **Lật thẻ** và **Flip card**. Không viết trực tiếp chuỗi hiển thị trong mã giao diện, kể cả hướng dẫn, thông báo lỗi, hộp xác nhận, trạng thái trống và nhãn cho trình đọc màn hình.
- Dịch trọn câu, truyền giá trị động qua biến thay vì ghép chuỗi. Ví dụ, `study.progress` có hai mẫu: `Thẻ {{current}}/{{total}}` và `Card {{current}} of {{total}}`. Với số lượng, dùng quy tắc số nhiều của từng ngôn ngữ, chẳng hạn **1 card** và **2 cards**.
- Quản lý danh sách ngôn ngữ ở một nơi. Khi thiếu bản dịch, dùng tiếng Việt làm dự phòng. Trước khi bàn giao, kiểm tra cả hai ngôn ngữ có đủ khóa, biến và dạng số nhiều cần thiết để phát hiện lỗi mà cơ chế dự phòng có thể che giấu.
- Tách ngôn ngữ giao diện khỏi nội dung học. Khi chuyển sang English, nút **Lật thẻ** đổi thành **Flip card** nhưng thẻ **air conditioner → máy điều hoà** vẫn giữ nguyên. Không tự dịch nội dung do người học nhập.
- Dùng `name_vi` và `name_en` trong `data/topics.tsv` để hiển thị tên chủ đề có sẵn. Không dùng tên đã dịch làm khóa lưu tiến độ.
- **Tiếng Trung là phần mở rộng**, chưa cần dịch ở phiên bản đầu. Khi bổ sung, chọn giản thể (`zh-Hans`) hoặc phồn thể (`zh-Hant`), đăng ký ngôn ngữ và thêm bản dịch giao diện, tên chủ đề mà không sửa logic học hay đổi ID thẻ. Nếu cần nghĩa tiếng Trung trên thẻ, bổ sung dữ liệu nghĩa riêng.

## Luồng học đề xuất

1. Chọn một bộ thẻ theo chủ đề, chẳng hạn **Thiết bị gia dụng**, hoặc tự tạo bộ mới.
2. Xem từ hoặc cụm từ tiếng Anh ở mặt trước. Có thể chọn **Gợi ý bằng ảnh** mà chưa hiện nghĩa tiếng Việt.
3. Chọn **Lật thẻ** để xem ảnh, nghĩa tiếng Việt và câu ví dụ (nếu có). Dùng lại đúng ảnh đã xem ở bước gợi ý. Chọn **Đã nhớ** hoặc **Cần ôn** để chuyển sang thẻ tiếp theo.
4. Cuối lượt, xem số thẻ ở từng nhóm. Cho phép **Ôn các từ chưa nhớ** hoặc **Học lại cả bộ**. Nếu không còn từ cần ôn, ẩn nút ôn lại nhóm này.

Ví dụ cách chọn ảnh cho hai thẻ dễ nhầm trong bộ **Nơi chốn và Các tòa nhà**:

| Mặt trước | Ảnh cần chọn | Nghĩa ở mặt sau |
| --- | --- | --- |
| bus stop | Một biển dừng xe buýt và ghế chờ bên đường | trạm dừng xe buýt |
| bus station | Toàn cảnh bến có nhiều xe buýt đỗ ở các làn khác nhau | bến xe buýt |

## Phạm vi phiên bản đầu đề xuất

- Dùng các bộ thẻ trong `data/topics.tsv` để người dùng học ngay mà không cần đăng ký. Đọc danh sách chủ đề từ file, không cố định số bộ hoặc số thẻ trong mã.
- Cho phép tạo, đổi tên và xóa bộ thẻ; thêm, sửa và xóa từng thẻ. Xác nhận trước khi xóa và nêu rõ số thẻ bị ảnh hưởng khi xóa cả bộ. Nếu bộ thẻ trống, hiện nút **Thêm thẻ đầu tiên**.
- Khi tạo hoặc sửa thẻ, cho phép chọn ảnh có sẵn hoặc thêm ảnh từ thiết bị. Với ảnh mới, thu nhỏ và nén ngay trên thiết bị, cho xem trước và chỉ lưu bản đã nén. Không xóa ảnh đang được thẻ khác sử dụng.
- Mỗi thẻ cần có từ tiếng Anh, nghĩa tiếng Việt và ảnh minh họa. Câu ví dụ và bản dịch là tùy chọn. Không chấp nhận nội dung bắt buộc chỉ gồm khoảng trắng.
- Lưu bộ thẻ và kết quả đánh giá gần nhất của từng thẻ. Thẻ mới có trạng thái **Chưa học**. Khi ôn lại, kết quả mới thay thế kết quả cũ, không tính trùng.
- Chưa triển khai tài khoản, đồng bộ nhiều thiết bị, lịch ôn tự động. **Phát âm từ vựng (audio mẫu) đã được duyệt** — xem mục “Phát âm từ vựng (audio mẫu)” ở trên. Chỉ bổ sung phần còn lại khi người dùng yêu cầu.

## Hướng dẫn triển khai sau khi được duyệt

- Trao đổi với người dùng bằng tiếng Việt. Kiểm tra cấu trúc dự án trước khi chọn công nghệ và ưu tiên quy ước có sẵn.
- Nếu chưa có mã ứng dụng, có thể dùng HTML, CSS và JavaScript thuần, không cần máy chủ xử lý dữ liệu.
- Với bản dùng cá nhân, đề xuất dùng `localStorage` cho tùy chọn nhỏ như ngôn ngữ và `IndexedDB` cho bộ thẻ cá nhân, tiến độ và ảnh người học thêm. Lưu mỗi ảnh cá nhân dưới dạng `Blob` đã nén, bỏ dữ liệu vị trí GPS và chỉ tham chiếu bằng ID từ thẻ. Không sao chép ảnh có sẵn của website vào `IndexedDB`. Nêu rõ dữ liệu cá nhân chỉ nằm trong trình duyệt hiện tại và có thể mất khi người dùng xóa dữ liệu trang web.
- Dùng mã định danh ổn định cho mỗi bộ và thẻ. Không dùng vị trí trong danh sách làm khóa lưu tiến độ. Không ghi đè dữ liệu người dùng bằng bộ có sẵn khi tải lại trang.
- Nếu không lưu được, cảnh báo người học thay vì thông báo đã lưu thành công. Hiển thị nội dung thẻ dưới dạng văn bản, không diễn giải thành HTML.

## Kiểm tra trước khi bàn giao

- [ ] Thử nén 10 ảnh đại diện cho cả ba chủ đề, gồm cả ảnh nhiều chi tiết. Xem trên điện thoại và đo dung lượng trước khi xử lý cả bộ. Nếu 155 thẻ dùng 155 ảnh riêng, ở mức trung bình 20–40 kB/ảnh, tổng dung lượng ảnh dự kiến là 3,1–6,2 MB. Báo cáo riêng số ảnh thực tế và tổng dung lượng đo được.
- [ ] Kiểm tra từng thẻ có ảnh đúng nghĩa, đủ thông tin nguồn và mô tả. Mở trang chủ không tải cả kho ảnh. Xem gợi ý rồi lật thẻ không tải lại cùng ảnh khi bộ nhớ đệm còn hiệu lực. Thử trường hợp ảnh không tải được và xác nhận vẫn học tiếp được.

- [ ] Trên Safari iOS và Chrome Android, hoàn thành một lượt học bằng thao tác chạm. Kiểm tra cả hai ngôn ngữ, màn hình dọc và ngang, kể cả màn hình hẹp 320 CSS px. Không cắt chữ hoặc cuộn ngang.
- [ ] Mở bàn phím ảo khi thêm thẻ: nhìn thấy ô đang nhập và có thể tới nút lưu. Trên máy tính, hoàn thành một lượt học chỉ bằng bàn phím.
- [ ] Đổi Việt → Anh → Việt khi đang xem mặt sau thẻ thứ 3: giữ nguyên thẻ, mặt thẻ và kết quả đã ghi. Tải lại trang vẫn giữ ngôn ngữ đã chọn.
- [ ] Kiểm tra tên chủ đề, trạng thái trống, lỗi nhập liệu và hộp xác nhận ở cả hai ngôn ngữ. Không để sót nhãn chưa dịch hoặc mã nội bộ.
- [ ] Tạo bộ có 3 thẻ, đánh dấu 2 thẻ **Đã nhớ** và 1 thẻ **Cần ôn**. Lượt ôn tiếp theo chỉ hiện đúng 1 thẻ đó.
- [ ] Đánh dấu thẻ cuối là **Đã nhớ**. Kết quả của bộ là 3/3 thẻ đã nhớ, không còn thẻ cần ôn.
- [ ] Tải lại trang trong cùng trình duyệt: thẻ đã tạo và kết quả vẫn còn, các bộ có sẵn không bị nhân đôi.
- [ ] Hủy thao tác xóa không làm mất dữ liệu. Xóa thẻ cuối cùng đưa bộ về trạng thái trống.
- [ ] Khi báo cáo, nêu cách chạy, thiết bị và trình duyệt đã kiểm tra, phân biệt kiểm tra trên máy thật với mô phỏng và ghi rõ những mục chưa kiểm tra được.
- [ ] Kiểm tra nút nghe phát âm trên cả hai chế độ Nhập và Nói: bấm là phát âm, không lật thẻ, không đổi kết quả; vùng chạm ≥ 44 px; đổi ngôn ngữ không phát lại; trường hợp thiếu file audio và trình duyệt chặn phát đều vẫn cho học tiếp; đo dung lượng audio thực tế và báo số file, tổng kích thước.
