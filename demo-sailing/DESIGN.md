# Nella · Biscayne Bay

Nella, Coconut Grove çıkışlı üç kurgusal yelken turunu tanıtan bir demodur. Seçilen rota, tarih, saat, kişi sayısı ve piknik tercihi yerel önizlemeyi oluşturur. Rezervasyon, ödeme ve veri gönderimi yoktur.

## Rota çizimi

`images/biscayne.svg` kıyı çizgisi ve yolları, ABD Nüfus Sayım Bürosunun Miami-Dade için yayımladığı TIGER/Line 2024 [su alanları](https://www2.census.gov/geo/tiger/TIGER2024/AREAWATER/tl_2024_12086_areawater.zip) ve [yollar](https://www2.census.gov/geo/tiger/TIGER2024/ROADS/tl_2024_12086_roads.zip) verilerinden sadeleştirildi. 900 × 636 birimlik çizimin merkezi 25,716° kuzey, 80,1885° batı. Bir enlem derecesi 4200 birim. Boylam için bu değer merkez enlemin kosinüsüyle çarpılır.

Kıyı bantları ve çizgiler sadece görsel anlatım içindir. Derinlik göstermezler. Rotalar ve hareketler temsilidir. Bu harita seyir amacıyla kullanılamaz.

`?lang=tr&sail=cape#sails` Cape Florida’yı açar. Diğer seçenekler `skyline` ve `stilts`. Harita ve yazdırılabilir örnek plan aynı SVG hattını kullanır. Rota değişirse hareketi ve köpük izini taşıyan eğriyi HTML içinde bir kez güncelleyin.

## Deniz ve ışık

`sea.js` açılıştaki 1122 × 1402 fotoğrafın su, köpük ve ışık alanlarını ayırır. WebGL kullanılamazsa ortak Canvas su efekti devreye girer. Diğer üç manzaranın maskeleri kendi 960 × 640 fotoğraflarına göre çizilmiştir. Kadraj değişirse güverte teli, sahil, kazıklar ve gün batımındaki küçük yelkenlinin kenarlarını kontrol edin.

Sekme gizliyken, menü açıkken veya görüntü ekran dışındayken deniz ve harita hareketleri durur. Azaltılmış hareket tercihinde rota seçimi, dört duraklı 360° tur ve planlama kullanılabilir.
