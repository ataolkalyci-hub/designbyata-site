# Aurelo Motors

Stok listesindeki her otomobil, aynı fotoğrafın iki baskısıyla birlikte gösterilir. Sayfa zemininde kırık beyaz, inceleme odasında kömür siyahı ve her iki görünümde Manrope kullanılır. Boyanın, jantın ve camın renkleri fotoğraftan gelir. Tam otomobilin tamponlarını kesmeyin. Fiyatlar ve teknik veriler için tek kaynak ilgili stok kaydıdır. Ziyaret ve ödeme hesapları örnektir.

## Kadraj

`collection.js` içindeki `prints` ana karenin sol üst köşesine göre yüzde olarak x, y, genişlik ve yüksekliği verir. İlk kayıt `body`, ikincisi `detail` baskısıdır. `targets`, bu baskıların araç üzerinde dokunulacak parçalarını gösterir. Bir araç fotoğrafını değiştirirseniz iki baskıyı, oranı ve noktaları da değiştirin. Tam kare her zaman altlarında kalır. Daha keskin ayrıntı sadece kendi bölgesini doldurur.

## Hareket

İnceleme odası görünür stok fotoğrafının yerinden açılır. Seçilen parçaya 930 ms içinde yaklaşılır. Başka bir parçaya geçerken kamera 1120 ms boyunca biraz geri çekilip kaportayı izler. Seri seçimlerde son komut geçerlidir. Boyadaki yansıma fotoğrafın kendi aydınlık bölgeleriyle sınırlıdır. Oda kapanınca seçilen otomobile dönülür.

Küçük baskılar, otomobil üzerindeki iki işaret, yatay kaydırma ve yön tuşları aynı kadrajları seçer. Yakın planda fotoğrafa dokunmak otomobilin tamamına döner. Hareket azaltıldığında veya duraklatıldığında kadraj doğrudan değişir. Seçili baskı ince bir çizgiyle işaretli kalır.
