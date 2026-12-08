# Đối thủ trên Apify Store

Số liệu lấy ngày 08/12/2026 từ API công khai của Apify Store (`https://api.apify.com/v2/store`, `https://api.apify.com/v2/acts/{user}~{name}`). "Cập nhật" là `modifiedAt` của Actor.

Không có Actor nào đổi địa chỉ Việt Nam 63 tỉnh sang 34 tỉnh. Tìm "vietnam address", "vietnamese address", "vietnam province ward" không ra Actor cùng loại. Bảng dưới là đối thủ gián tiếp: chuẩn hóa, kiểm tra hoặc geocode địa chỉ.

| # | Actor | Làm gì | Lượt chạy | Người dùng (30 ngày) | Đánh giá | Cập nhật | Giá |
|---|---|---|---|---|---|---|---|
| 1 | kaix/google-geocoding-scraper | Geocode qua Google | 658.538 | 115 (34) | 5,0 (1) | 2026-12-04 | 0,1 USD/1k + 0,00005 USD khởi động |
| 2 | ryanclinton/nominatim-geocoder | Geocode qua Nominatim | 40.866 | 83 (6) | chưa có | 2026-11-11 | 1 USD/1k |
| 3 | nlp_data_lni/fr-ign-geocodage | Geocode hàng loạt cho Pháp | 343 | 4 (0) | chưa có | 2026-11-29 | 0,3 USD/1k (bậc FREE) |
| 4 | vivid_astronaut/address-autocomplete | Gợi ý địa chỉ | 305 | 2 (0) | chưa có | 2026-01-15 | 5 USD/1k |
| 5 | parseforge/address-normalizer | Chuẩn hóa địa chỉ | 383 | 26 (1) | 5,0 (1) | 2026-10-27 | 15 USD/1k (FREE) → 7,6 USD/1k (Diamond) + 0,045 USD khởi động |
| 6 | nexgendata/denmark-address-validator | Kiểm tra, geocode địa chỉ Đan Mạch | 274 | 3 (1) | chưa có | 2026-11-05 | 20 USD/1k + 0,005 USD khởi động |
| 7 | kr-data/korea-address | Đổi địa chỉ Hàn sang tiếng Anh, kiểm tra | 53 | 2 (1) | chưa có | 2026-10-02 | 2 USD/1k địa chỉ khớp |
| 8 | nibble/address-validation-normalizer | Chuẩn hóa địa chỉ Mỹ/Canada/Anh | 126 | 4 (4) | chưa có | 2026-07-29 | 2 USD/1k |
| 9 | rl1987/postal-address-normaliser | Chuẩn hóa địa chỉ bưu chính | 116 | 1 (1) | chưa có | 2026-10-25 | Miễn phí |
| 10 | yadroo/osm-geocode | Geocode qua OpenStreetMap | 640 | 27 (10) | chưa có | 2026-10-21 | 2 USD/1k + 0,005 USD khởi động |
| 11 | topapi/google-geocoding-scraper | Geocode qua Google | 1.394 | 43 (12) | chưa có | 2026-12-05 | 0,095 USD/1k (+0,0005 USD nếu bật chi tiết doanh nghiệp) |
| 12 | bgfc97/geocoding | Geocode và reverse geocode | 202 | 25 (không lấy được) | chưa có | 2026-09-24 | 0,8 USD/1k |

## Nhận xét

- Không có đối thủ trực tiếp cho nhu cầu "63 tỉnh sang 34 tỉnh".
- Nhóm chuẩn hóa/kiểm tra địa chỉ chỉ có vài trăm lượt chạy mỗi Actor và 1–26 người dùng. Thị trường nhỏ.
- Mặt bằng giá: chuẩn hóa/kiểm tra khoảng 2–20 USD/1k, geocode khoảng 0,1–2 USD/1k.
- Nhu cầu đổi địa chỉ sau sáp nhập đã qua đỉnh (sáp nhập có hiệu lực 01/07/2025).
- Chưa có số liệu doanh thu của các Actor này.
