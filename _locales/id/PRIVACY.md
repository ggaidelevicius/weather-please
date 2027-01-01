# Kebijakan Privasi Ekstensi Browser "Weather Please"

_Terakhir diperbarui: 1 Januari 2027_

Kebijakan ini menjelaskan data yang diakses ekstensi "Weather Please", cara data
digunakan dan dilindungi, serta pilihan yang tersedia bagi Anda.

## 1. Informasi yang tidak kami kumpulkan

Ekstensi tidak mengakses atau mengumpulkan riwayat penjelajahan, isi situs yang
Anda kunjungi, kontak, file, atau pengenal iklan. Kami tidak mengoperasikan
server yang menerima atau menyimpan data Akun Google atau Google Kalender Anda.

## 2. Geolokasi dan layanan pihak ketiga

Untuk cuaca setempat, "Weather Please" menggunakan lokasi perangkat (lintang dan
bujur). Jika akses ditolak, ekstensi tidak akan berfungsi. Lokasi dikirim
langsung ke layanan pihak ketiga untuk memperoleh cuaca dan nama tempat yang
mudah dibaca; kebijakan mereka berlaku:

- [Open-Meteo](https://open-meteo.com/en/terms)
- [Nominatim/OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy)

Nominatim mengubah koordinat menjadi nama tempat (geocoding terbalik). Lokasi
hanya dikirim untuk permintaan tersebut.

## 3. Data pengguna Google dan integrasi Kalender (opsional)

Di Chrome, Anda dapat menghubungkan Akun Google yang digunakan di profil browser
saat ini untuk melihat acara mendatang di halaman tab baru. Ekstensi meminta
cakupan `openid` dan `email` untuk mengenali akun Anda serta
`calendar.events.readonly` untuk membaca acara Anda. Semua fitur cuaca dapat
digunakan tanpa menghubungkan kalender.

<a id="google-user-data-access"></a>

### 3.1 Data pengguna Google yang kami akses

Jika Anda menghubungkan akun, kami mengakses:

- pengenal tetap dan alamat email Akun Google Anda untuk mengenali dan memberi
  label pada akun di ekstensi
- token akses OAuth berumur pendek yang disediakan Chrome agar ekstensi dapat
  meminta detail akun dan acara kalender Anda langsung dari Google
- hingga 50 acara kalender utama untuk hari ini dan enam hari berikutnya: judul,
  deskripsi, waktu mulai/selesai, status sepanjang hari, lokasi, status, jenis,
  dan pengenal acara, tanggapan Anda atas undangan, serta tautan sumber Google
  Kalender.

Akses bersifat hanya-baca. Ekstensi tidak dapat membuat, mengubah, atau
menghapus acara maupun kalender.

<a id="google-user-data-use"></a>

### 3.2 Cara kami menggunakan data pengguna Google

Kami menggunakan informasi akun dan token akses hanya untuk mengenali akun dan
membaca kalender Anda. Data acara hanya digunakan untuk menampilkan, memfilter,
mengelompokkan, mengurutkan, dan menghilangkan duplikat acara mendatang serta
menyediakan tautan ke acara asli di Google Kalender.

Data Google tidak digunakan untuk iklan, pembuatan profil, keputusan kredit atau
kelayakan, maupun mengembangkan, meningkatkan, atau melatih model AI/ML umum.

<a id="google-user-data-sharing"></a>

### 3.3 Pembagian, transfer, dan pengungkapan

Data berjalan langsung antara Google dan ekstensi di browser dan tidak dikirim
ke server kami. Kami tidak menjual, menyewakan, membagikan, mentransfer, atau
mengungkapkannya kepada pihak ketiga, pengiklan, broker data, atau pengguna
lain. Kami tidak mengizinkan manusia membaca data Google Anda.

<a id="google-user-data-protection"></a>

### 3.4 Penyimpanan dan perlindungan

Chrome menangani proses login ke Google, menyimpan token akses sementara di
memori, dan memperbaruinya sesuai kebutuhan. Ekstensi tidak pernah menerima kata
sandi Google Anda atau token refresh Google. Permintaan ke Google menggunakan
HTTPS/TLS.

Ekstensi menyimpan token akses Google hanya di memori. Detail acara mendatang,
pengenal akun, alamat email, dan kategori yang Anda pilih disimpan di
penyimpanan lokal ekstensi yang dilindungi oleh profil browser dan sistem
operasi Anda. Detail acara disimpan agar tab baru dapat langsung menampilkannya
sambil memeriksa perubahan. Data pengguna Google tidak disertakan dalam
analitik, laporan diagnostik, atau log aplikasi.

<a id="google-user-data-retention"></a>

### 3.5 Retensi dan penghapusan

Setiap kali ekstensi memuat acara Anda, acara tersebut menggantikan acara yang
disimpan sebelumnya. Jika Anda memutuskan koneksi di pengaturan ekstensi,
ekstensi berhenti mengirim permintaan kalender serta menghapus acara dan
informasi akun yang disimpan. Menghapus ekstensi juga akan menghapus penyimpanan
lokalnya.

Anda juga dapat mencabut akses di
[Koneksi Akun Google](https://myaccount.google.com/connections), yang
membatalkan otorisasi. Kami tidak menyimpan salinan di server atau cadangan
server.

### 3.6 Kebijakan Data Pengguna Layanan API Google

Penggunaan dan transfer informasi dari Google API mematuhi
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
termasuk persyaratan Penggunaan Terbatas.

## 4. Data Microsoft Outlook (opsional)

Anda juga dapat menghubungkan Outlook. Autentikasi dilakukan langsung dengan
Microsoft melalui OAuth 2.0; kami tidak melihat atau menyimpan kata sandi. Akses
hanya-baca. Acara diambil langsung dari Microsoft dan disimpan di browser Anda
agar tab baru dapat langsung menampilkannya. Acara tidak dikirim ke atau
disimpan di server kami. Token juga disimpan secara lokal. Acara dan token
dihapus saat koneksi diputus. Akses juga dapat dicabut di Microsoft. Berlaku
[Pernyataan Privasi Microsoft](https://privacy.microsoft.com/privacystatement).

## 5. Penggunaan informasi lain

Lokasi hanya digunakan untuk cuaca setempat dan nama tempat. Data cuaca,
pengaturan, serta cache lokasi dapat disimpan lokal agar pemuatan cepat dan
preferensi diingat.

## 6. Pilihan Anda

Anda dapat menolak lokasi, tetapi ekstensi tidak akan berfungsi. Koneksi
kalender sepenuhnya opsional dan dapat diputus kapan saja.

## 7. Perubahan kebijakan

Kami dapat memperbarui kebijakan ini. Perubahan berlaku ketika dipublikasikan di
halaman ini.

## 8. Kontak

Hubungi [contact@weather-please.app](mailto:contact@weather-please.app).
