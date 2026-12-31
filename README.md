# Atelier for YouTube

Tiện ích Chrome (Manifest V3) chặn quảng cáo, tuỳ chỉnh trình phát và tuỳ biến giao diện YouTube (theme, ảnh nền, kéo thả bố cục). JavaScript thuần, không cần build, không có thư viện ngoài.

## Cài để dùng thử

1. Mở `chrome://extensions`, bật **Developer mode**.
2. Chọn **Load unpacked** rồi chọn thư mục này.
3. Tải lại các tab YouTube đang mở.

## Phím tắt

| Phím | Việc |
| --- | --- |
| Alt+P | Mở bảng nhanh |
| Alt+M | Chế độ nghe |
| Alt+W | Phủ kín cửa sổ |
| Alt+E | Bật/tắt chế độ sắp xếp trên bất kỳ trang YouTube nào |
| Alt+B | Làm mờ bản dịch |
| Alt+J / K / L | Câu trước, nghe lại, câu sau |

## Tuỳ biến YouTube

Nằm ở mục **Tuỳ biến** trong popup, bảng nhanh và trang cài đặt.

- **Theme phủ lên YouTube** (`src/content/look.js`): dùng chung 6 theme của tiện ích và một theme tự chọn (màu nền, màu nhấn). YouTube đặt màu bằng các biến CSS có tên bị xáo trộn và đổi theo từng bản phát hành, nên không ghi đè theo tên được. `look.js` đọc mọi biến màu trong stylesheet của trang rồi đổi theo giá trị: xám về dải màu của theme, xanh của YouTube về màu nhấn, các màu khác giữ nguyên. Kết quả lưu ở `localStorage` để lần tải sau không bị nháy màu gốc.
- **Khung bọc từng mảng**: thanh trên cùng, cột trái, khối tiêu đề và mô tả, bình luận, danh sách đề xuất, danh sách phát, chat. CSS ở cuối `src/content/content.css`.
- **Ảnh nền**: ảnh của theme hoặc ảnh người dùng tải lên. Ảnh được thu về tối đa 1920×1200 và lưu trong `chrome.storage.local`, không gửi đi đâu.
- **Số video mỗi hàng** ở trang chủ.
- **Theme theo mùa và ngày lễ Việt Nam**: Xuân, Hạ, Thu, Đông và Tết, Trung Thu, Quốc khánh, Giáng sinh (khai báo trong `RN.THEMES` ở `src/shared/settings.js`, nhóm `season` và `day`).
  - Mỗi theme có bảng màu, tranh nền `src/ui/themes/<id>.jpg` và hoạ tiết `src/ui/themes/deco/<id>.svg`. Khi bật "Bọc từng mảng", hoạ tiết là một lớp nền ở góc trên phải của khung thông tin video, bình luận, video đề xuất (nằm sau nội dung, không che chữ) và ở cuối cột trái.
  - Tranh là hình vẽ vector do `tools/theme-art/gen.mjs` sinh ra (cần Node và `puppeteer`; chạy `node gen.mjs <thư mục ra>` rồi chép `*.jpg` và `deco/*.svg` vào `src/ui/themes/`). Thư mục `tools/` không nằm trong gói phát hành. Muốn thay bằng tranh khác chỉ cần chép đè file cùng tên, cỡ 556×462.
  - **Tự đổi theo mùa và ngày lễ Việt Nam** (`themeAuto`, công tắc ở đầu bảng chọn theme, hàm `RN.themeOfDay`): Tết từ 23 tháng Chạp đến mùng 10 tháng Giêng, Quốc khánh 28/8–3/9, Trung Thu mùng 8–16 tháng Tám âm lịch, Giáng sinh 15–25/12; còn lại theo mùa kiểu miền Bắc (Xuân tháng 2–4, Hạ 5–7, Thu 8–10, Đông 11–1). Ngày tính theo giờ Việt Nam. Âm lịch lấy từ lịch của trình duyệt nên có thể lệch một ngày quanh lúc giao tháng. Chọn tay một theme sẽ tắt chế độ này.
