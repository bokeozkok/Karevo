# Karevo

[English](README.md) · **Türkçe**

Karevo, kameradan veya galeriden karekod ve barkod okuyan bir web uygulamasıdır. Görüntüler cihazında işlenir. Kendi kodlarını da oluşturup PNG veya SVG olarak kaydedebilirsin.

**[Karevo’yu ZIP olarak indir](https://github.com/bokeozkok/Karevo/archive/refs/heads/main.zip)**

## Bilgisayarda çalıştırma

Yerel sunucuyu çalıştırmak için bilgisayarında Node.js kurulu olmalı. [Node.js’i indir](https://nodejs.org/en/download)

1. ZIP dosyasını çıkar. `Karevo-main` klasörünü aç ve bu klasörde Terminal veya PowerShell’i başlat.
2. Yerel sunucuyu şu komutla başlat.

   ```sh
   node karevo-yerel.cjs
   ```

3. Terminal açıkken aynı bilgisayarın tarayıcısında [Karevo’yu aç](http://127.0.0.1:8765/).
4. **Tara** sekmesinde **Kamerayı aç** düğmesine basıp kamera erişimine izin ver veya **Galeri** ile bir görsel seç.

Sunucuyu durdurmak için terminalde `Ctrl+C` tuşlarına bas.

## Desteklenen kodlar

| İşlem | Biçimler |
| --- | --- |
| Okuma | QR, Data Matrix, Aztec, Code 39, Code 128, EAN-13, UPC-A |
| Oluşturma | QR, Code 128, EAN-13, UPC-A |

**Oluştur** sekmesinde bağlantı, metin, Wi-Fi ağı, kişi kartı, e-posta, SMS, telefon numarası veya konum için QR kod hazırlayabilirsin.

## Telefonda kullanım

Telefon kamerasıyla taramak için `dist/` klasörünü HTTPS üzerinden yayımla ve siteyi telefonun tarayıcısında aç. [Yayına alma rehberi](YAYINA-ALMA.md)
