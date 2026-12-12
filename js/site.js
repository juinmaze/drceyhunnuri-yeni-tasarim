/* Menü, arama, kaydırma sahneleri, süzme, formlar ve klinik destek */
(function () {
  'use strict';
  const $ = (s, k) => (k || document).querySelector(s), $$ = (s, k) => [...(k || document).querySelectorAll(s)];
  const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KOK = document.documentElement.dataset.kok || '';

  /* Üst bölüm: aşağı inerken gizlenir, yukarı çıkarken gelir */
  const ust = $('.ust'); let sonY = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - sonY) > 6) { ust.classList.toggle('sakla', y > sonY && y > 240); sonY = y; } }, { passive: true });
  ust.addEventListener('focusin', () => ust.classList.remove('sakla'));

  /* Menü ve arama */
  const menu = $('#menu'), girdi = $('#arama'), sonuc = $('#sonuc'), harita = $('.menu-izgara');
  const sade = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');
  let dizin = null;
  const dizinAl = () => dizin ? Promise.resolve(dizin) : new Promise(b => { const s = document.createElement('script'); s.src = KOK + 'js/arama-dizini.js'; s.onload = () => { dizin = window.ARAMA.map(x => ({ ...x, _b: sade(x.b), _m: sade(x.b + ' ' + x.m) })); b(dizin); }; document.head.append(s); });
  $$('.menu-ac').forEach(d => d.addEventListener('click', () => { menu.showModal(); dizinAl(); if (d.dataset.odak) girdi.focus(); }));
  $('#menu-kapat').addEventListener('click', () => menu.close());
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });
  girdi.addEventListener('input', async () => {
    const d = await dizinAl(), q = sade(girdi.value.trim()); harita.hidden = q.length > 1; sonuc.replaceChildren(); if (q.length < 2) return;
    const kel = q.split(/\s+/);
    const bul = d.filter(x => kel.every(k => x._m.includes(k))).map(x => [x, (x._b.startsWith(q) ? 3 : 0) + (x._b.includes(q) ? 2 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 14);
    if (!bul.length) { const p = document.createElement('p'); p.textContent = 'Sonuç bulunamadı. Daha kısa bir kelime deneyin.'; sonuc.append(p); }
    bul.forEach(([x]) => { const a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = KOK + x.u; b.textContent = x.b; s.textContent = x.y; a.append(b, s); sonuc.append(a); });
  });

  /* Yığın bantları */
  $$('.yigin').forEach(y => {
    const b = $$('.bant', y), ac = i => b.forEach((e, k) => e.classList.toggle('acik', k === i)); ac(0);
    b.forEach((e, i) => { e.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') ac(i); }); e.addEventListener('focus', () => ac(i)); });
    y._ac = ac;
  });

  /* Ağrı açıklamaları */
  $$('[data-figur-alan]').forEach(a => {
    const goster = k => $$('[data-aciklama]', a).forEach(p => p.classList.toggle('acik', p.dataset.aciklama === k));
    a.addEventListener('eklem', e => goster(e.detail));
    const s = $('[data-figur]', a); if (s && s.dataset.secili) goster(s.dataset.secili);
  });

  /* Kaydırma sahneleri */
  if (window.gsap && !az) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    if ($('.acilis h1')) {
      // Açılış: ad daralmış gelir, nefes alır gibi genişler
      gsap.fromTo('.acilis h1', { '--en': '62%' }, { '--en': '100%', duration: 1.3, ease: 'expo.out' });
      gsap.from('.acilis-doktor', { yPercent: 12, duration: 1.2, ease: 'expo.out' });
      gsap.to('.acilis-omurga', { yPercent: -20, ease: 'none', scrollTrigger: { trigger: '.acilis', start: 'top top', end: 'bottom top', scrub: true } });
    }
    mm.add('(min-width: 821px)', () => {
      $$('.yigin-kay').forEach(k => { const y = $('.yigin', k), n = $$('.bant', y).length; ScrollTrigger.create({ trigger: k, start: 'top top', end: 'bottom bottom', onUpdate: s => { const i = Math.min(n - 1, Math.floor(s.progress * n)); if (i !== y._i) { y._i = i; y._ac(i); } } }); });
      $$('.levha-bolum').forEach(b => {
        const l = $('.levhalar', b), yol = () => l.scrollWidth - document.documentElement.clientWidth;
        const kay = gsap.to(l, { x: () => -yol(), ease: 'none', scrollTrigger: { trigger: b, pin: true, scrub: .6, start: 'top top', end: () => '+=' + yol(), invalidateOnRefresh: true } });
        $$('.levha-foto img', b).forEach(i => gsap.fromTo(i, { xPercent: -7, scale: 1.3 }, { xPercent: 7, scale: 1.3, ease: 'none', scrollTrigger: { trigger: i.closest('.levha'), containerAnimation: kay, start: 'left right', end: 'right left', scrub: true } }));
        // Klavyeyle gezerken odaklanan levhaya kaydır
        b.addEventListener('focusin', e => { const p = e.target.closest('.levha'); if (p && e.target.matches(':focus-visible')) scrollTo(0, kay.scrollTrigger.start + Math.min(p.offsetLeft, yol())); });
      });
    });
    // Rakamlar görünürken yazı genişliği açılır
    $$('.rakam strong').forEach(r => gsap.fromTo(r, { '--en': '62%' }, { '--en': '112%', ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'center 42%', scrub: .5 } }));
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* İçerik dizini */
  const dz = $$('.dizin a');
  if (dz.length) { const io = new IntersectionObserver(g => g.forEach(x => { if (x.isIntersecting) dz.forEach(a => a.classList.toggle('etkin', a.hash === '#' + x.target.id)); }), { rootMargin: '-25% 0px -65%' }); $$('.kisim[id]').forEach(k => io.observe(k)); }

  /* Süzme */
  $$('.suz').forEach(s => {
    const karo = $$('[data-suz]', document.getElementById(s.dataset.hedef)), g = $('input', s), o = $('output', s), d = $$('button', s); let grup = '';
    const uygula = () => { const q = sade(g.value.trim()); let n = 0; karo.forEach(k => { const v = (!grup || k.dataset.grup === grup) && (!q || sade(k.dataset.suz).includes(q)); k.hidden = !v; n += v; }); o.textContent = n ? n + ' içerik gösteriliyor' : 'Sonuç bulunamadı. Daha kısa bir kelime deneyin.'; };
    const sec = v => { grup = v; d.forEach(x => x.setAttribute('aria-pressed', x.dataset.grup === v)); uygula(); };
    g.addEventListener('input', uygula); d.forEach(x => x.addEventListener('click', () => sec(x.dataset.grup)));
    const k = decodeURIComponent(location.hash.slice(1)); if (k && d.some(x => x.dataset.grup === k)) sec(k);
  });

  /* Pencereler */
  $$('[data-ac]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.ac).showModal()));
  $$('.levha-dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('.ld-kapat')) d.close(); }));
  const acik = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (acik && acik.matches('.levha-dialog')) acik.showModal();

  /* Video: yalnız tıklanınca yüklenir */
  $$('[data-video]').forEach(k => k.addEventListener('click', e => { e.preventDefault(); const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + k.dataset.video + '?autoplay=1'; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = k.dataset.baslik || 'Video'; const d = document.createElement('div'); d.className = 'video-kutu'; d.append(f); k.replaceWith(d); }));

  /* Randevu formu: bilgiler yalnız WhatsApp mesajına yazılır */
  const WA = 'https://wa.me/905383197279?text=';
  const rf = $('#randevu-formu');
  if (rf) {
    rf.addEventListener('submit', e => {
      e.preventDefault(); const v = n => rf.elements[n].value.trim();
      open(WA + encodeURIComponent(`Merhaba,\n\n*RANDEVU TALEBİ*\n------------------------------\n\n*Ad Soyad:* ${v('ad')}\n*Yaş:* ${v('yas')}\n*Telefon:* ${v('telefon')}\n*Şikayet / Hastalık / Ağrı:* ${v('sikayet')}\n\n------------------------------\n\nUygunluk durumuna göre dönüş sağlayabilir misiniz?\n\nTeşekkür ederim.`), '_blank', 'noopener');
    });
    const t = rf.elements.telefon, bak = () => t.setCustomValidity(t.value.replace(/\D/g, '').length < 10 ? 'Telefon numaranızı eksiksiz yazın.' : ''); t.addEventListener('input', bak); bak();
  }

  /* Site önerisi */
  const of = $('#oneri-formu');
  if (of) {
    const m = of.elements.oneri, metin = () => `Merhaba,\n\nSite ile ilgili öneri göndermek istiyorum.\n\nİsim: ${of.elements.ad.value.trim() || 'Belirtilmedi'}\nKonu: ${of.elements.konu.value}\n\nÖneri:\n${m.value.trim()}`;
    m.addEventListener('input', () => { $('#sayac').textContent = m.value.length; });
    of.addEventListener('submit', e => { e.preventDefault(); if (e.submitter && e.submitter.value === 'eposta') location.href = 'mailto:info@doktorceyhunnuri.com?subject=' + encodeURIComponent('Site önerisi') + '&body=' + encodeURIComponent(metin()); else open(WA + encodeURIComponent(metin()), '_blank', 'noopener'); });
  }

  /* Klinik destek: mesaj ziyaretçinin WhatsApp'ında hazır açılır */
  const ac = $('#destek-ac'), dp = $('#destek'); if (!ac) return;
  let konu = 'Randevu';
  const kapat = () => { dp.hidden = true; ac.setAttribute('aria-expanded', 'false'); ac.focus({ preventScroll: true }); };
  ac.addEventListener('click', () => { dp.hidden = false; ac.setAttribute('aria-expanded', 'true'); $('#destek-kapat').focus({ preventScroll: true }); });
  $('#destek-kapat').addEventListener('click', kapat); addEventListener('keydown', e => { if (e.key === 'Escape' && !dp.hidden) kapat(); });
  const kd = $$('[data-konu]', dp); kd.forEach(b => b.addEventListener('click', () => { konu = b.dataset.konu; kd.forEach(x => { x.classList.toggle('secili', x === b); x.setAttribute('aria-pressed', x === b); }); }));
  $('#destek-form').addEventListener('submit', e => { e.preventDefault(); open(WA + encodeURIComponent(`Merhaba,\n\n*KLİNİK DESTEK*\n*Konu:* ${konu}\n\n${e.target.elements.mesaj.value.trim()}`), '_blank', 'noopener'); });
})();
