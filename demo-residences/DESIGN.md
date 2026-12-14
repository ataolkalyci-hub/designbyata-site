# Nácar · Coconut Grove

Kurgusal konut sunumu. Planlar ölçekli değildir. Alanlar ve fiyatlar örnek olarak gösterilir. Ziyaret önizlemesi tarayıcıda kalır. Sayfanın mevcut dilleri Türkçe, İngilizce ve İspanyolcadır.

## Cepheden plana

`?lang=tr&home=4B#residences` daireyi seçili açar. Cephedeki ışık, daire bilgileri, kat planı ve ziyaret önizlemesi aynı seçimi izler. Ok tuşlarıyla kanat ve kat değiştirilebilir. En üst kat iki kanadı birden kaplar.

Yedi dairede üç çizim kullanılır. `images/plan-*.svg` dosyalarının `#study` görünümü cephe yanındaki küçük çizim içindir. Tam çizimler karşılaştırmada ve baskıda da kullanılır. Plandaki numaralar ile `residences.js` içindeki `plates` dizilerinin sırası aynıdır. Oda sınırları SVG içindeki çizimle aynı koordinatları kullanır. Çizimin solunda 35 ve üstünde 42 birim boşluk vardır. Duvarlar değişirse oda sınırları da kontrol edilmelidir.

## Örnek daire ve gün ışığı

360° tur yalnızca örnek daire 4B’yi gösterir. Salon, mutfak, teras ve ana yatak odası için mevcut panoramadaki ilgili görüş açısı açılır. Diğer yatak odaları için genel 4B turu sunulur. Önce plan kapanır, sonra sayfa tur bölümüne kayar.

`#spaces` bölümünde günün saatleri arasında dokunarak, yatay kaydırarak veya ok tuşlarıyla geçilir. Camın yanındaki su, koy ve havuz için ayrı maskeler kullanılır. Hareketli yelkenli, teras görselindeki teknenin kendisidir. Teknenin ve suyun konumu görselin kadrajına bağlıdır. Görsel değiştiğinde bu konumları da güncelleyin.

Azaltılmış harekette seçimler doğrudan uygulanır. Alan ve fiyat karşılaştırması ile tek daire planı, tarayıcının yazdırma özelliğinden alınabilir.