- **Hiệu ứng động của theme** (`src/content/fx.js`, cài đặt `ytFx` và `ytFxAmount`): mỗi theme có một hiệu ứng riêng, khai báo ở trường `fx` trong `RN.THEMES` (loại rồi đến các màu).
  - Tết, Quốc khánh: pháo hoa. Xuân, Sakura, Noir: cánh hoa rơi giữa các đốm sáng. Thu: lá vàng rơi. Đông: mưa phùn. Giáng sinh: tuyết. Trung Thu: đèn trời bay lên. Hạ, Aurora, Tự chọn: đom đóm. Ocean: bong bóng. Dune: bụi cát bay, có hạt bắt nắng. Luna: sao lấp lánh, sao lớn có bốn cánh, và sao băng.
  - Pháo hoa có bốn kiểu nổ (quả cầu đầy, vòng tròn có lõi, liễu rủ vàng, kim tuyến lấp lánh), nhiều màu theo theme, mỗi tia để lại vệt sáng (khung hình cũ được làm mờ dần chứ không xoá), có chớp lúc nổ. Thỉnh thoảng bắn một loạt 4–6 quả liên tiếp.
  - Quầng sáng (đom đóm, đèn trời, tuyết lớn, sao) được vẽ sẵn một lần cho mỗi màu rồi dán lại, nên rẻ.
  - Vẽ trên một `<canvas>` phủ cả trang lẫn thanh trên cùng của YouTube (lớp 2024: trên thanh trên cùng 2020, dưới menu bên 2028/2030, trình phát thu nhỏ 2030 và các menu bật lên 2202), không nhận chuột. Không bao giờ vẽ đè lên video (trình phát, trình phát thu nhỏ, bản xem trước ở trang chủ) và danh sách gợi ý của ô tìm kiếm; pháo hoa tự chọn chỗ nổ ngoài vùng video.
  - Tự dừng khi toàn màn hình, khi video phủ kín cửa sổ, khi tab ẩn, và khi hệ điều hành bật "giảm chuyển động". Chạy khoảng 30 khung hình/giây.
  - **Âm thanh của hiệu ứng** (`src/content/fx-sound.js`; `ytFxSound`, mặc định bật; `ytFxVolume`, mặc định 40%). Theme nào cũng có âm thanh riêng, khai báo ở trường `sound` trong `RN.THEMES`:
    - Tết, Quốc khánh: tiếng pháo hoa thật, 9 tiếng nổ khác nhau chọn ngẫu nhiên (thêm lách tách với quả kim tuyến, tiếng phóng nhỏ, thỉnh thoảng tiếng rít), đặt trái phải theo vị trí quả pháo, bắt đầu trong vòng khoảng 30 ms so với hình.
    - Các theme còn lại phát đúng âm thanh của cảnh trong ảnh nền, gồm một lớp nền lặp và những tiếng thỉnh thoảng vang lên (khai báo ở `SCENES` và `PASSING`):
      - Xuân: chim hót. Hạ: ve sầu, có ếch kêu dưới đầm sen. Thu: gió và lá khô. Đông: mưa phùn.
      - Trung Thu: đêm có dế, trống lân vọng từ xa (tiếng trống thật, đánh theo nhịp chép từ một buổi múa lân thật, có chũm chọe giữ nhịp).
      - Giáng sinh: tuyết rơi, chuông nhà thờ đổ từ xa, thỉnh thoảng một cỗ xe chuông đi ngang từ bên này sang bên kia.
      - Noir: sóng hồ vỗ bờ trong đêm. Sakura: chuông gió. Ocean: dưới nước, thỉnh thoảng một câu hát của cá voi lưng gù. Dune: gió sa mạc. Aurora: gió lạnh vùng cực. Tự chọn: đêm yên có dế.
      - Luna: cảnh ngoài không gian nên không có bản thu; dùng những nốt ngân dài tổng hợp và tiếng sao băng.
    - **Bản thu âm thật** nằm ở `src/content/sounds/*.ogg` (36 tệp Opus, khoảng 4,4 MB), khai báo trong `FILES`. Tất cả là CC0 hoặc thuộc phạm vi công cộng (Freesound, Wikimedia Commons), dùng được trong sản phẩm bán và không buộc ghi công; nguồn và giấy phép từng tệp ghi ở `src/content/sounds/CREDITS.md`.
    - Âm nền lặp liền mạch: mỗi vòng mới vào dần dưới phần cuối của vòng trước, nên không nghe thấy mối nối.
    - Thiếu tệp nào thì cảnh đó tự được tổng hợp bằng Web Audio (nhiễu hai kênh, tiếng vang không gian, biến thiên ngẫu nhiên) thay cho bản thu; lớp nền đang phát mà phát hiện thiếu tệp thì được khởi động lại ở dạng tổng hợp.
    - Làm lại các tệp: `node tools/sounds/make.mjs <thư mục chứa bản gốc>` (cần ffmpeg), cắt đoạn theo `tools/sounds/sources.json`, cân cùng một mức to rồi nén Opus. Bản gốc không nằm trong kho mã.
    - Đầu ra (`RN.fxSound.output`) đi qua bộ nén và một tầng chặn đỉnh, nên không vỡ tiếng dù nhiều quả pháo nổ cùng lúc ở âm lượng tối đa.
    - Chrome chỉ cho trang phát tiếng sau khi người dùng đã bấm hoặc gõ vào trang, nên âm thanh bắt đầu ngay sau đó.
    - **Nút bật tắt nhanh trên thanh trên cùng** (`.rn-top-sound`, tạo trong `fx.js`): nằm bên trái các nút của YouTube, bấm để đổi `ytFxSound`, luôn khớp với công tắc trong phần cài đặt. Chỉ hiện khi theme và hiệu ứng động đang bật; YouTube dựng lại thanh thì nút được gắn lại. Rê chuột vào nút thì một thanh chỉnh âm lượng (`ytFxVolume`, 10–100%) hiện ra bên dưới; kéo thanh, lăn con lăn chuột trên nút, hoặc Tab rồi dùng phím mũi tên đều được. Chỉnh âm lượng lúc đang tắt tiếng thì tiếng tự bật lại. Hiệu ứng không vẽ đè lên thanh này.
    - **Video phát thì hiệu ứng im**: khi có video đang phát (kể cả video đã tắt tiếng), âm thanh hiệu ứng nhỏ dần rồi dừng; video dừng thì âm thanh vào lại êm trong chưa đầy một giây. Hình hiệu ứng vẫn chạy. Đoạn xem trước không tiếng khi rê chuột lên ảnh thu nhỏ không tính là video đang phát.
    - Âm thanh đi theo hình: tạm dừng khi toàn màn hình, khi video phủ kín cửa sổ và khi tab không được xem. Tắt âm thanh hay tắt hiệu ứng thì bộ phát âm được đóng hẳn.
