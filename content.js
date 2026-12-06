// Ziyaretçinin gördüğü metinler ve iletişim adresleri bu dosyada düzenlenir.
const CONTENT = {
  brand: "DesignByAta",
  title: "DesignByAta | İşletmenize daha çok müşteri",
  description: "Müşterileriniz sizi Google’da bulsun, hizmetinizi tanısın ve kolayca randevu alsın. Ataol Kalaycı ile işletmenize uygun yolu planlayın.",
  skip: "İçeriğe geç",
  navigation: "Ana menü",
  nav: [
    { text: "Çözümler", href: "#cozumler" },
    { text: "Süreç", href: "#surec" },
    { text: "Sık sorulanlar", href: "#sorular" }
  ],
  contact: {
    email: "hello@designbyata.com",
    whatsapp: "",
    action: "WhatsApp’tan konuşalım",
    emailAction: "E-postayla konuşalım",
    emailSubject: "İşletmem için tasarım desteği",
    message: "Merhaba Ataol, işletmem için müşteri kazanma ve randevu seçeneklerini konuşmak istiyorum."
  },
  hero: {
    studio: "İşletmeler için dijital tasarım",
    first: "Sizi arayan",
    last: "sizi bulsun.",
    text: "Siteniz yoksa ya da eski sitenizde numaranız bulunmuyorsa, müşteri başka bir işletmeyi arar. Sizi Google’da bulup tek dokunuşla aramasını, yazmasını veya randevu almasını kolaylaştıralım.",
    explore: "Çözümleri incele"
  },
  services: {
    label: "Çözümler",
    title: "Nerede müşteri kaybediyorsunuz?",
    items: [
      { icon: "call", category: "Aramalar ve mesajlar", title: "Ziyaret, görüşmeye dönüşsün.", text: "Müşteri fiyat sormak istiyor ama numaranızı ararken vazgeçiyor. Hizmetinizi ve iletişim düğmesini aynı sayfaya yerleştiriyoruz.", result: "Tek dokunuşla arama veya WhatsApp mesajı." },
      { icon: "calendar", category: "Randevu ve rezervasyon", title: "Boş saatleriniz dolsun.", text: "Siz iş başındayken telefon çalıyor. Müşteriye uygun saatleri gösteren bir randevu takvimi ve hatırlatma akışı kuruyoruz.", result: "Teyit aramaları azalır, randevular hatırlanır." },
      { icon: "pin", category: "Google ve Haritalar", title: "Mahalleniz sizi bulsun.", text: "Yakındaki müşteriler açık olup olmadığınızı göremiyor. Google İşletme Profilinizde konumu, saatleri ve hizmetleri düzenliyoruz.", result: "Yol tarifi almak ve dükkâna gelmek kolaylaşır." },
      { icon: "mark", category: "Marka ve güven", title: "Emeğinizin değeri görülsün.", text: "Müşteri iki teklif arasında kalınca yalnızca fiyata bakıyor. İş örneklerinizi, hizmet kapsamınızı ve markanızı tutarlı bir sunumda topluyoruz.", result: "Müşteri, ödediği ücretin karşılığını görür." }
    ]
  },
  process: {
    label: "Çalışma süreci",
    title: "Başlamadan önce ne alacağınızı bilin.",
    intro: "Kapsamı, ücreti ve teslim tarihini işe başlamadan birlikte netleştiriyoruz.",
    steps: [
      { title: "Önce sizi dinliyorum.", body: "Müşteriniz sizi nerede buluyor, nerede vazgeçiyor? İlk görüşmede bir hedef seçip hangi adımı iyileştireceğimizi belirliyoruz." },
      { title: "Planı ve örneği görüyorsunuz.", body: "Teslim edilecek sayfaları, iletişim veya randevu akışını ve takvimi yazılı paylaşıyorum. Taslağı telefonunuzda deneyip görüşünüzü iletiyorsunuz." },
      { title: "Birlikte deneyip yayına alıyoruz.", body: "Arama, mesaj ve varsa randevu adımlarını kontrol ediyoruz. Erişimlerinizi ve içerikleri nasıl güncelleyeceğinizi gösteren kısa bir rehber teslim ediyorum." }
    ]
  },
  faq: {
    label: "Sık sorulanlar",
    title: "Aklınızda kalmasın.",
    questions: [
      ["Mevcut sitem ve alan adım kullanılabilir mi?", "Evet. Önce mevcut sitenizi inceliyorum. İşe yarayan sayfaları ve alan adınızı koruyup müşterinin takıldığı adımlara odaklanabiliriz."],
      ["Ne kadar sürer?", "Takvimi sayfa sayısı, içeriklerinizin hazır olması ve randevu aracının kurulumu belirler. Teklifle birlikte ilk taslak, geri bildirim ve yayın tarihlerini yazılı alırsınız."],
      ["Ücret ve ek masraflar nasıl belirleniyor?", "İlk görüşmeden sonra kapsamı ve toplam ücreti TL olarak yazılı iletiyorum. Alan adı yenilemesi veya randevu aracı aboneliği gerekiyorsa ayrıca gösteriyorum."],
      ["Yayından sonra değişiklik yapabilir miyim?", "Evet. Metinleri ve iletişim bilgilerini nereden güncelleyeceğinizi teslimde birlikte deniyoruz. Sonradan destek isterseniz kapsamını ayrıca konuşabiliriz."]
    ]
  },
  closing: {
    label: "İletişim",
    first: "Müşteriniz size",
    last: "nasıl ulaşıyor?",
    text: "Bana işletmenizi ve en çok zaman alan işi anlatın. İlk görüşmede birlikte somut bir başlangıç noktası seçelim.",
    signature: "Ataol Kalaycı"
  },
  footer: "© 2026 Ataol Kalaycı",
  top: "Başa dön"
};
