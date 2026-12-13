# Villa Astra

Kaş kıyısı için kurgusal bir ev. Açılışta kayalık, çam ve deniz görünür. Donatılar, betonarme taşıyıcılar, kavisli döşemeler, camlar, ahşap güneş kırıcıları ve peyzaj zaman içinde yerleşir. Son kat kapandığında kullanıcı havuza, salona veya çatı terasına geçebilir. Bir mekân erken seçilirse yapım, kamera yaklaşırken hızlanır.

## Çalıştırma

Klasörü statik bir sunucuda açmak yeterli. Derleme ve dış servis gerekmez. Depo kökünden `python3 -m http.server 3000` ile çalıştırıp `/demo-astra/` adresine gidin. İngilizce için `?lang=en` eklenebilir. Tek dosyalık sürüm tüm görsel ve fontları gömer.

## Etkileşim

- Kamerayı sürükleyin. Çift dokunarak, iki parmakla veya fare tekerleğiyle yakınlaşın. Klavyede artı ve eksi yakınlığı değiştirir. Sıfır tuşu kadrajı sıfırlar.
- Yön tuşları mekân değiştirir. Escape ile dışarı dönülür. Dışarıdayken Astra simgesine dokunmak yapımı baştan başlatır.
- Saat çizgisi gün batımından geceye geçer. Güneş ve ay, aralığın iki ucuna gider. Saate dokunulmadığı sürece ışık kendi döngüsünde ilerler.
- Menüdeki Yapı katmanları yedi anı ve aralarındaki ayrıntıları incelemeye yarar. Hareket azaltma açıkken ev bitmiş hâliyle gelir, geçişler anlık olur ve aşamalara buradan erişilir.
- Ses isteğe bağlıdır. Dalga sesi ve yapım vuruşları Web Audio ile üretilir.

## Sahne ve malzeme

Sahne, sabit perspektiflerden oluşturulmuş katmanlı bir 2,5B çalışmadır. Geometri ekran düzlemine izdüşürülür. Her kolon ve cephe bölmesi için ayrı zamanlama uygulanır. Dört kamera konumu arasında geçiş, kadraj içinde sürükleme ve sınırlı yakınlaşma desteklenir. Bu mimari çalışma bir satış ilanı veya ölçülü inşaat projesi değildir.

Aşağıdaki WebP görselleri bu demo için yapay zekâ ile üretildi. Aynı kamera açısından gün batımı ve gece çiftleri arasında geçiş yapılır. Tablodaki tüm resimler 1672 × 941 piksel, yalnızca frame.webp 1671 × 941 pikseldir.

| Dosya | Görüntü |
| --- | --- |
| land.webp | İnşaat öncesi kayalık kıyı |
| frame.webp | Betonarme karkas ve iskele |
| coast.webp, dusk.webp | Dış cephe ve havuzun kıyıdan görünümü |
| pool.webp, poolNight.webp | Havuz kotundan salon |
| room.webp, roomNight.webp | Salondan deniz ve şömine |
| roof.webp, roofNight.webp | Teras, çam ve ateş çanağı |

Görseller değiştirilirse su, yaprak, ateş ve cephe sınırları yeni kadraja göre yeniden işaretlenmelidir. Bir sonraki iyileştirme için en yararlı kaynak aynı kamera konumlarından dışa aktarılmış mimari model ve derinlik haritalarıdır.

Başlıklar Cormorant Garamond 300, menü başlıkları 400, denetimler Inter 400 ve 500 kullanır. Lisanslar `type` klasöründedir. Yıldız amblemi ve arayüz simgeleri demoya özgü SVG çizimlerdir.
