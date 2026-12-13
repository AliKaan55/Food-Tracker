'use strict';

/**
 * ADIM 1 — Keşif scripti.
 *
 * 1) /nearest ile merkez çevresindeki şubeleri çeker.
 * 2) "Yumurta" için /search ilk sayfayı atar.
 * 3) main_category filtresini uygular ve tablo basar.
 *
 * Ham cevaplar veri/ham/ altına yazılır; böylece Adım 2'de gerçek
 * kategori ve birim değerleri tahmin edilmeden kullanılabilir.
 */

const fs = require('node:fs');
const path = require('node:path');
const konfig = require('../konfig.json');
const { nearest, search } = require('../providers/marketfiyati');

const HAM_KLASOR = path.join(__dirname, '..', 'veri', 'ham');
const ARANAN = 'Yumurta';
const BEKLENEN_KATEGORILER = new Set(['yumurta']);

function jsonYaz(dosya, veri) {
  fs.mkdirSync(path.dirname(dosya), { recursive: true });
  fs.writeFileSync(dosya, JSON.stringify(veri, null, 2), 'utf8');
}

function birimCoz(unitPrice) {
  if (typeof unitPrice !== 'string') return '';
  const i = unitPrice.lastIndexOf('₺/');
  return i >= 0 ? unitPrice.slice(i + 2).trim() : '';
}

function kategoriNorm(x) {
  return String(x || '').trim().toLocaleLowerCase('tr-TR');
}

function sayi(n, basamak = 2) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return n;
  return n.toFixed(basamak).replace('.', ',');
}

function satirTablosu(rows) {
  return rows.map((r) => ({
    market: r.market,
    şube: r.sube,
    ürün: r.urun,
    fiyat: sayi(r.fiyat),
    'birim fiyat': sayi(r.birimFiyat, 4),
    birim: r.birim,
    indexTime: r.indexTime,
    indirimli: r.indirimli,
    'normal fiyat': sayi(r.normal)
  }));
}

