# Kế hoạch: Actor chuyển đổi địa chỉ sau sáp nhập

Cập nhật: 08/12/2026

## Mục tiêu

Có Actor đầu tiên trên Apify Store mang lại thu nhập thụ động, góp vào mốc $50/tháng để nuôi bot trên Railway (5$/tháng).

Kỳ vọng thực tế: Apify trả tiền một lần mỗi tháng, vào ngày 21–25 cho doanh thu tháng trước. Tiền tháng 12/2026 sớm nhất về ngày 21–25/01/2027. Actor này **không** giúp đạt mốc $5 trong 7 ngày.

## Vì sao chọn ý tưởng này

- Ngày 08/12/2026 tìm trên Apify Store chưa thấy Actor nào đổi địa chỉ 63 tỉnh sang 34 tỉnh.
- Doanh nghiệp, shop, đơn vị giao hàng đều phải cập nhật địa chỉ sau sáp nhập.
- Có dữ liệu mở hợp pháp (vietnamadminunits, MIT), không cần cào web nên không vi phạm điều khoản trang nào.

## Rủi ro đã biết

- Actor chuẩn hóa địa chỉ cho Indonesia và Trung Quốc trên Store có 0 người dùng/tháng (kiểm 07–08/12/2026). Loại công cụ này có thể ít người tìm.
- Actor cào dữ liệu Việt Nam (Chợ Tốt, batdongsan) chỉ có 2–3 người dùng/tháng. Thị trường Việt trên Apify nhỏ.
- Thư viện Python gốc là miễn phí, dân kỹ thuật có thể tự dùng. Khách của Actor là người không viết code.
- Apify giữ 20% doanh thu và trừ chi phí chạy vào phần còn lại.

## Đã xong

- [x] Port bộ đọc địa chỉ cũ/mới và bộ chuyển đổi sang TypeScript.
- [x] Đóng gói thành Actor, tính phí theo sự kiện `address-converted` (chỉ tính địa chỉ `converted`; `province_only` và `not_found` miễn phí).
- [x] Test: 4 địa chỉ đối chiếu tay, ca phường/xã bị chia, ca biên, 10.687/10.687 địa chỉ mẫu chuyển được.
- [x] README song ngữ.

## Việc tiếp theo

### Tuần này: đăng lên Store
- [ ] Chạy `npm test` trên máy, rồi `npx apify-cli push`.
- [ ] Trong Apify Console: Publication → Pay per event → tạo sự kiện `address-converted`. Giá gợi ý 2 USD / 1.000 địa chỉ, ở đáy khoảng giá 2–20 USD/1k của các Actor chuẩn hóa địa chỉ (xem COMPETITORS.md).
- [ ] Thêm 2–3 ảnh chụp kết quả và đặt danh mục (Developer tools / Business).
- [ ] Chuyển repo sang private nếu không muốn công khai code.

### Tuần sau: tìm người dùng đầu tiên
- [ ] Đăng giới thiệu ở các nhóm cho phép quảng cáo công cụ: nhóm dev Việt, nhóm chủ shop online, nhóm vận hành TMĐT. Mỗi nhóm một lần, duyệt từng bài trước khi đăng.
- [ ] Viết một bài hướng dẫn ngắn "Cập nhật địa chỉ khách hàng sau sáp nhập bằng file Excel" có link Actor.
- [ ] Hỏi 3–5 chủ shop quen xem họ đang cập nhật địa chỉ thế nào.

### Cải tiến nếu có người dùng
- [ ] Nhận file CSV/Excel trực tiếp thay vì dán từng dòng.
- [ ] Chọn phường/xã cho địa chỉ bị chia dựa vào tọa độ (cần dịch vụ bản đồ, tốn phí).
- [ ] Thêm chế độ "đọc địa chỉ mới" để chuẩn hóa địa chỉ đã ở dạng 34 tỉnh.
- [ ] Thêm 30 ca test: số nhà, viết tắt, Huế, Côn Đảo, địa chỉ đã ở dạng mới.

## Cách đo

Mỗi tuần ghi một dòng:

| Tuần | Người dùng | Lượt chạy | Địa chỉ tính phí | Doanh thu ($) | Ghi chú |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |

**Điểm dừng:** nếu sau 4 tuần kể từ khi đăng vẫn chưa có người dùng ngoài bạn, ngừng đầu tư thêm giờ vào Actor này và chuyển sang hướng khác.
