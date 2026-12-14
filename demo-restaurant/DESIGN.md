# Olive & Ember

Akşam servisi için basılmış tek bir menü. Zemin keten, yazı zeytin, mutfağın rengi kiremit. Instrument Serif’in düz ve italik kesimleri aynı başlık içinde kullanılır. Zeytin, balık ve narenciye çizimleri üç menü bölümünü ayırır. Fotoğraf altlarındaki isimler sayfanın kendi kâğıdına basılır.

## Seçim ve masa

Fiyatı seçmek kalem izini 650 ms içinde tamamlar. Çizginin kalkması 350 ms sürer. Her yemeğin adı, içeriği ve fiyatı menüdeki tek satırdan gelir. Üç tabak, ızgara balığın açılış görseli dahil, ilgili satıra `data-dish` ile bağlıdır. Fırının fiyatı yoktur. Rezervasyon önizlemesinde bir ila altı kişilik masa çizimi seçimi izler. Masa düzeni bir illüstrasyondur. Tutarlar örnektir ve form veri göndermez.

## Fotoğraf ve hareket

Fotoğraf 780 ms içinde yerinden büyür, altına menü kâğıdı gelir. Sonraki tabak 790 ms içinde hafif bir açıyla devralır. İlk fotoğraf hâlâ açıksa 480 ms içinde kendi yerine döner. Başka bir tabaktan çıkıldığında yalnızca yumuşak bir kapanış olur. Yatay dokunma ve yön tuşları aynı sırayı izler.

`heat.js` içindeki ateş alanı 621 × 621 piksellik fırın fotoğrafındaki odunun üst kenarıyla sınırlıdır. Balığın buğusu 320 × 213, diğer ışık noktaları 375 × 375 koordinatlarına göre yerleştirilir. Fotoğraf değişirse bu noktalar da kontrol edilmelidir. Masadaki hareketler ekran dışındayken ve sekme arka plandayken durur. Pencere açıldığında yalnızca içindeki fotoğraf çalışır. Azaltılmış harekette kadrajlar ve çizimler doğrudan değişir. Menü işaretleri ve fiyatlar okunur kalır.
