# Görsel kaynaklar ve kullanım

## Üretim

İlk sürümün mimari görselleri 12 Aralık 2026 tarihinde bu çalışma için üretildi. Projenin yayımlanmış görselleri, üçüncü taraf marka işaretleri ve satış materyalleri kullanılmadı. Yelken silueti, beyaz balkon bantları, ince profilli cam, sıcak taş, ceviz ve körfeze açılan salon ortak görsel dili oluşturuyor. Kadrajlar tasarım yorumudur. Gerçek binanın belgelenmiş fotoğrafları olarak kullanılamaz.

| assets/media dosya kökü | İçerik ve kaynak |
| --- | --- |
| shore-1280, shore-1920, shore-2116 | Ana sahne. Körfez, gün batımı, kavisli balkonlar ve palmiyeler. OpenAI ImageGen ile bu sürüm için üretilen özgün 2116 × 743 görselin WebP sürümleri. |
| sail-1280, sail-1920, sail-2116 | Konsept sahnesi. Miami kıyısındaki yelken silüetinin bağımsız yorumu. OpenAI ImageGen ile bu sürüm için üretilen özgün 2116 × 743 görselin WebP sürümleri. |
| cirrus, swell | Bulut ve su için yönlü gürültü ve perspektifli dalga örnekleriyle hesaplanan saydam dokular. |
| yacht.svg | Kodla çizilmiş güverte, kabin, gövde, yansıma ve iz. Uzak kuşlar küçük bir Canvas yüzeyine çizilir. |
| hero | Kavisli cephe, gün batımı ve tekne izi. OpenAI ImageGen ile özgün üretim. |
| tower | Kıyıdan yelken silueti. OpenAI ImageGen ile özgün üretim. |
| entry.webp, salon.webp | Mevcut salon görseli temel alınarak OpenAI ImageGen ile oluşturulan giriş ve yatay 360° panorama. Özgün boyutlar 1672 × 941 ve 2172 × 724. |
| room | Salon ve teras kompozisyonu. OpenAI ImageGen ile özgün üretim. |
| detail | Ceviz, seramik ve dokuma detayı. OpenAI ImageGen ile özgün üretim. |
| pool | Havuz ve kıyı yorumu. OpenAI ImageGen ile özgün üretim. |
| bay | Körfez panoraması. OpenAI ImageGen ile özgün üretim. |
| view0, view1, view2 | Giriş, salon ve teras. Eski Three.js sahnesinden Chromium ile alınmış üç arşiv görüntüsü. |
| rise/0.webp … rise/119.webp | Bu proje için parametrik kat döşemeleri, cam, korkuluklar ve bir taç modellenerek Three.js ile çevrimdışı oluşturulan 120 farklı kamera karesi. Her biri 1440 × 810. Arşivde tutulur ve sayfada yüklenmez. |
| sail.webp, sail-desktop.mp4, sail-mobile.mp4 | Aynı özgün kule modelinden yeniden oluşturulan 24 saniyelik sessiz kamera döngüsü ve ilk karesi. Masaüstü 1280 × 720, mobil 528 × 608, H.264 ve 30 kare/sn. |
| share.jpg | Ana görselin sosyal medya için 1200 × 630 sürümü. |

İki yeni açılış görseli özgün çözünürlükte veya küçültülerek sunulur. Eski arşivde büyütülmüş 1920 piksel sürümler var. Yeni sayfalarda bu dosyalar açılış görseli olarak kullanılmaz. Beş demo kartının fotoğrafları ilgili demo klasöründen gelir. Eski sail videoları ve rise kareleri bu sürümde yüklenmez. Yapay zekâ çıktıları ilgili OpenAI kullanım koşullarına tabidir. Bağımsız çalışma herhangi bir üçüncü tarafın onayını içermez. A harfi simgesi, dokunmatik ekran simgesi ve kule çizimi bu çalışma için çizildi.

## Yazı ve yazılım

