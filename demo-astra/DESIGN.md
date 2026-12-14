# Villa Astra · Miami

Villa Astra, Miami’de Biscayne Körfezi kıyısı için hazırlanan kurgusal bir konut sunumudur. Tüm tasvirler temsilidir.

## Sayfalar

| Adres | İçerik |
| --- | --- |
| `/demo-astra/` | Proje, otomatik inşaat, mimari ve iç mekânlar |
| `/demo-astra/architecture/` | Havuz, cephe ve beş yapım aşaması |
| `/demo-astra/interiors/` | Salon, yatak odası ve özel teras |
| `/demo-astra/location/` | Çatı terası ve dört duraklı Biscayne Körfezi gezisi |
| `/demo-astra/contact/` | Türkçe ve İngilizce proje dosyaları, DesignByAta e-posta bağlantısı |

Her adres doğrudan bir HTML belgesi sunar. Varsayılan dil Türkçedir. `?lang=en` ile İngilizce açılır. Menü ve alt bilgi bağlantıları dil seçimini korur. Cadde adresi, satış durumu ve fiyat belirtilmez.

## Geçişler ve gezinme

Her belgede diğer dört sayfanın içeriği etkisiz HTML şablonları olarak bulunur. Bağlantılar doğrudan açılabilir. Normal gezinmede görüntü çözüldükten sonra önceki sahne yenisinin üzerinde saydamlaşır. Görüntü yüklenemezse mevcut sayfa ekranda kalır. Geçmiş kaydında seçili durak, kitapçık sayfası, yapı aşaması ve kaydırma konumu tutulur. Üstteki Bölümler düğmesi beş sayfayı ve o sayfanın 3D incelemesini tek menüde sunar. Dil değişimi ve sayfa içi bağlantılar geçmişe yeni bir adım eklemez.

Konum sayfasındaki `#story` bölümünde dört durak düğmeyle, yatay kaydırmayla veya klavyeyle seçilebilir. Harita bağlantıları halka açık yerlere gider. Kurgusal konutun konumu işaretlenmez. `elements.js` içindeki kıyı çizgileri, iskele ve tekneleri su hareketinin dışında tutar.

Körfez şemasının kıyı çizgisi ve yolları, ABD Nüfus Sayım Bürosunun Miami-Dade için yayımladığı TIGER/Line 2024 [su alanları](https://www2.census.gov/geo/tiger/TIGER2024/AREAWATER/tl_2024_12086_areawater.zip) ve [yollar](https://www2.census.gov/geo/tiger/TIGER2024/ROADS/tl_2024_12086_roads.zip) verilerinden sadeleştirildi. `biscayne.svg` yerel bir çizimdir. 520 × 400 birimlik düzlemde merkez 25,7335° K ve 80,181° B noktasıdır. Bir enlem derecesi 2220 birime, bir boylam derecesi 2220 × cos(25,7335°) birime karşılık gelir. Duraklar `studio/astra.py` içinde aynı düzlemde tanımlanır.

İletişim sayfasında altı küçük görselden birini seçmek büyük önizlemeyi değiştirir. Önizleme, seçilen sayfanın numarasını PDF bağlantısına ekler. Dosyanın nerede açılacağını tarayıcının PDF okuyucusu belirler. Hareketi azaltma açıkken sayfa doğrudan değişir. PDF güncellendiğinde önizlemeleri depo kökünde şu komutla yenileyin.

```bash
for lang in tr en; do
  for n in 1 2 3 4 5 6; do
    pdftoppm -f "$n" -singlefile -scale-to 1200 -png "demo-astra/contact/villa-astra-$lang.pdf" |
      magick png:- -strip -quality 78 -define webp:method=6 "demo-astra/contact/folio/$lang-$n.webp"
  done
done
```

## 3D inceleme

Beş sayfanın sonunda da bulunan `#tour` bölümü dış cephe, havuz, salon ve çatı terasını dört sabit bakış noktasından gösterir. `tour.js` küresel panoramaları WebGL ile yansıtır. WebGL yoksa Canvas 2D devreye girer. Bu temsili turda görüş yönü ve yakınlık değişir. Ölçülü bir CAD modeli veya serbest yürüyüş yoktur.

Mekân adı ya da görüntü içindeki ok ile konum değiştirilebilir. Kamera sürüklemeyi, iki parmakla yakınlaştırmayı, çift dokunmayı ve yön tuşlarını destekler. Artı ve eksi yakınlığı değiştirir, sıfır ilk kadrajı geri getirir. Panoramalar bölüme yaklaşıldığında ve yeni bir mekân seçildiğinde yüklenir. Tur, sayfa değişiminde yenilenen `main` öğesinin dışında kalır. Böylece görüntüleyici, seçili mekân, bakış açısı ve yakınlaştırma korunur.

## Bakım

`studio/astra.py` dosyasında sayfa metinleri, bağlantılar ve şablon bulunur. Değişiklikten sonra depo kökünde `python3 studio/astra.py` çalıştırıp oluşan HTML belgelerini kaydedin. Projeler listesinin altı dildeki metinleri `studio/copy.txt` ve `studio/build.py` ile yönetilir. Sunucu tarafında derleme yapılmaz. Yerel test için depo kökünde `python3 -m http.server 3000` çalıştırılabilir. Python Playwright ve Chromium kuruluysa aynı sunucu açıkken `python3 studio/test_astra.py` komutu beş sayfadaki turu, sayfa seçimini ve doğrudan girişleri doğrular.

Açılış çizimi yaklaşık 4,65 saniye sürer. `construction.js` içindeki kolonlar, donatılar ve katlar 1672 × 941 piksel referans düzleminde yerleştirilmiştir. Aşamalar arasında geçen süreyi `duration` belirler. İlk girişte bina otomatik yükselir. Alt sayfalardan dönüşte ve hareketi azaltma açıkken tamamlanmış villa gösterilir. `elements.js` su, ateş, ışık ve rüzgâr hareketlerini işler. Sahne ekran dışındayken hesaplar durur. `astra.js` sayfalar arasında geçişleri ve katman seçimini yönetir.

Mimari sayfasında `#structure` bölümündeki beş seçim, yapım görüntüsünü ve `study.js` içindeki aksonometrik eskizi aynı anda ilerletir. Eskiz ölçeksizdir. Seçim değiştiğinde hareket mevcut kareden sürer. Hareketi azaltma tercihinde iki görüntü de doğrudan seçilen aşamayı gösterir.

## Görsel kaynakları

WebP görüntüleri bu çalışma için yapay zekâ ile üretildi. Gerçek bir adresten çekilmiş fotoğraflar veya uygulama çizimleri olarak kullanılmamalıdır. `-760` eki mobil önizlemeyi gösterir.

| Dosya | Konu |
| --- | --- |
| land, frame, coast | Kıyı parseli, betonarme taşıyıcılar ve bitmiş villa |
| pool, room, roof | Havuz, şömineli salon ve çatı terası |
| tour-coast, tour-pool, tour-room, tour-roof | 1774 × 887 piksel, dört küresel panorama |
| pier, cape, grove | South Pointe, Cape Florida ve Coconut Grove |
| bay, loggia, suite | Miami kıyısı, sedir güneş kırıcılar ve yatak odası |

Başlıklar Cormorant Garamond, arayüz Inter kullanır. Lisanslar `type` klasöründedir. Yıldız amblemi projeye özgü SVG çizimidir. İki dildeki altı sayfalık proje dosyaları `contact` klasöründedir.
