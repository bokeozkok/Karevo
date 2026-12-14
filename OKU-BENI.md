# Karevo · Bağımsız geliştirme paketi

Bu paket 26 Kasım 2026 tarihli web sürümü 16'nın düzenlenebilir kaynak dosyalarını içerir. Canlı sitedeki HTML, CSS, JavaScript, simgeler ve kütüphaneler aynen korunmuştur. Bir ChatGPT Business hesabı, API anahtarı, veritabanı, derleme, paket kurulumu veya harici CDN gerekmez.

## Windows'ta çevrimdışı yerel deneme

1. ZIP'i bir klasöre tamamen çıkar. ZIP dosyasının içinden açma.
2. Dosya Gezgini'nde `Karevo` klasörüne gir. Adres çubuğuna `powershell` yazıp Enter'a bas.
3. Python yüklüyse `py -m http.server 8765 --bind 127.0.0.1 --directory dist` komutunu çalıştır. Node.js yüklüyse alternatif komut `node karevo-yerel.cjs`.
4. Tarayıcıdan **http://127.0.0.1:8765/** adresini aç. Kamera sorarsa izin ver. Durdurmak için PowerShell'de Ctrl+C.
5. Sunucu kurmadan hızlı kontrol için `dist/index.html` çift tıklanabilir: kamera, animasyon ve çevrimdışı kurulum gibi tarayıcı özelliklerini bu yöntemle test etme.

## Düzenlemeye nereden başlanır?

- `dist/index.html`: arayüz iskeleti. `dist/style.css`: görünüm.
- `dist/app.js`: tarama, kamera, kod üretme ve arayüz akışları. `dist/i18n.js`: Türkçe/İngilizce.
- `dist/manifest.webmanifest`: telefona eklenen uygulamanın adı ve simgeleri.
- `dist/sw.js`: çevrimdışı önbellek. Sürüm çıkarırken önbellek adını değiştir; değiştirdiğin CSS/JS dosyasının sürüm ekini HTML ve service worker listesinde eşitle.
- `dist/vendor/`: paketle birlikte gelen kütüphaneler ve lisansları. Kameradan alınan görüntüler uygulama tarafından sunucuya gönderilmez.
- `tests/`: paketle gelen otomatik kontroller. Node.js yüklüyse `node --test` komutunu bu klasörden çalıştır.

Yayına alma ve telefonda kontrol için `YAYINA-ALMA.md` dosyasına bak.