- [Cormorant Garamond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond) ve [Inter](https://github.com/google/fonts/tree/main/ofl/inter) Google Fonts üzerinden alındı. Latin ve Türkçe karakterleri içeren WOFF2 alt kümelerine dönüştürüldü. SIL Open Font License 1.1 metinleri assets/fonts dizinindedir.
- Eski kule ve daire modelleri kaldırıldı. Görsel tur, tarayıcının kendi animasyon ve dokunma desteğini kullanır.
- [Taste Skill](https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0) 2.5.1 tasarım incelemesinde kullanıldı. Sitenin çalışması için gerekli değildir.

## Caliza Gallery

Little River, Miami’de geçen sergi, galeri, sanatçı ve eserler kurgusaldır. Caliza için 13 Aralık 2026 tarihinde OpenAI ImageGen ile yedi özgün görsel üretildi. `demo-gallery/images` dizininde açılış, giriş, 360° salon, iki eser detayı görseli, atölye ve cephe yer alır. `studies.webp` yan yana iki tabloyu içerir. İngilizce ve İspanyolca PDF rehberleri de bu görselleri kullanır. İçerik, gerçek bir sergi duyurusu veya rezervasyon teklifi değildir.

Galeri başlıklarında [Baskervville](https://github.com/anrt-type/ANRT-Baskervville), metinlerde Inter kullanıldı. Lisanslar `fonts/OFL.txt` ve `assets/fonts/inter-OFL.txt` dosyalarında.

## Nácar, Miralba ve Nella

Bu üç çalışma için görseller OpenAI ImageGen ile üretildi. WebP boyutları her projenin kendi `images/` klasöründedir.

Nácar'daki yapının görüntüleri, 360° salonu, birim numaraları, üç şematik SVG kat planı ve fiyatlar kurguya aittir. Aston Martin Residences sunumundan ayrıdır. Miralba'daki iki metal ve üç taş altı ayrı görselle temsil edilir. Tasarım kartını tarayıcı oluşturur. Nella'nın üç rotası için çizilen SVG harita şematiktir. Gün batımı hesabı yaklaşık yerel saati verir. Planlar ve harita inşaat veya seyir amacıyla kullanılamaz.

Yazı karakterleri yerel dosyalardan yüklenir. Inter, Cormorant Garamond ve EB Garamond lisansları `assets/fonts/` klasöründeki OFL metinlerindedir. Yeni otomobil görseli `demo-dealership/images/roma-bay-*.webp` de üretilmiş bir temsildir.

## Yeni 360° görünümler

`assets/rooms/` klasörü 12 yeni panorama ve 14 küçük önizleme içerir. İki mevcut salon kendi klasörlerinde kalır. Yeni sahnelerin görsel parçaları bu çalışma için OpenAI ImageGen ile üretildi. Kenarlar yatay çevrime göre birleştirildi ve WebP olarak kodlandı.

| Dosya ön eki | Sahneler |
| --- | --- |
| `tower-` | Sanat galerisi, sinema, spa ve 55. kattaki havuzun bağımsız yorumları. |
| `nacar-` | Yatak odası, banyo, teras ve kıyı bahçesi. |
| `nella-` | Dümen, pruva, salon ve kamara. |

İletişim sayfasındaki `studio/elevation.svg` çizimi Lucas Markes'in [Hairline](hairline-license.txt) kütüphanesinden uyarlandı. Olive & Ember için `demo-restaurant/branch.svg` dosyasındaki gölge elle kodlandı. Seven’ın açılışında ve Aurelo’nun araç seçkisinde ilgili demoların kendi görselleri kullanıldı. Araç görsellerinin kaynakları [Aurelo fotoğraf sayfasında](../demo-dealership/photography.html) bulunur.

## Hareketli görseller

- Miralba için `sun-ruby.webp` ve `tide-diamond.webp`, bu projedeki altın yakut ve platin pırlanta yüzüklerinin görselleri temel alınarak OpenAI ImageGen ile üretildi. Açılışta gösterilen taşlar sırasıyla zümrüt, yakut ve pırlantadır. Tasarım formu kendi ürün görsellerini kullanır.
- Aurelo açılışındaki ışıklar, Roma’nın yatay ve dikey görüntülerinde ayrı ayrı konumlandırıldı. Önceki far ve tekerlek klipleri çıkarıldı. Köprüdeki ışıkların su yansıması, fotoğrafın alt bölümünden hesaplanır.
- Deniz ve havuz sahnelerindeki hareket, görüntünün suyla sınırlı bölgesindeki piksellerin yer değiştirmesiyle oluşur. `assets/js/surface.js` hesabı tarayıcıda yapar. Nella’daki köpük, Miralba’daki toz, Olive & Ember’daki buhar ve Fade & Co.’nun aynasında görünen vantilatör kodla oluşturuldu.
