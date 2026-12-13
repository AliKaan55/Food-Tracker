# Haftalık Menü Planlayıcı

Tek dosyalık (`index.html`) web uygulaması. Sunucu, kurulum veya derleme gerekmez: dosyayı tarayıcıda açman yeterli.

## Ne yapar

18 adımlı kurulumdan sonra 7 günlük menüyü ve market bazlı, fiyatlı alışveriş listesini üretir:

1. Market seçimi (BİM, A101, Migros, ŞOK, Hakmar, Carrefour, FİLE, METRO, Macrocenter)
2. Hedef (kilo verme, kaslanma, koruma, bütçe, aile, sağlık, enerji, dengeli)
3. Seni engelleyen şeyler
4. Cinsiyet ve yaş
5. Boy ve kilo
6. Aktivite düzeyi
7. Düzenlenebilir kalori/protein hedefi
8. Öğünler (kahvaltı, öğle, akşam, 1. ve 2. ara öğün)
9. Beslenme tercihi (vejetaryen, vegan, pesketaryen, düşük karbonhidrat, glutensiz, laktozsuz, domuz eti yok)
10. Alerjiler (glüten, süt, yumurta, balık, kabuklu deniz ürünleri, soya, yer fıstığı, kuruyemiş, susam, kereviz)
11. Sevmediğin malzemeler
12. Kaydırmalı tarif tercihleri (10 kart)
13. Mutfak ekipmanı
14. Kişi sayısı ve porsiyonlar
15. Planlanacak günler
16. Haftalık bütçe
17. Tekrar tercihi (her gün çeşitli / 2 günde bir / haftalık hazırlık)
18. Başlangıç günü

Sonuç ekranında gün gün menü, öğün değiştirme/kilitleme, tarif adımları, markete göre bölünmüş alışveriş listesi, "aldım" işaretleme, paylaşma ve dışa aktarma vardır.

## Algoritma (`index.html` içinde `T()`, `tune()`, `gen()`, `build()`, `shop()`)

1. **Hedef:** Mifflin–St Jeor bazal metabolizması × aktivite çarpanı × hedef ayarı. Kalori 50 kcal'e yuvarlanır.
   Protein = kilo × hedefe göre 1,6–2,0 g; enerjinin %30'unu geçmez. Kullanıcı kalori/proteini elle değiştirebilir.
2. **Eleme:** diyet, alerjenler, sevilmeyen malzemeler, ekipman ve sıcak/soğuk tercihi tarif havuzuna uygulanır.
   Alerjenler tek karakterli etiketlerden ayrı kodlarla tutulur (`SS` susam, `KV` kereviz, `YF` yer fıstığı), böylece
   "kereviz" ile "kabak" gibi benzer adlar birbirine karışmaz.
3. **Seçim:** tarifler protein yoğunluğu, kaydırma tercihleri, engel cevapları, çeşitlilik, mutfak tercihleri ve maliyete göre puanlanır.
   Hedefe göre farklı tarifler öne çıkar; aynı tarif hafta içinde sınırlı tekrar eder.
4. **Porsiyon:** her öğünün porsiyonu kalori hedefine göre ölçeklenir. Protein açığı varsa protein kaynağı eklenir;
   protein hedefin %115'ini aşarsa proteinsiz enerji dolgusu eklenir. Gün sonunda hâlâ açık varsa en zayıf ana öğüne
   (kalori ve protein-enerji oranı sınırları içinde) ek protein konur. Eklenen malzemeler tarif adımlarında ve etiketlerde ayrıca gösterilir.
5. **Bütçe:** alışveriş listesi market fiyatlarıyla toplanır. Bütçe aşılırsa maliyet ağırlığı artırılarak plan birkaç kez yeniden kurulur.
   Yine aşılırsa sonuç ekranı bunu açıkça söyler.
6. **Yenileme:** plan her Pazar yeni hafta olarak yeniden kurulur; kullanıcı isterse beklemeden yeni hafta oluşturabilir.

## Özellikler

- Koyu yeşil, mobil öncelikli arayüz; güvenli alan (çentik) desteği ve responsive yerleşim.
- Yemek görselleri tarif malzemelerinden üretilen SVG tabak çizimleridir; harici görsel dosyası gerekmez.
- Marketler arasında fiyat karşılaştırması, market bazlı alışveriş sekmesi ve toplam maliyet.
- Öğün değiştirme, kilitleme ve tüm planı yeniden oluşturma.
- Alışveriş listesini paylaşma, TSV olarak indirme; "aldım" işaretleri.
- Cihazda saklama (`localStorage`, anahtar `mutfak_plan_v2`), JSON yedek indirme/içe aktarma ve sıfırlama.
- Premium tanıtım ekranı (gerçek ödeme alınmaz, seçim yalnızca cihazda tutulur).
- Klavye ile `Esc` desteği, erişilebilir düğme etiketleri ve odak stilleri.

## Dosyalar

- `index.html`: uygulamanın tamamı (veri + algoritma + arayüz)
- `testler/denetim.js`: 400 rastgele profille doğruluk denetimi
- `NOT_DEFTERI.md`: ekran görüntülerindeki uygulamaya göre eksikler
- `arsiv/index.eski.html`: önceki sürümün yedeği

## Test

```bash
node testler/denetim.js
```

Test; malzeme/tarif verisini, alerjen kodlarını, BMR hesabını, 400 rastgele profilde yasaklı malzeme/diyet/ekipman/sıcaklık
kurallarını, öğün ve gün toplamlarını, bütçe/piyasa fiyatlarını ve "tüm alerjenler seçili" senaryosunu denetler.
Rastgelelik sabit tohumludur; sonuçlar tekrarlanabilir.

Beklenen çıktıda hata satırı yoktur; yalnızca bilgi amaçlı `bütçe aşıldı (bilgi)` ve çok kısıtlı rastgele profillerde
`uygun tarif bulunamadı` uyarıları görülebilir.

## Veri ve sınırlamalar

- 74 malzeme, 124 tarif. Besin değerleri standart gıda tablolarından elle girilmiştir; markaya göre değişebilir.
- Fiyatlar market bazlı **tahminlerdir**, gerçek market fiyatı değildir. Canlı market/product API'si yoktur.
- Gerçek hesap, bulut yedek, ödeme ve market logoları yoktur; bunlar tanıtım amaçlı yerel akışlardır.
- Çok kısıtlı profillerde (ör. vegan + glutensiz + birden çok alerji) o öğün için uygun tarif kalmayabilir; uygulama
  ilgili öğünü atlar ve gerekçesini gösterir. Bu durumda kısıtları gevşetmek gerekir.
- Düşük bütçede bazı profillerde plan bütçeyi aşabilir; sonuç ekranı farkı ve öneriyi gösterir.
- Tıbbi tavsiye değildir; diyetisyen onayı yoktur.
