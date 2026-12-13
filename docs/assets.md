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
| room | Salon ve teras kompozisyonu. OpenAI ImageGen ile özgün üretim. |
| detail | Ceviz, seramik ve dokuma detayı. OpenAI ImageGen ile özgün üretim. |
| pool | Havuz ve kıyı yorumu. OpenAI ImageGen ile özgün üretim. |
| bay | Körfez panoraması ve 3D sahnelerin çevre dokusu. OpenAI ImageGen ile özgün üretim. |
| view0, view1, view2 | Giriş, salon ve teras. Sitedeki Three.js sahnesinden Chromium ile alınmış üç görüntü. |
| rise/0.webp … rise/119.webp | Bu proje için parametrik kat döşemeleri, cam, korkuluklar ve bir taç modellenerek Three.js ile çevrimdışı oluşturulan 120 farklı kamera karesi. Her biri 1440 × 810. Arşivde tutulur ve sayfada yüklenmez. |
| sail.webp, sail-desktop.mp4, sail-mobile.mp4 | Aynı özgün kule modelinden yeniden oluşturulan 24 saniyelik sessiz kamera döngüsü ve ilk karesi. Masaüstü 1280 × 720, mobil 528 × 608, H.264 ve 30 kare/sn. |
| share.jpg | Ana görselin sosyal medya için 1200 × 630 sürümü. |

İki yeni açılış görseli özgün çözünürlükte veya küçültülerek sunulur. Eski arşivde büyütülmüş 1920 piksel sürümler var. Yeni sayfalarda bu dosyalar açılış görseli olarak kullanılmaz. Kartlardaki dört demo küçük resmi deponun images dizininden gelir. Üçü demo ekranı, biri Aurelo Motors araç görselidir. Eski sail videoları ve rise kareleri bu sürümde yüklenmez. Yapay zekâ çıktıları ilgili OpenAI kullanım koşullarına tabidir. Bağımsız çalışma herhangi bir üçüncü tarafın onayını içermez. A harfi simgesi, dokunmatik ekran simgesi ve kule çizimi bu çalışma için çizildi.

## Yazı ve yazılım

- [Cormorant Garamond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond) ve [Inter](https://github.com/google/fonts/tree/main/ofl/inter) Google Fonts üzerinden alındı. Latin ve Türkçe karakterleri içeren WOFF2 alt kümelerine dönüştürüldü. SIL Open Font License 1.1 metinleri assets/fonts dizinindedir.
- [Three.js r170](https://github.com/mrdoob/three.js/blob/r170/LICENSE) MIT lisanslıdır. Tarayıcı modülü, yükleyiciler ve kamera denetimi assets/vendor dizinindedir. Dış cephe ve iç mekân aynı modülü kullanır.
- Geometri, yumuşak temas gölgeleri ve ahşap, kumaş, taş dokuları turda kodla oluşturulur. Fotoğraf galerisi WebGL gerektirmez.
- [Taste Skill](https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0) 2.5.1 tasarım incelemesinde kullanıldı. Sitenin çalışması için gerekli değildir.


## Dış cephe çalışması

Kule profili, kat döşemeleri ve korkuluklar studio/geometry altında bulunan kodla üretildi. assets/model dizininde Meshopt sıkıştırmalı iki GLB dosyası ve KTX2 dokular bulunur. Gökyüzü için shore görselinin küçültülmüş bir kopyası kullanılır. Cam cephe, bulut yoğunluğu ve su yüzeyine ait dokular hesaplanarak oluşturuldu. Kıyı çizgisi, çevre yapılar ve yerleşim temsili olarak modellenmiştir. Tarayıcıda kullanılan Three.js, Meshoptimizer, KTX-Parse, Zstandard ve Basis Universal bileşenlerinin lisansları assets/vendor altındadır.
