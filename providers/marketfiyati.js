'use strict';

/**
 * marketfiyati.org.tr sağlayıcısı.
 *
 * Bu dosya yalnızca HTTP katmanıdır: istek atar, ham JSON'u döndürür.
 * Kategori filtresi, ürün seçimi ve fiyat modeli burada değildir.
 *
 * Sır yoktur. Uç nokta ve alan adları doğrulanmış isteklere dayanır.
 */

const KOK = 'https://api.marketfiyati.org.tr/api/v2';

const VARSAYILAN = {
  istekAraligiMs: 1500,
  zamanAsimiMs: 12000,
  enFazlaDeneme: 3
};

let sonIstekZamani = 0;

class SaglayiciHatasi extends Error {
  constructor(mesaj, ayrinti = {}) {
    super(mesaj);
    this.name = 'SaglayiciHatasi';
    this.istek = ayrinti.istek || null;
    this.durum = ayrinti.durum || null;
    this.cevap = ayrinti.cevap || '';
  }
}

function uyu(ms) {
  return new Promise((coz) => setTimeout(coz, Math.max(0, ms)));
}

async function hizSiniri(aralikMs) {
  const gecen = Date.now() - sonIstekZamani;
  if (gecen < aralikMs) await uyu(aralikMs - gecen);
  sonIstekZamani = Date.now();
}

function govdeOzeti(govde) {
  return {
    keywords: govde.keywords,
    pages: govde.pages,
    size: govde.size,
    latitude: govde.latitude,
    longitude: govde.longitude,
    distance: govde.distance,
    depots: Array.isArray(govde.depots) ? `[${govde.depots.length} şube]` : govde.depots
  };
}

function istekTanimi(yol, govde) {
  return {
    method: 'POST',
    url: KOK + yol,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: govde
  };
}

async function istekAt(yol, govde, ayar = {}) {
  const aralikMs = Number.isFinite(ayar.istekAraligiMs) ? ayar.istekAraligiMs : VARSAYILAN.istekAraligiMs;
  const zamanAsimiMs = Number.isFinite(ayar.zamanAsimiMs) ? ayar.zamanAsimiMs : VARSAYILAN.zamanAsimiMs;
  const enFazlaDeneme = Number.isInteger(ayar.enFazlaDeneme) ? ayar.enFazlaDeneme : VARSAYILAN.enFazlaDeneme;

  const istek = istekTanimi(yol, govde);
  const istekOzet = { ...istek, body: govdeOzeti(govde) };
  const govdeMetni = JSON.stringify(govde);

  for (let deneme = 1; ; deneme++) {
    await hizSiniri(aralikMs);

    let hata;
    try {
      const cevap = await fetch(istek.url, {
        method: 'POST',
        headers: istek.headers,
        body: govdeMetni,
        signal: AbortSignal.timeout(zamanAsimiMs)
      });

      // Kural: cevabı her zaman UTF-8 oku.
      const tampon = await cevap.arrayBuffer();
      const metin = new TextDecoder('utf-8').decode(tampon);

      if (!cevap.ok) {
        hata = new SaglayiciHatasi(`HTTP ${cevap.status} ${cevap.statusText || ''}`.trim(), {
          istek: istekOzet,
          durum: cevap.status,
          cevap: metin
        });
      } else if (!metin.trim()) {
        hata = new SaglayiciHatasi('Boş cevap', {
          istek: istekOzet,
          durum: cevap.status,
          cevap: ''
        });
      } else {
        try {
          return JSON.parse(metin);
        } catch (e) {
          hata = new SaglayiciHatasi(`JSON çözümlenemedi: ${e.message}`, {
            istek: istekOzet,
            durum: cevap.status,
            cevap: metin
          });
        }
      }
    } catch (e) {
      if (e instanceof SaglayiciHatasi) hata = e;
      else if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
        hata = new SaglayiciHatasi(`Zaman aşımı (${zamanAsimiMs} ms)`, { istek: istekOzet });
      } else {
        hata = new SaglayiciHatasi(`Ağ hatası: ${e && e.message ? e.message : e}`, { istek: istekOzet });
      }
    }

    const tekrarEdilebilir =
      hata.durum === null || hata.durum === 408 || hata.durum === 429 || hata.durum >= 500;

    if (!tekrarEdilebilir || deneme >= enFazlaDeneme) throw hata;

    // Exponential backoff: 1 sn, 2 sn, ...
    await uyu(1000 * 2 ** (deneme - 1));
  }
}

/**
 * POST /nearest
 * @param {{latitude:number, longitude:number, distance:number}} merkez
 * @param {object} [ayar] istekAraligiMs, zamanAsimiMs, enFazlaDeneme
 */
async function nearest(merkez, ayar = {}) {
  const govde = {
    latitude: merkez.latitude,
    longitude: merkez.longitude,
    distance: merkez.distance !== undefined ? merkez.distance : merkez.distanceKm
  };
  const cevap = await istekAt('/nearest', govde, ayar);
  if (!Array.isArray(cevap)) {
    throw new SaglayiciHatasi('Beklenmeyen /nearest cevabı: dizi değil', {
      istek: istekTanimi('/nearest', govde),
      cevap: JSON.stringify(cevap).slice(0, 2000)
    });
  }
  return cevap;
}

/**
 * POST /search
 * @param {{keywords:string, pages?:number, size?:number, latitude:number, longitude:number,
 *          distance:number, depots:string[]}} arama
 */
async function search(arama, ayar = {}) {
  const govde = {
    keywords: arama.keywords,
    pages: arama.pages === undefined ? 0 : arama.pages,
    size: arama.size === undefined ? 24 : arama.size,
    latitude: arama.latitude,
    longitude: arama.longitude,
    distance: arama.distance !== undefined ? arama.distance : arama.distanceKm,
    depots: arama.depots
  };
  if (!Array.isArray(govde.depots) || !govde.depots.length) {
    throw new Error('search için depots dizisi zorunlu');
  }
  const cevap = await istekAt('/search', govde, ayar);
  if (!cevap || typeof cevap !== 'object' || !Array.isArray(cevap.content)) {
    throw new SaglayiciHatasi('Beklenmeyen /search cevabı: content dizisi yok', {
      istek: istekTanimi('/search', govde),
      cevap: JSON.stringify(cevap).slice(0, 2000)
    });
  }
  return cevap;
}

module.exports = {
  KOK,
  VARSAYILAN,
  SaglayiciHatasi,
  nearest,
  search
};