- **Bố cục gợi ý** (danh sách `RN.PRESETS` trong `src/shared/settings.js`): chọn bằng thẻ có hình minh hoạ ở mục Tuỳ biến, hoặc bằng hàng nút trong thanh sửa bố cục.
  - Rạp chiếu: video rộng hết trang, mọi thứ nằm bên dưới.
  - Tập trung: video rộng, ẩn bình luận và video đề xuất; trang chủ ẩn thanh chủ đề và kệ Shorts.
  - Bình luận bên cạnh: bình luận sang cột bên, video đề xuất xuống dưới.
  - Cột bên trái: đảo cột phụ sang trái.
  - Tối giản: ẩn cột trái, thanh chủ đề, kệ Shorts ở mọi trang.
  - Gốc YouTube: bỏ mọi thay đổi. Của tôi: bố cục người dùng tự kéo thả; nó được cất vào `layoutMine` khi chuyển sang một gợi ý (hoặc bấm "Về bố cục gốc") để chọn lại được.

  Gợi ý chỉ dùng xếp cột, ẩn và đảo bên, không đặt theo pixel, nên hợp mọi cỡ cửa sổ. Thêm một gợi ý là thêm một dòng vào `RN.PRESETS` (viết đúng dạng trình sửa lưu) và hai nhãn `preset_<id>`, `presetHint_<id>` trong `i18n.js`; hình minh hoạ được vẽ từ chính dữ liệu đó.
