# Quy tắc tính năng thu mic để nói (speech-to-answer)

Tách riêng từ `CLAUDE.md`. Áp dụng cho mọi thay đổi trong `src/features/study/` liên quan nhận dạng giọng nói (`speech*.ts`, `use-speech-recognition.ts`, phần mic trong `Flashcard.tsx`) và `e2e/speech-*.ts`.

## 1. Mục tiêu

Người học chọn **Nói** một lần khi vào lượt học, rồi mỗi thẻ chỉ có một cách trả lời: nhấn micrô và đọc to từ tiếng Anh. Ứng dụng chấm tự động, không lưu âm thanh.

- Không có nút đổi phương thức trên thẻ. Bộ chọn Nhập / Nói nằm ở đầu màn học; sau khi chọn, phiên học giữ nguyên phương thức đó.
- Không có nút "Kiểm tra" ở chế độ Nói: kết quả đến từ micrô.
- Tất cả chữ trên giao diện đi qua i18n (`src/locales/vi.json` + `en.json`, parity theo `translations.test.ts`).

## 2. Phạm vi kỹ thuật

| Thành phần | Tệp | Trách nhiệm |
| --- | --- | --- |
| Kiểu và hằng số Web Speech | `speech-recognition.ts` | Interface `SpeechRecognitionLike`, constructor, map mã lỗi, đọc kết quả |
| Máy trạng thái thuần | `speech-recognition.ts` (`reduceSpeechUtterance`) | Settle một lần: transcript đúng → chấm; rỗng → `no-speech`; lỗi → mã lỗi |
| Hook điều phối | `use-speech-recognition.ts` | `idle / starting / listening / preparing`, `start/stop/cancel`, cờ ưu tiên on-device |
| Chấm đáp án | `speech.ts` | `cleanSpeechTranscript`, `checkSpeechAnswer` thử mọi alternatives qua `checkAnswer` |
| Giao diện | `Flashcard.tsx`, `study.css` | Nút mic tròn, trạng thái nghe/đã nghe/lỗi, bố cục màn học |
| Test | `speech-recognition.test.ts`, `speech.test.ts`, `e2e/speech-mock.ts`, `e2e/study-speech.spec.ts` | Unit cho máy trạng thái và chấm; E2E cho luồng nói |

## 3. Quy tắc Web Speech API

- Lấy constructor qua `getSpeechRecognitionConstructor`: `window.SpeechRecognition ?? window.webkitSpeechRecognition`. Không giả định trình duyệt có API: `isSpeechRecognitionSupported` quyết định nút mic có bị vô hiệu không.
- Cấu hình cố định: `lang = 'en-US'` (`SPEECH_LANGUAGE`), `continuous = false`, `interimResults = true`, `maxAlternatives = 5` (`SPEECH_MAX_ALTERNATIVES`). Mỗi lần bấm mic là một lượt nói ngắn.
- Không lưu audio, không ghi âm, không gửi dữ liệu đi đâu ngoài dịch vụ của trình duyệt. Câu `study.speakPrompt` phải nói rõ điều này.
- Sự kiện: `onstart`, `onresult`, `onnomatch`, `onerror`, `onend`. Mọi event đều đi qua `reduceSpeechUtterance`; sau khi `isSettled` thì bỏ qua mọi event còn lại và `detachRecognition` để không rò handler.
- Mã lỗi map qua `mapSpeechError`: `aborted` → bỏ qua, `not-allowed`/`service-not-allowed` → `permission`, `no-speech` → `no-speech`, `network` → `network`, còn lại → `failed`. Lỗi `start()` ném ra dùng `mapStartError` (SecurityError → `permission`).

## 4. Nhận dạng trên thiết bị (on-device)

