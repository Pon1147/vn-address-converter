# Chuyển đổi địa chỉ sau sáp nhập 2025 · Vietnam Address Converter

Đổi địa chỉ cũ (63 tỉnh, có quận/huyện) sang địa chỉ mới sau sáp nhập năm 2025 (34 tỉnh, chỉ còn 2 cấp: phường/xã và tỉnh/thành).

Dán danh sách địa chỉ cũ, nhận lại phường/xã mới, tỉnh/thành mới, mã đơn vị hành chính và dòng địa chỉ mới để dùng ngay. Tải kết quả về Excel, CSV hoặc JSON.

*English version below.*

## Ví dụ

| Địa chỉ cũ | Địa chỉ mới |
| --- | --- |
| Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội | Số 1 Đại Cồ Việt, Phường Bạch Mai, Thành phố Hà Nội |
| 123 Nguyễn Văn Linh, Phường Tân Phong, Quận 7, TP.HCM | 123 Nguyễn Văn Linh, Phường Tân Hưng, Thành phố Hồ Chí Minh |
| p.14, q.gò vấp, tp hcm | Phường An Hội Tây, Thành phố Hồ Chí Minh |
| Huyện Côn Đảo, Bà Rịa - Vũng Tàu | Đặc khu Côn Đảo, Thành phố Hồ Chí Minh |

## Dùng cho ai

- Shop online, sàn TMĐT cần cập nhật địa chỉ giao hàng của khách cũ.
- Đơn vị vận chuyển, kho hàng cần chuẩn hóa địa chỉ trước khi tạo vận đơn.
- Doanh nghiệp cần cập nhật địa chỉ trong hồ sơ khách hàng, hợp đồng, CRM.

## Tính năng

- Hiểu địa chỉ **không dấu** và **viết tắt**: `p.`, `q.`, `tp`, `hcm`, `hn`.
- **Giữ nguyên số nhà, tên đường**.
- **Đánh dấu phường/xã bị chia**: khi một phường/xã cũ được chia cho nhiều phường/xã mới, kết quả có `ambiguous: true`, chọn phường/xã mặc định và liệt kê mọi lựa chọn để bạn kiểm lại.
- **Chạy offline**: không gọi dịch vụ bản đồ, không cào web, không cần API key.

## Đầu vào

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `addresses` | danh sách chuỗi | Mỗi dòng một địa chỉ cũ: (số nhà, đường), phường/xã, quận/huyện, tỉnh/thành. |
| `maxAddresses` | số (không bắt buộc) | Chỉ xử lý tối đa từng này địa chỉ. |

## Đầu ra (mỗi địa chỉ một dòng)

| Trường | Ví dụ |
| --- | --- |
| `status` | `converted` (đổi đủ), `province_only` (chỉ đổi được tỉnh), `not_found` (không nhận ra) |
| `ambiguous` | `true` nếu phường/xã cũ bị chia |
| `newAddress` | `45 Trần Phú, Xã Trường Thành, Thành phố Cần Thơ` |
| `newWard`, `newWardCode` | `Xã Trường Thành`, `31288` |
| `newProvince`, `newProvinceCode` | `Thành phố Cần Thơ`, `92` |
| `oldAddress`, `oldWard`, `oldDistrict`, `oldProvince` | Địa chỉ cũ sau khi đọc |
| `newWardCandidates` | `Xã Tân Thạnh \| Xã Trường Thành` (chỉ khi bị chia) |
| `street`, `latitude`, `longitude` | Số nhà/đường và tọa độ gần đúng của phường/xã |

## Giá

Tính phí theo sự kiện: chỉ địa chỉ đổi được đủ phường/xã (`status = converted`) mới tính một lần. Địa chỉ `province_only` (thiếu phường/xã, hoặc đã ở dạng mới) và `not_found` đều miễn phí.

## Độ chính xác và giới hạn

- Test quét toàn bộ 10.040 phường/xã/đặc khu cũ (mỗi đơn vị 4 dạng viết) và đối chiếu với bộ dữ liệu gốc: 0 chuyển sai, 0 rơi mất.
- Địa chỉ **không dấu** có thể trùng tên giữa hai phường/xã cùng huyện (ví dụ Nga Thanh / Nga Thành, 44 đơn vị). Khi đó kết quả có thể là phường/xã cùng tên hoặc chỉ ra tỉnh (`province_only`).
- Phường/xã bị chia được chọn theo phường/xã mặc định của bộ dữ liệu, không dựa vào vị trí con đường. Hãy kiểm các dòng có `ambiguous: true`.
- Chỉ nhận địa chỉ **dạng cũ**. Địa chỉ đã ở dạng mới chỉ nhận ra tỉnh (`province_only`), không đổi phường/xã và không tính phí.

---

## English

Convert old Vietnamese addresses (63 provinces, with districts) to the new format after the **2025 administrative reform** (34 provinces, two levels: ward and province). Paste a list of old addresses and get back the new ward, new province, official codes and a ready-to-use new address line.

- Works without accents and with abbreviations (`p.14, q.gò vấp, tp hcm`).
- Keeps the street part.
- Flags split wards (`ambiguous: true`) and lists every candidate new ward.
- Runs offline: no geocoding, no scraping, no API keys.
- Pay per event: one charge per fully converted address (`status = converted`). `province_only` (ward missing, or already in the new format) and `not_found` are free.

Input and output fields are listed in the tables above (`addresses`, `maxAddresses`; `status`, `newAddress`, `newWard`, `newProvince`, codes, `ambiguous`, `newWardCandidates`).

## Nguồn dữ liệu · Credits

Dữ liệu đơn vị hành chính và logic đọc địa chỉ được chuyển sang TypeScript từ [vietnamadminunits](https://github.com/tranngocminhhieu/vietnamadminunits) của Trần Ngọc Minh Hiếu (giấy phép MIT). Dữ liệu gốc lấy từ danhmuchanhchinh.gso.gov.vn và sapnhap.bando.com.vn. Xem `data/LICENSE-vietnamadminunits`.

## Phát triển · Development

```bash
npm install
npm test                    # kiểm tra chuyển đổi + độ phủ trên dữ liệu mẫu
npm run build
npx apify-cli login
npx apify-cli push          # đăng lên tài khoản Apify
```

Kế hoạch ra mắt và các bước tiếp theo: xem [PLAN.md](PLAN.md).
