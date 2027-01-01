# Đọc hoá đơn điện tử XML (Việt Nam)

Đọc tệp XML hoá đơn điện tử theo cấu trúc Quyết định 1450/QĐ-TCT ngay trong trình duyệt và xuất bảng kê `.xlsx`. Một tệp JavaScript, không phụ thuộc thư viện ngoài, không gửi dữ liệu đi đâu.

**Dùng ngay, không cần cài:** https://home.forlife.love/cong-cu/doc-hoa-don-xml

## Dùng trong mã của bạn

```js
import { docHoaDon, bangKe, taoXlsx, TIEU_DE_BANG_KE } from './hoa-don-xml.js';

const hoaDon = docHoaDon(chuoiXml, 'hoa-don.xml');
console.log(hoaDon.ban.ten, hoaDon.so, hoaDon.tong);

const xlsx = taoXlsx([TIEU_DE_BANG_KE, ...bangKe([hoaDon])]); // Uint8Array
```

Chạy trang mẫu: `npx serve .` rồi mở `index.html`.

## Có gì

- Đọc theo tên thẻ, chấp nhận tiền tố namespace, UTF-8 và UTF-16
- Từ chối tệp có DTD hoặc ENTITY, tệp lớn quá 16 MB
- Số tiền định dạng trên chuỗi, không qua số thực
- Đánh dấu hoá đơn trùng, thay thế, điều chỉnh
- Mã số thuế giữ số 0 đầu; chữ trong hoá đơn không bao giờ thành công thức

## Không có gì

- **Không kiểm chữ ký số** và không xác nhận hoá đơn hợp lệ. Hãy tra ở hoadondientu.gdt.gov.vn
- Không đọc tờ khai thuế và hoá đơn mẫu riêng của nhà cung cấp trước 07/2022

## English

Parses Vietnamese e-invoice XML (Decision 1450/QD-TCT schema) in the browser and exports a summary spreadsheet. Zero dependencies, nothing is uploaded. It does not verify digital signatures.

---

Do [ForLife](https://home.forlife.love/office-forlife) làm, nhóm phát triển Office Forlife. Giấy phép MIT.
