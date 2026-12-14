# Karevo'yu kendi adresinde yayınlama

**Önerim:** Varsa mevcut DNZ Works barındırmanı kullan. Yoksa Cloudflare Pages gibi HTTPS sağlayan bir statik site barındırıcısı yeterli. Önce geçici HTTPS adresinde dene. Sonra, erişimin ve yetkin varsa `karevo.dnzworks.com` alt alan adını bağla.

## Yayın adımları

1. Yalnızca `dist` klasörünün **içeriğini** web köküne koy. `index.html` ve `sw.js` aynı dizinde olmalı. Ana ZIP'i olduğu gibi yükleme: dosyalar bir üst klasörün altında kalır. Barındırıcıya yalnızca web dosyalarını yükle, testleri ve geliştirici notlarını yükleme.
2. Cloudflare Pages kullanırsan ilk deneme için Direct Upload seçilebilir: `dist` klasörünü yükle. Otomatik Git dağıtımı istiyorsan baştan Git entegrasyonunu seç; Direct Upload projesi sonradan buna yerinde çevrilemiyor.
3. Önce Pages projesinde **Custom domains** kısmına alt alan adını ekle. Ardından mevcut DNS sağlayıcında yalnızca `karevo` alt alan adının CNAME kaydını projenin `*.pages.dev` adresine yönlendir. Ana `dnzworks.com` sitesini veya nameserver kayıtlarını değiştirme. HTTPS çalışmadan linki dağıtma.
4. Yeni URL ayrı bir site adresidir. Kameraya yeniden izin verilmesi ve telefon ana ekranına yeniden kurulması gerekebilir. Eski adresteki tarama geçmişi ve ayarlar kendiliğinden taşınmaz. Yeni adresi paylaşmadan önce aşağıdaki listeyi gerçek telefonda dene.
5. Eski TinyURL'yi yeni adrese döndürebileceğini varsayma. TinyURL'nin mevcut linki düzenleme imkânı, linkin bir hesap altında olmasına ve ücretli plana bağlıdır. Misafir olarak açılmış linkin hesaba alınması için ilk tarayıcı oturumu gerekir. En sağlamı kendi adresini paylaşmak.

## Telefonda kabul testi

- HTTPS adresi açılıyor mu? Kamera izninden sonra tarama görüntüsü geliyor mu?
- Bir web QR kodu okununca doğru hedef görünüyor ve dokununca açılıyor mu? Otomatik açma yeni adreste varsayılan olarak kapalı mı?
- Galeri taraması ve fiziksel barkod çalışıyor mu? Fener ve zoom destekli cihazda görünüyor mu?
- URL veya metinden QR üretilebiliyor ve PNG/SVG kaydedilebiliyor mu?
- Ana ekrana ekledikten sonra bir kez çevrimiçi aç. Ardından uçak modunda yeniden aç ve içinde QR üretmeyi dene.
- Türkçe/İngilizce, yerel geçmiş tercihi ve çoklu tarama kontrolü çalışıyor mu?

Kaynaklar: [Cloudflare Pages yükleme](https://developers.cloudflare.com/pages/get-started/direct-upload/), [alt alan adı](https://developers.cloudflare.com/pages/configuration/custom-domains/), [TinyURL hedef değiştirme](https://tinyurl.com/blog/how-edit-destination-url-tinyurl-link/).

Bu paket hazırlandığında mevcut siteye, DNS kayıtlarına ve TinyURL'ye değişiklik yapılmadı. Yeni adres henüz yayında değildir.
