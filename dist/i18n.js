'use strict';
((root)=>{
  const tr=Object.freeze({
    "Karevo | QR & Barcode":"Karevo | QR ve Barkod",
    "Make and scan QR codes and barcodes in one private, browser-based workspace.":"QR kodları ve barkodları cihazında oluştur ve tara.",
    "Karevo home":"Karevo ana sayfası",
    "Code tools":"Kod araçları","Tools":"Araçlar","Scan":"Tara","Generate":"Oluştur","Menu":"Menü",
    "Language":"Dil","Automatic (device)":"Otomatik (cihaz)","History":"Geçmiş",
    "Batch scan":"Çoklu tarama","Scan multiple":"Çoklu tarama","Batch scanning":"Çoklu tarama",
    "Settings":"Ayarlar","Auto-open web links":"Bağlantıları otomatik aç",
    "Only enable for codes you trust. Never applies to batch scans.":"Yalnızca güvendiğin kodlar için aç. Çoklu taramada kullanılmaz.",
    "Keep history on this device":"Geçmişi bu cihazda sakla",
    "Recognized sensitive codes, such as Wi-Fi passwords, aren’t saved.":"Wi-Fi şifresi gibi tanınan hassas kodlar kaydedilmez.",
    "Close":"Kapat","Scan history":"Tarama geçmişi","Export CSV":"CSV indir","Clear all":"Tümünü sil","Keep scans":"Vazgeç",
    "Message":"Mesaj","Email":"E-posta","Recipient email":"Alıcının e-posta adresi","Subject (optional)":"Konu (isteğe bağlı)","Message (optional)":"Mesaj (isteğe bağlı)",
    "Phone number":"Telefon numarası","Latitude":"Enlem","Longitude":"Boylam","Copy message":"Mesajı kopyala","Open email draft":"E-posta taslağını aç","Open SMS draft":"SMS taslağını aç",
    "Enter one valid email address.":"Geçerli bir e-posta adresi gir.","Keep the subject on one line.":"Konuyu tek satıra yaz.",
    "Enter a valid phone number.":"Geçerli bir telefon numarası gir.","Enter valid latitude and longitude.":"Geçerli enlem ve boylam gir.",
    "Remove unsupported characters from the message.":"Mesajdaki desteklenmeyen karakterleri kaldır.",
    "Scanner":"Tarayıcı","QR codes & barcodes":"QR kod ve barkod",
    "Create a code":"Kod oluştur","Code format":"Kod türü","QR code":"QR kodu","QR content":"QR içeriği","Website or text":"Bağlantı veya metin",
    "Wi-Fi network":"Wi-Fi ağı","Contact card":"Kişi kartı","Text or link":"Metin veya bağlantı","0 bytes":"0 bayt",
    "Paste a link or enter plain text.":"Bağlantı yapıştır veya metin yaz.",
    "Network name (SSID)":"Ağ adı (SSID)","Security":"Güvenlik","Open network":"Açık ağ","Wi-Fi password":"Wi-Fi şifresi","Hidden network":"Gizli ağ",
    "Only share this code with people you trust.":"Bu kodu yalnızca güvendiğin kişilerle paylaş.",
    "Name":"Ad","Phone (optional)":"Telefon (isteğe bağlı)","Email (optional)":"E-posta (isteğe bağlı)","Generate code":"Kod oluştur","Example":"Örnek",
    "Preview":"Önizleme","Generated code preview":"Oluşturulan kodun önizlemesi","No code yet":"Henüz kod yok","Share PNG":"PNG paylaş",
    "0 scans":"0 kod","View batch":"Listeyi gör","End batch":"Çoklu taramayı bitir","Camera preview":"Kamera görüntüsü","Camera controls":"Kamera denetimleri",
    "Flashlight":"Fener","Camera zoom":"Yakınlaştırma","Choose an existing image to scan":"Taramak için mevcut bir görsel seç",
    "Gallery":"Galeri","Start camera":"Kamerayı aç","Choose an image from your gallery to scan":"Taramak için galeriden görsel seç",
    "Result":"Sonuç","Decoded content":"Okunan içerik","Copy":"Kopyala","Open link":"Bağlantıyı aç","Save contact":"Kişiyi kaydet","Share":"Paylaş","Scan again":"Tekrar tara",
    "Enable JavaScript to generate or scan codes.":"Kod oluşturmak veya taramak için JavaScript’i etkinleştir.",
    "This browser cannot save the setting. It applies until the page closes.":"Tarayıcı ayarı kaydedemedi. Sayfa kapanana kadar geçerli.",
    "Could not save this preference on this device.":"Ayar bu cihazda kaydedilemedi.",
    "Barcode value":"Barkod içeriği","Barcode digits":"Barkod numarası",
    "Use up to 48 printable English letters, numbers, spaces, or symbols.":"En fazla 48 karakter kullan: İngilizce harf, rakam, boşluk veya simge.",
    "Enter 12 digits to calculate the check digit, or 13 digits to validate it.":"Kontrol hanesini hesaplamak için 12, doğrulamak için 13 rakam gir.",
    "Enter 11 digits to calculate the check digit, or 12 digits to validate it.":"Kontrol hanesini hesaplamak için 11, doğrulamak için 12 rakam gir.",
    "Enter something to encode first.":"Önce bir içerik gir.","Use 1,200 bytes or fewer for a QR code.":"QR kodu için en fazla 1.200 bayt kullan.",
    "Code 128 here uses printable ASCII characters only.":"Code 128 yalnızca yazdırılabilir ASCII karakterlerini kabul eder.","Use 48 characters or fewer for Code 128.":"Code 128 için en fazla 48 karakter kullan.",
    "Enter {short} or {long} digits, without spaces or dashes.":"Boşluk veya tire olmadan {short} ya da {long} rakam gir.",
    "Invalid check digit. The last digit should be {digit}.":"Kontrol hanesi geçersiz. Son rakam {digit} olmalı.",
    "{count} bytes":"{count} bayt","{label} image":"{label} görseli",
    "The generator did not load. Reload this page and try again.":"Kod oluşturucu yüklenemedi. Sayfayı yenileyip tekrar dene.",
    "The scanner did not load. Reload this page and try again.":"Tarayıcı yüklenemedi. Sayfayı yenileyip tekrar dene.",
    "Code ready. Added check digit {digit}.":"Kod hazır. Kontrol hanesi eklendi: {digit}.","Code ready to download.":"Kod indirilmeye hazır.",
    "Could not generate a code.":"Kod oluşturulamadı.",
    "This image could not be opened. Try a PNG or JPEG.":"Görsel açılamadı. PNG veya JPEG dene.",
    "PNG export failed.":"PNG indirilemedi.","PNG saved. Share it from your downloads.":"PNG indirildi. İndirilenler’den paylaşabilirsin.",
    "PNG export failed. Try saving the SVG instead.":"PNG indirilemedi. SVG olarak kaydetmeyi dene.",
    "Website":"Web sitesi","Phone":"Telefon","Location":"Konum","Contact":"Kişi",
    "Call":"Ara","Open map":"Haritada aç","Could not open automatically. Use Open link.":"Otomatik açılamadı. Bağlantıyı aç düğmesini kullan.",
    "{count} scan":"{count} kod","{count} scans":"{count} kod","Review batch":"Listeyi gör","Resume batch":"Çoklu taramaya dön",
    "{total} · Keep scanning":"{total} · Taramaya devam et","Already in this batch · {total}":"Bu kod listede var · {total}",
    "Sensitive code not added · {total}":"Hassas kod eklenmedi · {total}","Batch full · Export or clear it":"Liste dolu · İndir veya temizle",
    "{total} · Auto-open off":"{total} · Bağlantılar otomatik açılmaz",
    "Current batch":"Çoklu tarama listesi","{total} in this session. Duplicate and sensitive codes are excluded.":"Bu oturumda {total}. Tekrarlar ve tanınan hassas kodlar eklenmez.",
    "Saved only on this device. Sensitive content is excluded.":"Yalnızca bu cihazda saklanır. Tanınan hassas kodlar eklenmez.",
    "History is off. You can turn it on in Menu → Settings.":"Geçmiş kapalı. Menü → Ayarlar bölümünden açabilirsin.",
    "Delete":"Sil","Could not save this change on your device.":"Değişiklik bu cihazda kaydedilemedi.","Scan deleted.":"Kod silindi.",
    "Yes, clear all":"Evet, tümünü sil","Delete all scans in this list?":"Listedeki tüm kodlar silinsin mi?","Scans cleared.":"Kodlar silindi.",
    "Torch not available on this camera.":"Bu kamerada fener kullanılamıyor.","Zoom not available at this setting.":"Bu yakınlaştırma düzeyi desteklenmiyor.",
    "Camera unavailable here. Choose a photo.":"Kamera kullanılamıyor. Galeriden bir görsel seç.",
    "Waiting for camera permission…":"Kamera izni bekleniyor…",
    "Could not read from the camera. Choose an image instead.":"Kameradan okunamadı. Galeriden bir görsel seç.",
    "Tap Start camera or choose a photo.":"Kamerayı aç veya galeriden bir görsel seç.",
    "Allow camera access or choose a photo.":"Kamera erişimine izin ver veya galeriden bir görsel seç.",
    "No camera found. You can still choose a photo.":"Kamera bulunamadı. Galeriden bir görsel seçebilirsin.",
    "Camera unavailable. Choose a photo.":"Kamera kullanılamıyor. Galeriden bir görsel seç.",
    "Choose an image smaller than 25 MB.":"25 MB’den küçük bir görsel seç.","Checking the image…":"Görsel taranıyor…",
    "No supported code found. Try a sharper image, crop around the code but leave a little margin, or use a better-lit photo.":"Desteklenen bir kod bulunamadı. Daha net veya aydınlık bir fotoğraf dene ya da kenarlarda biraz boşluk bırakarak kırp.",
    "This image could not be read.":"Görsel okunamadı.","Copied to the clipboard.":"Panoya kopyalandı.",
    "Text selected. Use your device’s Copy command.":"Metin seçildi. Cihazındaki Kopyala komutunu kullan.",
    "Copied to the clipboard. Paste it wherever you want to share.":"Panoya kopyalandı. Paylaşmak istediğin yere yapıştır.",
    "Sharing is unavailable here. The text is selected for copying.":"Paylaşım kullanılamıyor. Metin kopyalaman için seçildi.",
    "Enter the Wi-Fi network name.":"Wi-Fi ağ adını gir.","Choose a supported Wi-Fi security option.":"Desteklenen bir Wi-Fi güvenlik türü seç.",
    "Enter the Wi-Fi password or select Open network.":"Wi-Fi şifresini gir veya Açık ağ’ı seç.",
    "Enter the contact name.":"Kişinin adını gir.","Enter a valid email address or leave it blank.":"Geçerli bir e-posta adresi gir veya boş bırak."
  });
  function detect(locales=[],timezone=''){
    if(/^Europe\/Istanbul$|^Asia\/Istanbul$|^Turkey$/i.test(timezone)) return 'tr';
    const first=locales[0]||'';
    try {
      const locale=new Intl.Locale(first);
      return locale.region==='TR'||(!locale.region&&locale.language==='tr')?'tr':'en';
    }catch{return /^tr(?:-|$)/i.test(first)?'tr':'en';}
  }
  function text(lang,key,params={}){
    const value=lang==='tr'&&Object.hasOwn(tr,key)?tr[key]:key;
    return String(value).replace(/\{([a-z]+)\}/gi,(all,name)=>Object.hasOwn(params,name)?String(params[name]):all);
  }
  function localizer(doc,navigatorObject,storage){
    const storageKey='signal-studio:language';
    const allowed=['auto','en','tr'];
    let mode='auto',zone='';
    try{const saved=storage?.getItem(storageKey);if(allowed.includes(saved))mode=saved;}catch{}
    try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{}
    const automatic=detect(navigatorObject.languages?.length?navigatorObject.languages:[navigatorObject.language],zone);
    const lang=()=>mode==='auto'?automatic:mode;
    const tree=doc.createTreeWalker(doc.documentElement,4);
    const originals=[];
    for(let node=tree.nextNode();node;node=tree.nextNode()){
      const content=node.nodeValue.trim(),parent=node.parentElement;
      if(!content||!parent||parent.closest('script,style,svg,noscript')||(!Object.hasOwn(tr,content)))continue;
      originals.push([node,node.nodeValue,content]);
    }
    const attributes=[];
    for(const node of doc.querySelectorAll('[aria-label],[aria-description],meta[name="description"]')){
      for(const key of ['aria-label','aria-description','content']){
        const value=node.getAttribute(key);
        if(value&&Object.hasOwn(tr,value))attributes.push([node,key,value]);
      }
    }
    function apply(){
      doc.documentElement.lang=lang();
      for(const [node,saved,key] of originals)if(node.isConnected)node.nodeValue=saved.replace(key,text(lang(),key));
      for(const [node,key,saved] of attributes)node.setAttribute(key,text(lang(),saved));
    }
    return {apply,lang,mode:()=>mode,t:(key,params)=>text(lang(),key,params),set(next){
      if(!allowed.includes(next))return false;
      mode=next;let persisted=false;
      try{if(storage){storage.setItem(storageKey,next);persisted=true;}}catch{}
      apply();return persisted;
    }};
  }
  const api={detect,text,localizer};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.signalI18n=api;
})(globalThis);
