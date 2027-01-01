# Chính sách quyền riêng tư của tiện ích "Weather Please"

_Cập nhật lần cuối: 1 tháng 1 năm 2027_

Chính sách này giải thích dữ liệu mà tiện ích truy cập, cách sử dụng và bảo vệ
dữ liệu, cùng các lựa chọn của bạn.

## 1. Thông tin chúng tôi không thu thập

Tiện ích không truy cập hoặc thu thập lịch sử duyệt web, nội dung trang web,
danh bạ, tệp hay mã nhận dạng quảng cáo. Chúng tôi không vận hành máy chủ nhận
hoặc lưu dữ liệu Tài khoản Google hay Google Calendar của bạn.

## 2. Vị trí và dịch vụ bên thứ ba

Vĩ độ và kinh độ thiết bị được dùng để lấy thời tiết địa phương. Nếu từ chối,
tiện ích sẽ không hoạt động. Vị trí được gửi trực tiếp để lấy thời tiết và tên
địa điểm; chính sách của các dịch vụ sau được áp dụng:

- [Open-Meteo](https://open-meteo.com/en/terms)
- [Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim chuyển tọa độ thành tên địa điểm (mã hóa địa lý ngược). Vị trí chỉ
được truyền cho các yêu cầu này.

## 3. Dữ liệu người dùng Google và tích hợp Lịch (không bắt buộc)

Trong Chrome, bạn có thể kết nối Tài khoản Google của hồ sơ trình duyệt hiện tại
để xem các sự kiện sắp tới trên trang thẻ mới. Tiện ích yêu cầu các quyền
`openid` và `email` để nhận diện tài khoản của bạn và `calendar.events.readonly`
để đọc các sự kiện. Bạn có thể sử dụng mọi tính năng thời tiết mà không cần kết
nối lịch.

<a id="google-user-data-access"></a>

### 3.1 Dữ liệu Google chúng tôi truy cập

- mã định danh cố định và địa chỉ email của Tài khoản Google để nhận diện và gắn
  nhãn tài khoản trong tiện ích
- mã truy cập OAuth có thời hạn ngắn do Chrome cung cấp để tiện ích có thể yêu
  cầu thông tin tài khoản và sự kiện trên lịch trực tiếp từ Google
- tối đa 50 sự kiện trong lịch chính của hôm nay và sáu ngày tiếp theo: tiêu đề,
  mô tả, bắt đầu/kết thúc, cả ngày, địa điểm, trạng thái, loại sự kiện, phản hồi
  của bạn đối với lời mời, mã sự kiện và liên kết nguồn.

Quyền chỉ đọc; tiện ích không thể tạo, sửa hoặc xóa lịch hay sự kiện.

<a id="google-user-data-use"></a>

### 3.2 Cách sử dụng dữ liệu Google

Chúng tôi chỉ dùng thông tin tài khoản và mã truy cập để nhận diện tài khoản và
đọc lịch của bạn. Dữ liệu sự kiện chỉ được dùng để hiển thị, lọc, nhóm, sắp xếp
và loại bỏ các sự kiện sắp tới bị trùng lặp, cũng như cung cấp liên kết đến sự
kiện gốc trong Lịch Google.

Dữ liệu không dùng cho quảng cáo, lập hồ sơ, quyết định tín dụng/đủ điều kiện,
hoặc phát triển, cải thiện hay huấn luyện mô hình AI/ML đa dụng.

<a id="google-user-data-sharing"></a>

### 3.3 Chia sẻ, chuyển giao và tiết lộ

Dữ liệu đi trực tiếp giữa Google và tiện ích trong trình duyệt, không đến máy
chủ của chúng tôi. Chúng tôi không bán, cho thuê, chia sẻ, chuyển giao hoặc tiết
lộ cho bên thứ ba, nhà quảng cáo, môi giới dữ liệu hay người dùng khác, và không
cho phép con người đọc dữ liệu.

<a id="google-user-data-protection"></a>

### 3.4 Lưu trữ và bảo vệ

Chrome xử lý việc đăng nhập vào Google, lưu tạm mã truy cập trong bộ nhớ và gia
hạn mã khi cần. Tiện ích không bao giờ nhận mật khẩu Google hoặc mã làm mới của
Google. Các yêu cầu gửi đến Google sử dụng HTTPS/TLS.

Tiện ích chỉ giữ mã truy cập Google trong bộ nhớ tạm. Thông tin chi tiết về các
sự kiện sắp tới, mã định danh tài khoản, địa chỉ email và danh mục bạn chọn được
lưu trong bộ nhớ cục bộ của tiện ích, được hồ sơ trình duyệt và hệ điều hành bảo
vệ. Thông tin chi tiết về sự kiện được lưu để thẻ mới có thể hiển thị ngay trong
khi kiểm tra các thay đổi. Dữ liệu người dùng Google không xuất hiện trong dữ
liệu phân tích, báo cáo chẩn đoán hoặc nhật ký ứng dụng.

<a id="google-user-data-retention"></a>

### 3.5 Lưu giữ và xóa

Mỗi lần tiện ích tải sự kiện của bạn, các sự kiện đó sẽ thay thế những sự kiện
đã lưu trước đây. Khi bạn ngắt kết nối trong phần cài đặt của tiện ích, tiện ích
sẽ ngừng gửi yêu cầu đến lịch và xóa các sự kiện cùng thông tin tài khoản đã
lưu. Khi bạn gỡ tiện ích, bộ nhớ cục bộ của tiện ích cũng bị xóa.

Bạn cũng có thể thu hồi tại
[Kết nối Tài khoản Google](https://myaccount.google.com/connections). Chúng tôi
không giữ dữ liệu Google trên máy chủ hoặc bản sao lưu nên không có bản sao máy
chủ cần xóa.

### 3.6 Chính sách dữ liệu người dùng của dịch vụ API Google

Việc sử dụng dữ liệu API Google tuân thủ
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
bao gồm yêu cầu Sử dụng hạn chế.

## 4. Dữ liệu Microsoft Outlook (không bắt buộc)

Bạn cũng có thể kết nối Outlook. OAuth 2.0 diễn ra trực tiếp với Microsoft; mật
khẩu không được nhận hoặc lưu. Quyền truy cập chỉ đọc. Sự kiện được lấy trực
tiếp từ Microsoft và lưu trong trình duyệt của bạn để thẻ mới có thể hiển thị
ngay. Sự kiện không được truyền đến hoặc lưu trên máy chủ của chúng tôi. Mã truy
cập cũng được lưu cục bộ. Sự kiện và mã bị xóa khi ngắt kết nối. Bạn cũng có thể
thu hồi tại Microsoft. Áp dụng
[Tuyên bố quyền riêng tư Microsoft](https://privacy.microsoft.com/privacystatement).

## 5. Cách dùng thông tin khác

Vị trí chỉ dùng để lấy thời tiết và tên địa điểm. Dữ liệu thời tiết, cài đặt và
bộ nhớ đệm vị trí có thể được lưu cục bộ để tải nhanh và nhớ tùy chọn.

## 6. Lựa chọn của bạn

Bạn có thể từ chối vị trí, nhưng tiện ích sẽ không hoạt động. Kết nối lịch hoàn
toàn tùy chọn và có thể ngắt bất kỳ lúc nào.

## 7. Thay đổi

Chính sách có thể được cập nhật. Thay đổi có hiệu lực khi đăng tại đây.

## 8. Liên hệ

[contact@weather-please.app](mailto:contact@weather-please.app)
