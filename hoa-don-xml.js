const TOI_DA = 16 * 1024 * 1024;
function giaiMa(b) {
  if (b[0] === 255 && b[1] === 254) return new TextDecoder("utf-16le").decode(b);
  if (b[0] === 254 && b[1] === 255) return new TextDecoder("utf-16be").decode(b);
  return new TextDecoder("utf-8").decode(b);
}
function docHoaDon(chu, tep = "") {
  if (chu.length > TOI_DA) throw new Error("Tệp lớn quá 16 MB.");
  if (/<!(DOCTYPE|ENTITY)/i.test(chu)) throw new Error("Tệp có khai báo DTD, không mở vì lý do an toàn.");
  const doc = new DOMParser().parseFromString(chu.replace(/^\uFEFF/, "").trimStart(), "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("Tệp XML bị hỏng hoặc tải chưa đủ.");
  const tim = (n, ten) => n ? [...n.getElementsByTagNameNS("*", ten)] : [];
  const con = (n, ten) => n ? [...n.children].find((c) => c.localName === ten) : void 0;
  const chuCua = (n, ten) => (con(n, ten)?.textContent ?? "").trim();
  const khoi = tim(doc, "DLHDon");
  if (!khoi.length) throw new Error("Đây không phải hoá đơn điện tử theo mẫu hiện hành (không có phần dữ liệu hoá đơn).");
  const chinh = khoi[0];
  const hdon = chinh.parentElement;
  const ttc = con(chinh, "TTChung");
  const nd = con(chinh, "NDHDon");
  const tt = con(nd, "TToan");
  const ben = (n) => ({ ten: chuCua(n, "Ten") || chuCua(n, "HVTNMHang"), mst: chuCua(n, "MST"), diaChi: chuCua(n, "DChi") });
  const tc = (tim(ttc, "TCHDon")[0]?.textContent ?? "").trim();
  return {
    tep,
    tieuDe: chuCua(ttc, "THDon") || "Hoá đơn điện tử",
    mau: chuCua(ttc, "KHMSHDon"),
    kyHieu: chuCua(ttc, "KHHDon"),
    so: chuCua(ttc, "SHDon"),
    ngay: chuCua(ttc, "NLap"),
    tienTe: (chuCua(ttc, "DVTTe") || "VND").toUpperCase(),
    maCqt: (tim(hdon, "MCCQT")[0]?.textContent ?? "").trim(),
    loai: tc === "1" ? "thay thế" : tc === "2" ? "điều chỉnh" : "",
    coChuKy: tim(hdon, "Signature").length > 0,
    nhieuKhoi: khoi.length > 1,
    ban: ben(con(nd, "NBan")),
    mua: ben(con(nd, "NMua")),
    dong: [...con(nd, "DSHHDVu")?.children ?? []].filter((h) => h.localName === "HHDVu").map((h) => ({
      stt: chuCua(h, "STT"),
      tinhChat: chuCua(h, "TChat"),
      ten: chuCua(h, "THHDVu"),
      dvt: chuCua(h, "DVTinh"),
      sl: chuCua(h, "SLuong"),
      gia: chuCua(h, "DGia"),
      tien: chuCua(h, "ThTien"),
      thue: chuCua(h, "TSuat")
    })),
    truocThue: chuCua(tt, "TgTCThue"),
    tienThue: chuCua(tt, "TgTThue"),
    tong: chuCua(tt, "TgTTTBSo"),
    bangChu: chuCua(tt, "TgTTTBChu")
  };
}
function dinhDangSo(s) {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return s;
  const le = (m[3] ?? "").replace(/0+$/, "");
  return m[1] + m[2].replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+$)/g, ".") + (le ? "," + le : "");
}
function dinhDangNgay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}
const khoaTrung = (h) => [h.ban.mst, h.mau, h.kyHieu, h.so].join("|");
const TIEU_DE_BANG_KE = ["STT", "Ngày lập", "Ký hiệu", "Số", "MST người bán", "Người bán", "MST người mua", "Người mua", "Tiền trước thuế", "Tiền thuế", "Tổng thanh toán", "Tiền tệ", "Mã cơ quan thuế", "Ghi chú", "Tên tệp"];
function bangKe(ds) {
  const thay = /* @__PURE__ */ new Set();
  const so = (s) => /^-?\d{1,15}(\.\d+)?$/.test(s) ? Number(s) : s;
  return [...ds].sort((a, b) => a.ngay.localeCompare(b.ngay) || a.so.localeCompare(b.so, "vi", { numeric: true })).map((h, i) => {
    const k = khoaTrung(h);
    const ghi = [thay.has(k) ? "trùng" : "", h.loai, h.nhieuKhoi ? "cấu trúc tệp bất thường" : ""].filter(Boolean).join("; ");
    thay.add(k);
    return [i + 1, dinhDangNgay(h.ngay), h.mau + h.kyHieu, h.so, h.ban.mst, h.ban.ten, h.mua.mst, h.mua.ten, so(h.truocThue), so(h.tienThue), so(h.tong), h.tienTe, h.maCqt, ghi, h.tep];
  });
}
function crc32(b) {
  let c = ~0;
  for (const x of b) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 3988292384 : 0);
  }
  return ~c >>> 0;
}
function goiZip(tep) {
  const ma = new TextEncoder();
  const than = [];
  const mucLuc = [];
  let viTri = 0;
  for (const [ten, noiDung] of tep) {
    const t = ma.encode(ten), d = ma.encode(noiDung), crc = crc32(d);
    const dau = new DataView(new ArrayBuffer(30));
    dau.setUint32(0, 67324752, true);
    dau.setUint16(4, 20, true);
    dau.setUint16(6, 2048, true);
    dau.setUint16(12, 33, true);
    dau.setUint32(14, crc, true);
    dau.setUint32(18, d.length, true);
    dau.setUint32(22, d.length, true);
    dau.setUint16(26, t.length, true);
    const ml = new DataView(new ArrayBuffer(46));
    ml.setUint32(0, 33639248, true);
    ml.setUint16(4, 20, true);
    ml.setUint16(6, 20, true);
    ml.setUint16(8, 2048, true);
    ml.setUint16(14, 33, true);
    ml.setUint32(16, crc, true);
    ml.setUint32(20, d.length, true);
    ml.setUint32(24, d.length, true);
    ml.setUint16(28, t.length, true);
    ml.setUint32(42, viTri, true);
    than.push(new Uint8Array(dau.buffer), t, d);
    mucLuc.push(new Uint8Array(ml.buffer), t);
    viTri += 30 + t.length + d.length;
  }
  const dai = mucLuc.reduce((s, x) => s + x.length, 0);
  const cuoi = new DataView(new ArrayBuffer(22));
  cuoi.setUint32(0, 101010256, true);
  cuoi.setUint16(8, tep.length, true);
  cuoi.setUint16(10, tep.length, true);
  cuoi.setUint32(12, dai, true);
  cuoi.setUint32(16, viTri, true);
  const ra = new Uint8Array(viTri + dai + 22);
  let p = 0;
  for (const x of [...than, ...mucLuc, new Uint8Array(cuoi.buffer)]) {
    ra.set(x, p);
    p += x.length;
  }
  return ra;
}
function taoXlsx(hang) {
  const esc = (s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const cot = (i) => String.fromCharCode(65 + i);
  const o = (v, c, r) => typeof v === "number" ? `<c r="${cot(c)}${r}"><v>${v}</v></c>` : `<c r="${cot(c)}${r}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const goc = "http://schemas.openxmlformats.org/";
  const sheet = `${X}<worksheet xmlns="${goc}spreadsheetml/2006/main"><sheetData>${hang.map((h, i) => `<row r="${i + 1}">${h.map((v, c) => o(v, c, i + 1)).join("")}</row>`).join("")}</sheetData></worksheet>`;
  return goiZip([
    ["[Content_Types].xml", `${X}<Types xmlns="${goc}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
    ["_rels/.rels", `${X}<Relationships xmlns="${goc}package/2006/relationships"><Relationship Id="rId1" Type="${goc}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${X}<workbook xmlns="${goc}spreadsheetml/2006/main" xmlns:r="${goc}officeDocument/2006/relationships"><sheets><sheet name="Bảng kê" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${X}<Relationships xmlns="${goc}package/2006/relationships"><Relationship Id="rId1" Type="${goc}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", sheet]
  ]);
}
const HOA_DON_MAU = `<?xml version="1.0" encoding="UTF-8"?><HDon><DLHDon Id="SigningData"><TTChung><PBan>2.0.0</PBan><THDon>Hoá đơn giá trị gia tăng</THDon><KHMSHDon>1</KHMSHDon><KHHDon>C26TAA</KHHDon><SHDon>123</SHDon><NLap>2026-12-15</NLap><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><Ten>Công ty TNHH Mẫu Thử A</Ten><MST>0100000001</MST><DChi>1 Đường Mẫu, Hà Nội</DChi></NBan><NMua><Ten>Công ty CP Mẫu Thử B</Ten><MST>0100000002</MST><DChi>2 Đường Thử, TP Hồ Chí Minh</DChi></NMua><DSHHDVu><HHDVu><TChat>1</TChat><STT>1</STT><THHDVu>Hàng mẫu 1</THHDVu><DVTinh>Cái</DVTinh><SLuong>10</SLuong><DGia>150000</DGia><ThTien>1500000</ThTien><TSuat>10%</TSuat></HHDVu><HHDVu><TChat>1</TChat><STT>2</STT><THHDVu>Hàng mẫu 2</THHDVu><DVTinh>Cái</DVTinh><SLuong>2</SLuong><DGia>2500000</DGia><ThTien>5000000</ThTien><TSuat>8%</TSuat></HHDVu></DSHHDVu><TToan><TgTCThue>6500000</TgTCThue><TgTThue>550000</TgTThue><TgTTTBSo>7050000</TgTTTBSo><TgTTTBChu>Bảy triệu không trăm năm mươi nghìn đồng</TgTTTBChu></TToan></NDHDon></DLHDon></HDon>`;
export {
  HOA_DON_MAU,
  TIEU_DE_BANG_KE,
  bangKe,
  dinhDangNgay,
  dinhDangSo,
  docHoaDon,
  giaiMa,
  khoaTrung,
  taoXlsx
};
