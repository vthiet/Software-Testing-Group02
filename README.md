# Automation Testing Project - Group 02

## Mục lục

1. [Project Overview](#1-project-overview)
2. [Website được kiểm thử](#2-website-được-kiểm-thử)
3. [Danh sách thành viên](#3-danh-sách-thành-viên)
4. [Công nghệ và công cụ sử dụng](#4-công-nghệ-và-công-cụ-sử-dụng)
5. [Cấu trúc thư mục](#5-cấu-trúc-thư-mục)
6. [Hướng dẫn cài đặt và cấu hình](#6-hướng-dẫn-cài-đặt-và-cấu-hình)
7. [Hướng dẫn chạy Test Scripts của từng thành viên](#7-hướng-dẫn-chạy-test-scripts-của-từng-thành-viên)
8. [Hướng dẫn chạy toàn bộ Test Suite](#8-hướng-dẫn-chạy-toàn-bộ-test-suite)
9. [Hướng dẫn xem Test Reports và Screenshots](#9-hướng-dẫn-xem-test-reports-và-screenshots)
10. [Debug và xử lý lỗi thường gặp](#10-debug-và-xử-lý-lỗi-thường-gặp)
11. [Tài liệu tham khảo](#11-tài-liệu-tham-khảo)

---

## 1. Project Overview

Dự án **Automation Testing Project - Group 02** được xây dựng nhằm kiểm thử tự động các chức năng của website MahoCommerce bằng **Playwright Test**.

Các test script được viết bằng TypeScript và tổ chức theo từng thành viên để thuận tiện cho việc phát triển, bảo trì, chạy kiểm thử độc lập cũng như tích hợp thành một Test Suite chung.

Mục tiêu của dự án:

- Tự động hóa các luồng kiểm thử chức năng trên website.
- Kiểm tra kết quả thực tế so với kết quả mong đợi.
- Phát hiện và ghi nhận lỗi trong quá trình kiểm thử.
- Tổng hợp kết quả kiểm thử thông qua HTML Report, screenshots và trace.

## 2. Website được kiểm thử

| Thông tin | Chi tiết |
| --- | --- |
| Tên website | MahoCommerce |
| Địa chỉ website | https://mahocommerce.com/about/demo/ |
| Công cụ kiểm thử | Playwright Test |
| Trình duyệt được cấu hình | Chromium, Firefox và WebKit |

Các test script được tổ chức theo thành viên trong thư mục `test-scripts/`. Một số script sử dụng đường dẫn, tài khoản hoặc dữ liệu kiểm thử riêng.

## 3. Danh sách thành viên

| STT | MSSV     | Họ và tên          | Chức năng phụ trách                                                                                                                                                                                                                                                     |
|:---:|----------|--------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|  1  | 23130314 | Võ Văn Thiệt       | 1. Cấu trúc danh mục & Lựa chọn biến thể<br>2. Thanh toán một trang & Xử lý đơn hàng<br>3. Đánh giá quy tắc khuyến mãi                                                                                                                                                  |
|  2  | 23130117 | Phan Bá Huy Hoàng  | 4. Quản trị quản lý sản phẩm<br>5. Quản lý thẻ quà tặng<br>6. Quản lý khách hàng                                                                                                                                                                                        |
|  3  | 23130238 | Vũ Châu Hoài Phong | 7. Danh mục & Sản phẩm (Hệ thống Tìm kiếm & Bộ lọc nâng cao - Search & Faceted Filters)<br>8. Khách hàng & Tài khoản (Quản lý Hồ sơ cá nhân & Sổ địa chỉ - Profile & Address Book)<br>9. Giỏ hàng & Thanh toán (Quản lý Đặt hàng & Hóa đơn - Order Placement & Invoice) |
|  4  | 23130397 | Thòng Lý Tiểu Yến  | 10. Quản lý đánh giá<br>11. Đánh giá & Nhận xét sản phẩm (Product Reviews & Ratings)<br>12. Danh sách yêu thích & So sánh (Wishlist & Comparison)                                                                                                                       |
|  5  | 23130327 | Nguyễn Hoài Thương | 13. Báo cáo Thống kê Doanh thu (Sales Analytics & Reports)<br>14. Quản lý Mã giảm giá (Coupon/Discount Code System)<br>15. Quản lý Giỏ hàng (Shopping Cart Management)                                                                                                  |

## 4. Công nghệ và công cụ sử dụng

| Công nghệ / Công cụ | Mục đích sử dụng |
| --- | --- |
| TypeScript | Ngôn ngữ lập trình sử dụng để viết test script. |
| Node.js | Môi trường chạy JavaScript/TypeScript. |
| npm | Quản lý package và dependencies của dự án. |
| Playwright Test | Framework thực hiện kiểm thử tự động E2E. |
| Chromium, Firefox, WebKit | Các browser project được khai báo trong Playwright config. |
| Git / GitHub | Quản lý phiên bản và cộng tác nhóm. |
| Playwright HTML Reporter | Tạo báo cáo kết quả kiểm thử dạng HTML. |
| Playwright Trace Viewer | Xem lại các bước thực thi để hỗ trợ debug. |

### Yêu cầu hệ thống

| Công cụ | Phiên bản / yêu cầu |
| --- | --- |
| Node.js | 18 trở lên |
| npm | Đi kèm Node.js |
| Git | Đã cài đặt và có thể sử dụng từ terminal |
| Hệ điều hành | Windows / macOS / Linux |
| Website kiểm thử | Có thể truy cập được từ máy chạy test |

Kiểm tra Node.js và npm:

```bash
node -v
npm -v
```

## 5. Cấu trúc thư mục

Cấu trúc dưới đây mô tả các thành phần chính của project. 
```text
Software-Testing-Group02/
│
├── group02.txt
├── README.md
├── .gitignore
├── package.json
├── package-lock.json
├── playwright.config.ts
├── tsconfig.json
│
├── test-scripts/
│   ├── 23130117_PhanBaHuyHoang_TestScripts/
│   │   ├── customer-management.spec.ts
│   │   ├── giftcard-management.spec.ts
│   │   └── product-management.spec.ts
│   │
│   ├── 23130238_VuChauHoaiPhong_TestScripts/
│   │   ├── cart-checkout-orders.spec.ts
│   │   ├── defects.spec.ts
│   │   ├── profile-address.spec.ts
│   │   ├── search-filters.spec.ts
│   │   ├── summary-20.spec.ts
│   │   └── support.ts
│   │
│   ├── 23130314_VoVanThiet_TestScripts/
│   │   ├── src/
│   │   └── tests/
│   │
│   ├── 23130327_NguyenHoaiThuong_TestScripts/
│   └── 23130397_ThongLyTieuYen_TestScripts/
│
├── test-data/
├── reports/
├── screenshots/
├── playwright-report/    # HTML report được Playwright tạo
└── test-results/         # Kết quả và trace của Playwright
```

**Ý nghĩa các thư mục và file chính:**

- `test-scripts/`: Chứa test script theo thư mục MSSV của từng thành viên. Riêng thư mục của `23130314_VoVanThiet` có thêm `src/` chứa page objects/fixtures và `tests/` chứa test.
- `playwright.config.ts`: Đặt `testDir` là `./test-scripts`, bật ba project Chromium, Firefox và WebKit, dùng HTML reporter, và bật trace khi chạy retry đầu tiên.
- `tsconfig.json`: Khai báo alias TypeScript `@/`, `@pages/` và `@utils/` được một số script sử dụng.
- `test-data/`, `reports/`, `screenshots/`: Thư mục hỗ trợ dữ liệu và tài liệu kiểm thử của nhóm.
- `playwright-report/`: Thư mục HTML report do Playwright tạo sau khi chạy test.
- `test-results/`: Thư mục kết quả/artifact của Playwright; trace chỉ có khi test được chạy lại theo cấu hình.

## 6. Hướng dẫn cài đặt và cấu hình

### 6.1. Clone project

```bash
git clone https://github.com/vthiet/group02-mahocommerce-testing.git
cd group02-mahocommerce-testing
```
### 6.2. Cài đặt dependencies

```bash
npm install
```

### 6.3. Cài đặt trình duyệt Playwright

Cấu hình hiện tại có các project Chromium, Firefox và WebKit. Cài đặt các browser tương ứng:

```bash
npx playwright install chromium firefox webkit
```

Nếu chỉ chạy project Chromium:

```bash
npx playwright install chromium
```

Trên Linux, nếu thiếu thư viện hệ thống:

```bash
npx playwright install --with-deps
```

### 6.4. Kiểm tra cấu hình Playwright

`playwright.config.ts` hiện là cấu hình đang dùng; không cần thay bằng một cấu hình mẫu khác. Các thiết lập chính:

| Thiết lập | Giá trị hiện tại |
| --- | --- |
| `testDir` | `./test-scripts` |
| `fullyParallel` | `true` |
| `retries` | `0` khi chạy local; `2` khi biến `CI` được đặt |
| `workers` | Mặc định của Playwright khi chạy local; `1` khi `CI` được đặt |
| `reporter` | `html` |
| `use.trace` | `on-first-retry` |
| `projects` | Chromium, Firefox và WebKit |

Config không đặt `baseURL` và cũng không bật chụp screenshot/video tự động. Các test script tự xác định URL. `tsconfig.json` khai báo alias dùng bởi một số test; giữ file này khi chạy project.

## 7. Hướng dẫn chạy Test Scripts của từng thành viên

Mở terminal tại thư mục gốc của project trước khi chạy các lệnh bên dưới.

### 7.1. Chạy toàn bộ test của một thành viên

Chạy lệnh với đúng thư mục thành viên trong `test-scripts/`:

```bash
npx playwright test "test-scripts/23130117_PhanBaHuyHoang_TestScripts"
```

Các thư mục test script hiện có:

```bash
npx playwright test "test-scripts/23130117_PhanBaHuyHoang_TestScripts"
npx playwright test "test-scripts/23130238_VuChauHoaiPhong_TestScripts"
npx playwright test "test-scripts/23130314_VoVanThiet_TestScripts"
npx playwright test "test-scripts/23130327_NguyenHoaiThuong_TestScripts"
npx playwright test "test-scripts/23130397_ThongLyTieuYen_TestScripts"
```

### 7.2. Chạy một file test cụ thể

```bash
npx playwright test "test-scripts/23130117_PhanBaHuyHoang_TestScripts/giftcard-management.spec.ts"
```

### 7.3. Chạy một test case cụ thể

Sử dụng `-g` để chạy test có tên khớp với chuỗi được cung cấp:

```bash
npx playwright test -g "PROD_MGT_Create_01"
```

Tên test phải khớp với nội dung được khai báo trong `test()` của script.

### 7.4. Chạy test có giao diện trình duyệt

```bash
npx playwright test "test-scripts/23130117_PhanBaHuyHoang_TestScripts" --headed --project=chromium
```

### 7.5. Chạy test trong UI Mode

```bash
npx playwright test "test-scripts/23130117_PhanBaHuyHoang_TestScripts" --ui --project=chromium
```

UI Mode cho phép chọn test, chạy lại test và quan sát quá trình thực thi trực quan.

Trên Windows PowerShell, nếu lệnh `npx` bị chặn bởi Execution Policy, có thể gọi trực tiếp CLI:

```powershell
.\node_modules\.bin\playwright.cmd test "test-scripts/23130117_PhanBaHuyHoang_TestScripts"
```

Thay phần sau `playwright.cmd` tương tự các lệnh `npx playwright` ở trên.

## 8. Hướng dẫn chạy toàn bộ Test Suite

Để chạy toàn bộ test trong `test-scripts/` trên cả ba browser project Chromium, Firefox và WebKit:

```bash
npx playwright test
```

Một số lệnh hữu ích:

| Lệnh | Chức năng |
| --- | --- |
| `npx playwright test` | Chạy toàn bộ Test Suite trên Chromium, Firefox và WebKit. |
| `npx playwright test --project=chromium` | Chỉ chạy trên Chromium. |
| `npx playwright test --headed --project=chromium` | Chạy trên Chromium và hiển thị cửa sổ trình duyệt. |
| `npx playwright test --ui --project=chromium` | Mở UI Mode cho Chromium. |
| `npx playwright test --debug --project=chromium` | Chạy debug bằng Playwright Inspector trên Chromium. |
| `npx playwright test --workers=1` | Chạy tuần tự với một worker. |
| `npx playwright test --retries=2` | Chạy lại test thất bại tối đa 2 lần cho lần chạy này. |
| `npx playwright test --last-failed` | Chạy lại những test thất bại ở lần chạy trước. |

**Lưu ý khi chạy toàn bộ Test Suite:**

- Đảm bảo website kiểm thử có thể truy cập.
- Kiểm tra tài khoản kiểm thử còn hợp lệ nếu test cần đăng nhập.
- Một số test có thể tạo, sửa hoặc xóa dữ liệu. Việc chạy song song có thể khiến các test ảnh hưởng lẫn nhau nếu dùng chung dữ liệu.
- Nếu test không ổn định do xung đột dữ liệu, thử chạy tuần tự bằng `npx playwright test --workers=1`.
- Nếu chỉ cài một browser, nhớ chỉ định project tương ứng, ví dụ `--project=chromium`.
- Sau khi chạy, kiểm tra terminal để xem tổng số test Passed, Failed và Skipped.

## 9. Hướng dẫn xem Test Reports và Screenshots

### 9.1. Xem HTML Test Report

Sau khi chạy test, mở báo cáo HTML bằng lệnh:

```bash
npx playwright show-report
```

HTML Report cung cấp thông tin về:

- Tổng số test Passed, Failed, Flaky và Skipped.
- Kết quả của từng test case.
- Thời gian thực thi.
- Thông tin lỗi khi test thất bại.
- Các attachments được lưu cùng test result, nếu có.

Thư mục báo cáo mặc định:

```text
playwright-report/
```

### 9.2. Xem Trace

Nếu trace đã được ghi lại, mở bằng lệnh:

```bash
npx playwright show-trace path/to/trace.zip
```

Thay `path/to/trace.zip` bằng đường dẫn file trace thực tế được tạo trong `test-results/`.

Trace Viewer hỗ trợ xem lại:

- Các thao tác theo timeline.
- Screenshot tại từng bước.
- Locator và hành động tương ứng.
- Thông tin lỗi trong quá trình thực thi.
- Network và console information (nếu có trong trace).

Với cấu hình `trace: 'on-first-retry'`, trace được ghi khi test được chạy lại lần đầu sau khi thất bại. Config hiện để `retries: 0` khi chạy local, nên muốn tạo trace khi chạy thủ công có thể dùng `--retries=1`. Khi có trace, mở file `trace.zip` được tạo trong `test-results/` bằng Playwright Trace Viewer hoặc mở attachment trong HTML Report.

### 9.3. Ghi lại thao tác bằng Codegen

Có thể sử dụng Playwright Codegen để ghi lại thao tác trên website và sinh code tham khảo:

```bash
npx playwright codegen https://demo.mahocommerce.com
```

## 10. Debug và xử lý lỗi thường gặp

### 10.1. Debug một file test

```bash
npx playwright test "test-scripts/23130117_PhanBaHuyHoang_TestScripts/product-management.spec.ts" --debug --project=chromium
```

### 10.2. Một số lỗi thường gặp

| Lỗi | Nguyên nhân / Cách xử lý |
| --- | --- |
| `Executable doesn't exist ... run npx playwright install` | Chưa cài browser của Playwright. Chạy `npx playwright install`. |
| `page.goto: net::ERR_CONNECTION_REFUSED` | Website không truy cập được hoặc URL trong test script không đúng. Kiểm tra website và URL được dùng trong script. |
| `Timeout 30000ms exceeded` | Website tải chậm, locator không đúng hoặc phần tử chưa xuất hiện. Kiểm tra locator và timeout. |
| Test lúc Passed, lúc Failed | Có thể do chạy song song, dữ liệu dùng chung hoặc website phản hồi không ổn định. Thử `--workers=1`. |
| `'npx' is not recognized` (Windows) | Node.js chưa được cài hoặc chưa được thêm vào PATH. Cài Node.js và mở lại terminal. |
| PowerShell chặn `npx.ps1` | Dùng `.\node_modules\.bin\playwright.cmd` thay cho `npx playwright`. |
| Không tìm thấy test | Kiểm tra đường dẫn nằm dưới `test-scripts/`, phần mở rộng `.spec.ts` và tên thư mục. |
| `Cannot find module '@/...'`, `@pages/...` hoặc `@utils/...` | Kiểm tra dependencies đã cài và giữ `tsconfig.json` ở thư mục gốc để alias của project được khai báo. |
| Không tạo được HTML Report | Kiểm tra reporter trong `playwright.config.ts` và chạy test trước khi dùng `npx playwright show-report`. |

## 11. Tài liệu tham khảo

- [Playwright Documentation](https://playwright.dev/docs/intro)
- [Playwright Test CLI](https://playwright.dev/docs/test-cli)
- [Playwright HTML Reporter](https://playwright.dev/docs/test-reporters)
- [Playwright Trace Viewer](https://playwright.dev/docs/trace-viewer)
- [Playwright Configuration](https://playwright.dev/docs/test-configuration)