- Chỉ Chrome mới có: static `SpeechRecognition.available({langs, processLocally: true})` và `install(...)`. Kiểm tra bằng `canUseOnDeviceSpeech` trước khi gọi.
- `available` trả `available | downloadable | downloading | unavailable`. Chrome báo `downloadable` cho tới khi site gọi `install()`; kết quả không đảm bảo riêng tư.
- Thứ tự mặc định: **remote trước** (`processLocally` không đặt). Chỉ khi remote báo `network` thì cờ `shouldPreferOnDeviceSpeech` (module-level, sống qua remount thẻ vì `Flashcard` có `key={currentCardId}`) khiến lần bấm mic sau ưu tiên on-device.
- `install()` có thể tải rất lâu trong môi trường headless/profile tạm (>16s, >90s không resolve). **Không bao giờ chặn UI chờ install ở lần bấm đầu**: chỉ gọi `install()` trong lần bấm mic sau lỗi `network` (vẫn là user gesture), với trạng thái `preparing` và hủy được qua `stop()`/`cancel()`.
- Nếu gói đã `available` thì `beginSession(Constructor, true)` ngay với `processLocally = true`. Gọi `start()` với `processLocally = true` khi gói chưa cài sẽ lỗi `service-not-allowed` → phải qua `available`/`install` trước.
- Sau lỗi `network` remote: hiện `study.speechNetworkLocal` ("Nhấn micrô lần nữa…") thay vì `study.speechNetwork` khi `canUseOnDeviceFallback` đúng; nếu `install()` thất bại thì quay lại remote và hiện lại `study.speechNetwork`.

## 5. Chấm đáp án

- `cleanSpeechTranscript` bỏ dấu câu câu (`.,!?;:"…` và dấu câu CJK), giữ `-`/`'`, gộp khoảng trắng. `checkAnswer` đã chuẩn hóa không phân biệt hoa thường.
- `checkSpeechAnswer` thử **mọi** alternative (tối đa 5) và trả `correct` ngay khi một cái đúng; chỉ trả `incorrect` khi có ít nhất một alternative không rỗng; còn lại `empty` → UI báo `no-speech`.
- Kết quả đúng gọi `recordResult(previous, card.id, 'correct')` như nhập tay; sai chỉ hiện `study.incorrect` + "Mình nghe được: …", **không** ghi tiến độ. Kết quả đến muộn (thẻ đã lật hoặc đang lưu) bị bỏ qua.

## 6. Giao diện và tương tác

- Nút mic tròn 64px (màn thấp ≤300px còn 44px), `aria-label` đổi theo trạng thái (`study.speakStart` / `study.speakStop`), `aria-describedby` trỏ `speak-status`. Vùng chạm ≥44px mọi nơi.
- Trạng thái hiển thị một dòng: `preparing` → `speechPreparing`; `listening` → `listening`; đã nghe → `speechHeard`; lỗi → để trống và `role=alert` hiện khóa lỗi; mặc định → `speakPrompt`.
- Desktop (`pointer: fine`) focus vào nút mic khi vào thẻ Nói; mobile không focus để không bật bàn phím.
- `useLayoutEffect` cuộn đầu trang khi đổi thẻ; `watchStudyViewport` chỉ dùng cho ô nhập (chế độ Nhập), mic không cần.
- Đổi thẻ, đổi phương thức, unmount đều `cancel()` phiên nhận dạng; `resetKey` = `card.id`.

## 7. Lưu lựa chọn

- Phương thức học lưu `localStorage` khóa `fliply.studyMode` qua `study-mode.ts` (`readStudyMode`/`saveStudyMode`, mặc định `type`, giá trị lạ → `type`, storage chặn → vẫn chạy trong bộ nhớ). Bộ chọn ở màn học ghi vào đây; `Flashcard` chỉ đọc qua props, không tự lưu.
- Không lưu âm thanh, transcript hay kết quả nói vào `localStorage`/IndexedDB ngoài tiến độ thẻ như bình thường.

## 8. Kiểm thử bắt buộc

- Unit (`vitest`): máy trạng thái `reduceSpeechUtterance` (settle một lần, rỗng → `no-speech`, lỗi map đúng), `cleanSpeechTranscript`/`checkSpeechAnswer` (dấu câu, nhiều alternatives), `study-mode.ts` (đọc/ghi/lỗi storage), `speech-recognition.ts` phần on-device (`canUseOnDeviceSpeech`, `readOnDeviceSpeechAvailability`, `installOnDeviceSpeechPack`).
- E2E (`playwright` + `e2e/speech-mock.ts`): mock `SpeechRecognition` + `available`/`install`; kiểm tra luồng nói đúng/sai, giữ phương thức sau reload, fallback on-device sau `network`, trình duyệt không hỗ trợ, layout 320px/landscape. Chỉ chạy localhost (`127.0.0.1:5196`), không deploy.
- Trước khi bàn giao: `npm run lint`, `npm run typecheck`, `npm test`, và `npx playwright test e2e/study-speech.spec.ts` trên `desktop` + `phone-webkit` (+ `phone-chrome` nếu đụng mock). Báo rõ bước nào chưa chạy.