- **Sắp xếp mọi thành phần** (`src/content/arrange.js`, Alt+E, dùng được ở mọi trang: trang chủ, tìm kiếm, kênh, danh sách phát, Shorts, trang xem). Khi bật, mỗi thành phần có viền và một thanh nhỏ:
  - Kéo để đặt ở bất kỳ đâu (lưu thành độ lệch `translate`).
  - `−` / `+` để thu nhỏ, phóng to (`zoom`; trình phát và cột bên đổi theo chiều rộng, lưới video co theo cột).
  - Ẩn, đặt lại, chọn phần bao ngoài. Phần đang ẩn hiện ở thanh dưới để bật lại.
  - Hai nút lớp (kèm số lớp hiện tại) để đưa thành phần lên trên hoặc xuống dưới các phần khác: lớp 0 là thứ tự gốc của YouTube, lớp 1–9 nằm trên cả thanh trên cùng, số lớn hơn nằm trên số nhỏ hơn (`z-index` 3001–3009; thành phần chưa có `position` được thêm `position: relative`).
  - Các khối lớn ở trang xem (tiêu đề và mô tả, bình luận, chat, danh sách phát, video đề xuất) khi kéo sẽ xếp vào cột dưới video hoặc cột bên để trang tự dàn lại; giữ Alt để đặt tự do. Việc xếp cột chỉ áp dụng khi cửa sổ rộng từ 1100px.
  - Bàn phím: mũi tên di chuyển, `+` `−` đổi cỡ, `]` `[` lên/xuống một lớp, `0` đặt lại, Delete ẩn, Esc thoát.
  - Thành phần vừa bấm hoặc kéo vẫn được chọn khi con trỏ còn trên nó hay trên thanh của nó, kể cả khi bị phần khác che. Nhờ vậy vẫn nâng lớp được cho một phần đang nằm dưới phần khác.
  - Giới hạn của lớp: các phần nằm trong thanh trên cùng (logo, ô tìm kiếm, nút bên phải) và trong đầu trang kênh chỉ xếp lớp với nhau, vì YouTube gom chúng vào một khối xếp chồng riêng. Khi bật "Làm tối trang khi đang phát", hai cột dưới và bên cũng thành khối riêng trong lúc đang tối.

  Danh sách thành phần và selector nằm trong bảng `PARTS` ở đầu `arrange.js`. Thêm một thành phần là thêm một dòng ở đó và một nhãn `part_<id>` trong `i18n.js`.

Các phần này dựa vào cấu trúc trang của YouTube. Khi YouTube đổi giao diện, chỗ cần xem lại là bảng `PARTS` và `FIND` trong `arrange.js` và phần CSS theme trong `content.css`.

## Bản quyền và bán hàng

Bản miễn phí gồm mọi tính năng trừ mục **Tuỳ biến** (theme phủ lên YouTube, ảnh nền, màu tự chọn, số video mỗi hàng, sắp xếp thành phần). Mục này là bản **Pro**: dùng thử 7 ngày kể từ lúc cài, sau đó cần mã bản quyền.

