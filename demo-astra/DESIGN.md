# Villa Astra · Miami

Villa Astra, Miami’de Biscayne Körfezi kıyısı için hazırlanan kurgusal bir konut sunumudur. Tüm tasvirler temsilidir.

## Sayfalar

| Adres | İçerik |
| --- | --- |
| `/demo-astra/` | Proje, otomatik inşaat, mimari ve iç mekânlara giriş |
| `/demo-astra/architecture/` | Havuz, cephe ve beş yapım aşaması |
| `/demo-astra/interiors/` | Salon, yatak odası ve özel teras |
| `/demo-astra/location/` | Çatı terası, Biscayne Körfezi ve Miami silüeti |
| `/demo-astra/contact/` | Türkçe ve İngilizce proje dosyaları, DesignByAta e-posta bağlantısı |

Her adres doğrudan bir HTML belgesi sunar. Varsayılan dil Türkçedir. `?lang=en` ile İngilizce açılır. Menü ve alt bilgi bağlantıları dil seçimini korur. Cadde adresi, satış durumu ve fiyat belirtilmez.

## Bakım

`studio/astra.py` dosyasında sayfa metinleri, bağlantılar ve şablon bulunur. Değişiklikten sonra depo kökünde `python3 studio/astra.py` çalıştırıp oluşan HTML belgelerini kaydedin. Projeler listesinin altı dildeki metinleri `studio/copy.txt` ve `studio/build.py` ile yönetilir. Sunucu tarafında derleme yapılmaz. Yerel test için depo kökünde `python3 -m http.server 3000` çalıştırılabilir.

Açılış çizimi yaklaşık 4,65 saniye sürer. `construction.js` içindeki kolonlar, donatılar ve katlar 1672 × 941 piksel referans düzleminde yerleştirilmiştir. Aşamalar arasında geçen süreyi `duration` belirler. İlk girişte bina otomatik yükselir. Alt sayfalardan dönüşte ve hareketi azaltma açıkken tamamlanmış villa gösterilir. `elements.js` su, ateş, ışık ve rüzgâr hareketlerini işler. Sahne ekran dışındayken hesaplar durur. `astra.js` sayfalar arasında geçişleri ve katman seçimini yönetir.

## Görsel kaynakları

WebP görüntüleri bu çalışma için yapay zekâ ile üretildi. Gerçek bir adresten çekilmiş fotoğraflar veya uygulama çizimleri olarak kullanılmamalıdır. `-760` eki mobil önizlemeyi gösterir.

| Dosya | Konu |
| --- | --- |
| land, frame, coast | Kıyı parseli, betonarme taşıyıcılar ve bitmiş villa |
| pool, room, roof | Havuz, şömineli salon ve çatı terası |
| bay, loggia, suite | Miami kıyısı, sedir güneş kırıcılar ve yatak odası |

Başlıklar Cormorant Garamond, arayüz Inter kullanır. Lisanslar `type` klasöründedir. Yıldız amblemi projeye özgü SVG çizimidir. İki dildeki altı sayfalık proje dosyaları `contact` klasöründedir.