async function main() {
  const { merkez, arama, http } = konfig;
  const merkezIstek = {
    latitude: merkez.latitude,
    longitude: merkez.longitude,
    distance: merkez.distanceKm
  };

  console.log('Merkez:', merkez.ad);
  console.log('Koordinat:', merkez.latitude + ', ' + merkez.longitude, '·', merkez.distanceKm, 'km');
  console.log('\nİSTEK 1: POST https://api.marketfiyati.org.tr/api/v2/nearest');
  console.log(JSON.stringify(merkezIstek));

  const subeler = await nearest(merkezIstek, http);
  jsonYaz(path.join(HAM_KLASOR, 'nearest.json'), {
    cekilmeZamani: new Date().toISOString(),
    merkez,
    istek: merkezIstek,
    subeler
  });

  console.log('\nŞube sayısı:', subeler.length);
  console.table(
    subeler.map((s) => ({
      market: s.marketName,
      şube: s.sellerName,
      'mesafe (m)': typeof s.distance === 'number' ? Math.round(s.distance) : s.distance,
      id: s.id
    }))
  );

  const marketler = [...new Set(subeler.map((s) => s.marketName))].sort();
  console.log('Görülen marketName değerleri:', marketler.join(', ') || '(yok)');

  const depots = subeler.map((s) => s.id).filter(Boolean);
  if (!depots.length) {
    throw new Error('Şube cevabında kullanılabilir id yok; /search atlanıyor.');
  }
  if (depots.length > 100) {
    console.warn('UYARI: depots dizisi büyük (' + depots.length + '). İstek gövdesi de büyüyecek.');
  }

  const aramaIstek = {
    keywords: ARANAN,
    pages: 0,
    size: arama.sayfaBoyu,
    latitude: merkez.latitude,
    longitude: merkez.longitude,
    distance: merkez.distanceKm,
    depots
  };

  console.log('\nİSTEK 2: POST https://api.marketfiyati.org.tr/api/v2/search');
  console.log(JSON.stringify({ ...aramaIstek, depots: '[' + depots.length + ' şube]' }));

  const cevap = await search(aramaIstek, http);
  jsonYaz(path.join(HAM_KLASOR, 'search-yumurta.json'), {
    cekilmeZamani: new Date().toISOString(),
    istek: aramaIstek,
    cevap
  });

  const icerik = cevap.content || [];
  console.log('\nnumberOfFound:', cevap.numberOfFound, '· content:', icerik.length);

  if (!icerik.length) {
    console.log('content boş. depots listesinin kullanılan koordinatla uyumlu olduğunu kontrol et.');
    return;
  }

  const kategoriSayaci = {};
  icerik.forEach((p) => {
    const k = p.main_category || '(boş)';
    kategoriSayaci[k] = (kategoriSayaci[k] || 0) + 1;
  });
  console.log('main_category dağılımı:', kategoriSayaci);

  const uygun = icerik.filter((p) => BEKLENEN_KATEGORILER.has(kategoriNorm(p.main_category)));
  const disarida = icerik.length - uygun.length;
  console.log(
    'Kategori filtresi (' + [...BEKLENEN_KATEGORILER].join(', ') + '): ' +
      uygun.length + ' ürün geçti, ' + disarida + ' ürün elendi.'
  );

  if (!uygun.length) {
    console.log('Filtreden geçen ürün yok. main_category değerlerini yukarıdaki dağılımdan kontrol et.');
    return;
  }

  const tumSatirlar = [];
  uygun.forEach((p) => {
    (p.productDepotInfoList || []).forEach((d) => {
      tumSatirlar.push({
        market: d.marketAdi || '(market yok)',
        sube: d.depotName || '',
        urun: p.title,
        fiyat: d.price,
        birimFiyat: d.unitPriceValue,
        birim: birimCoz(d.unitPrice),
        indexTime: d.indexTime,
        indirimli: d.discount ? 'evet' : '',
        normal: d.discountlessPrice
      });
    });
  });

  tumSatirlar.sort(
    (a, b) =>
      String(a.market).localeCompare(String(b.market), 'tr') ||
      (a.birimFiyat ?? Infinity) - (b.birimFiyat ?? Infinity)
  );

  const gosterilecek = tumSatirlar.slice(0, 80);
  console.log('\nFiltreden geçen satırlar (market + şube + ürün):');
  console.table(satirTablosu(gosterilecek));
  if (tumSatirlar.length > gosterilecek.length) {
    console.log('... ' + (tumSatirlar.length - gosterilecek.length) + ' satır daha var (tablo 80 satırda kesildi).');
  }

  const marketEnIyi = new Map();
  tumSatirlar.forEach((r) => {
    const mevcut = marketEnIyi.get(r.market);
    if (!mevcut || (r.birimFiyat ?? Infinity) < (mevcut.birimFiyat ?? Infinity)) {
      marketEnIyi.set(r.market, r);
    }
  });

  const ozet = [...marketEnIyi.values()].sort(
    (a, b) => (a.birimFiyat ?? Infinity) - (b.birimFiyat ?? Infinity)
  );

  console.log('\nMarket başına en düşük birim fiyat:');
  console.table(satirTablosu(ozet));

  const birimler = [...new Set(tumSatirlar.map((r) => r.birim).filter(Boolean))];
  console.log('Görülen birimler:', birimler.join(', ') || '(yok)');

  jsonYaz(path.join(HAM_KLASOR, 'secim-yumurta.json'), {
    cekilmeZamani: new Date().toISOString(),
    aranan: ARANAN,
    beklenenKategoriler: [...BEKLENEN_KATEGORILER],
    filtrelenmisUrunSayisi: uygun.length,
    satirSayisi: tumSatirlar.length,
    marketEnIyi: ozet
  });
}

main().catch((e) => {
  console.error('\nHATA:', e.message);
  if (e.istek) console.error('GÖNDERİLEN İSTEK:\n' + JSON.stringify(e.istek, null, 2));
  if (e.cevap) console.error('CEVAP (ilk 2000 karakter):\n' + String(e.cevap).slice(0, 2000));
  process.exitCode = 1;
});