Thanh toán và mã bản quyền dùng [Dodo Payments](https://dodopayments.com) (đơn vị đứng bán, nhận người bán ở Việt Nam). Tiện ích không có máy chủ riêng: nó gọi thẳng ba địa chỉ công khai của Dodo để kích hoạt, kiểm tra và gỡ mã.

**Bật bán hàng** (khi `productIds` còn rỗng thì chưa khoá gì và không hiện mục Bản quyền):

1. Tạo tài khoản Dodo Payments, tạo sản phẩm và bật *License Keys* cho sản phẩm (đặt số máy tối đa mỗi mã).
2. Mở `src/shared/shop.js`, điền `productIds` (mã sản phẩm `pdt_…`) và `checkoutUrl` (liên kết thanh toán của sản phẩm).
3. Thử ở chế độ test trước: đổi `api` thành `https://test.dodopayments.com`, dùng mã sản phẩm và liên kết của chế độ test, mua thử bằng thẻ test rồi nhập mã ở trang cài đặt, mục **Bản quyền**.
4. Trước khi phát hành, đổi `api` về `https://live.dodopayments.com` và bỏ `https://test.dodopayments.com/*` khỏi `host_permissions` trong `manifest.json`.

**Cách hoạt động**

- Nhập mã: gửi mã và nhãn thiết bị (ví dụ `Chrome, macOS`) tới Dodo. Mã của sản phẩm khác bị từ chối và chỗ vừa chiếm được trả lại.
- Lưu trên máy: mã, mã chỗ kích hoạt, mã sản phẩm, lần kiểm tra gần nhất. Không lưu tên hay email người mua.
- Mỗi ngày kiểm tra lại một lần khi mở YouTube. Không kết nối được thì vẫn giữ Pro tối đa 14 ngày.
- Hoàn tiền hoặc vô hiệu mã trên Dodo: lần kiểm tra kế tiếp sẽ khoá lại. Cài đặt đã lưu được giữ nguyên, nhập mã mới là dùng lại được.
- Sao lưu và đặt lại cài đặt không đụng tới mã bản quyền.

**Giới hạn cần biết**: việc kiểm tra chạy trong tiện ích nên người rành kỹ thuật có thể sửa mã nguồn để bỏ qua; thời gian dùng thử tính lại nếu cài lại. Muốn chặt hơn thì phải có máy chủ riêng ký xác nhận. Dữ liệu SponsorBlock (tính năng bỏ qua đoạn) có giấy phép phi thương mại, nên cân nhắc gỡ tính năng đó hoặc xin phép trước khi bán.

## Đóng gói

Chỉ nén `manifest.json`, `_locales/`, `icons/`, `rules/`, `src/`. Không đưa `_metadata/` vào (Chrome tự tạo khi tải thư mục bằng Load unpacked).

## Cấu trúc

- `src/shared/shop.js`: thông tin cửa hàng và quy tắc bản quyền (dùng thử, kiểm tra lại, thời gian cho phép ngoại tuyến).
- `src/shared/settings.js`: danh sách cài đặt. Thêm một mục ở đây là popup, bảng nhanh và trang cài đặt tự có; nhớ thêm nhãn trong `i18n.js`.
- `src/shared/i18n.js`: bảng chữ của 14 ngôn ngữ, mỗi dòng xếp theo thứ tự `RN.LOCALES`. Tên và mô tả trên store nằm ở `_locales/`.
- `src/content/`: mỗi tính năng một tệp, đăng ký vào `RN.modules` với các hàm `init`, `ready`, `change`, `leave`.
- `src/content/look.js`, `src/content/fx.js`, `src/content/fx-sound.js`, `src/content/arrange.js`: theme phủ lên YouTube, hiệu ứng động của theme, âm thanh của hiệu ứng và chế độ sắp xếp thành phần.
- `src/page/bridge.js`: chạy trong ngữ cảnh của trang để gọi API của trình phát.
- `src/page/adfilter.js`, `rules/ads.json`: chặn quảng cáo ở dữ liệu trình phát và ở tầng mạng.
- `src/content/clean.js`: xử lý quảng cáo lọt qua bộ lọc, kể cả loại máy chủ ghép vào luồng video (tắt tiếng, tua, tải lại trình phát tối đa một lần mỗi video).
- `src/background.js`: nơi duy nhất gọi dịch vụ bên ngoài.

## Dữ liệu gửi ra ngoài

Cài đặt, ảnh nền và bố cục chỉ lưu trên máy (`chrome.storage.local`). Khi đã bật bán hàng, mã bản quyền và nhãn thiết bị được gửi tới Dodo Payments lúc kích hoạt, kiểm tra lại (mỗi ngày một lần) và gỡ mã. Ba tính năng sau tắt sẵn và chỉ gọi ra ngoài khi được bật:

- Bỏ qua đoạn: gửi 4 ký tự đầu mã băm SHA-256 của ID video tới `sponsor.ajay.app`. Dữ liệu của [SponsorBlock](https://sponsor.ajay.app), giấy phép CC BY-NC-SA 4.0 (không dùng cho mục đích thương mại).
- Lời bài hát: gửi tên bài và nghệ sĩ tới [LRCLIB](https://lrclib.net) khi mở tab Lời với video âm nhạc.
- Số lượt không thích: gửi ID video tới [Return YouTube Dislike](https://returnyoutubedislike.com).

Không liên kết với YouTube hay Google.
