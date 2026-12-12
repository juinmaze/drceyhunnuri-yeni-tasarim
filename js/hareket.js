/* Omurga ve yürüyen figür: sitenin imza çizimleri. İkisi de düz renk SVG, dış kaynak yok. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const yap = (ad, oz, ata) => { const e = document.createElementNS(NS, ad); for (const k in oz) e.setAttribute(k, oz[k]); if (ata) ata.appendChild(e); return e; };
  const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- OMURGA ---------- */
  // Yandan görünüş: gövde + arka çıkıntı. Çıkıntı boyunda kısa, sırtta aşağı eğik, belde yatay.
  const govde = 'M-36,-21 C-31,-13 -31,13 -36,21 C-18,25 8,25 24,21 C19,12 19,-12 24,-21 C8,-25 -18,-25 -36,-21Z';
  const cikinti = (boy, egim) => `M20,-11 L40,-15 C42,-27 50,-30 55,-24 C57,-18 55,-12 52,-8 L${52 + boy},${egim - 9} C${62 + boy},${egim - 6} ${62 + boy},${egim + 11} ${50 + boy},${egim + 11} L46,${12 + egim * .35} C42,22 35,20 36,10 L20,9Z`;
  function Omurga(svg) {
    const n = 24, parca = [];
    const g = yap('g', {}, svg);
    for (let i = 0; i < n; i++) {
      const gr = yap('g', { class: 'omur', 'data-i': i }, g);
      const boyun = i < 7, sirt = i >= 7 && i < 19;
      const olcek = boyun ? .52 + i * .03 : sirt ? .74 + (i - 7) * .027 : 1.08 + (i - 19) * .045;
      if (i) yap('ellipse', { cx: -6, cy: -31, rx: 27, ry: 5.5, class: 'disk' }, gr);
      yap('path', { d: govde, class: 'kemik' }, gr);
      yap('path', { d: cikinti(boyun ? 14 + i * 4 : sirt ? 40 : 34, boyun ? 8 : sirt ? 34 - Math.abs(i - 12) * 3 : 6), class: 'kemik' }, gr);
      parca.push({ el: gr, olcek });
    }
    const sak = yap('g', { class: 'omur sakrum' }, g);
    yap('path', { d: 'M-40,-24 C-10,-32 20,-30 42,-20 C64,10 70,52 52,96 C44,122 24,140 2,146 C10,124 12,104 4,78 C-6,44 -32,18 -40,-24Z', class: 'kemik' }, sak);
    parca.push({ el: sak, olcek: 1.25 });
    // Doğal eğrilik: boyun çukuru, sırt kamburu, bel çukuru (açı cinsinden)
    const dogal = s => s < .22 ? -.30 + s * 1.5 : s < .7 ? .04 - .42 * Math.sin((s - .22) / .48 * Math.PI * 2 - Math.PI / 2) * .9 + .02 : .30 - (s - .7) * 2.1;
    this.ciz = (egim, dalga, t) => {
      let x = 0, y = 0;
      for (let i = 0; i < parca.length; i++) {
        const s = i / n, p = parca[i];
        const a = dogal(s) * (1 - Math.abs(egim) * .25) + egim * (s - .5) * 1.1 + Math.sin(s * 5 + t) * dalga;
        const adim = 60 * p.olcek * (i === n ? .98 : 1);
        x += Math.sin(a) * adim * .5 * -1; y += Math.cos(a) * adim * .5;
        p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 57.3).toFixed(1)}) scale(${p.olcek})`);
        x += Math.sin(a) * adim * .5 * -1; y += Math.cos(a) * adim * .5;
      }
    };
    this.yak = i => parca.forEach((p, k) => p.el.classList.toggle('yanik', k === i));
    this.ciz(0, 0, 0);
  }

  document.querySelectorAll('svg[data-omurga]').forEach(svg => {
    const o = new Omurga(svg); svg._omurga = o;
    if (azHareket || svg.dataset.omurga === 'sabit') return;
    let hedef = 0, simdi = 0, hiz = 0, sonY = scrollY, imlec = 0, gorunur = false, t = 0, son = 0;
    addEventListener('pointermove', e => { imlec = (e.clientX / innerWidth - .5) * .5; }, { passive: true });
    const kare = an => {
      if (!gorunur) return;
      const dt = Math.min(48, an - son || 16); son = an;
      const v = scrollY - sonY; sonY = scrollY;
      const r = svg.getBoundingClientRect();
      hedef = sinirla((r.top + r.height / 2) / innerHeight - .5, -1, 1) * -.55 + sinirla(v * .02, -.7, .7) + imlec;
      hiz += (hedef - simdi) * .035; hiz *= .86; simdi += hiz; t += dt * .0009;
      o.ciz(simdi, .035, t);
      requestAnimationFrame(kare);
    };
    new IntersectionObserver(g => { const y = g[0].isIntersecting; if (y && !gorunur) { gorunur = true; son = 0; sonY = scrollY; requestAnimationFrame(kare); } gorunur = y; }).observe(svg);
  });

  /* ---------- YÜRÜYEN FİGÜR ---------- */
  // Yürüyüş döngüsü: derece, adımın 0-%100'ü. Kalça +öne, diz bükülme, ayak bileği +yukarı.
  const KALCA = [30, 27, 18, 8, -2, -9, -10, 2, 18, 28, 32, 30], DIZ = [4, 15, 16, 8, 4, 8, 28, 56, 60, 34, 8, 4], AYAK = [0, -5, 4, 8, 10, 8, -14, -12, -2, 1, 2, 0];
  const oku = (d, f) => { f = ((f % 1) + 1) % 1 * (d.length - 1); const i = Math.floor(f), k = f - i; return (d[i] * (1 - k) + d[Math.min(i + 1, d.length - 1)] * k) * Math.PI / 180; };
  // İki daireyi saran koni biçimli uzuv
  function uzuv(a, b, r1, r2) {
    const aci = Math.atan2(b[1] - a[1], b[0] - a[0]), m = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.acos(sinirla((r1 - r2) / m, -1, 1));
    const n = (c, r, q) => [(c[0] + Math.cos(q) * r).toFixed(1), (c[1] + Math.sin(q) * r).toFixed(1)].join(',');
    return `M${n(a, r1, aci + k)} A${r1},${r1} 0 1 1 ${n(a, r1, aci - k)} L${n(b, r2, aci - k)} A${r2},${r2} 0 0 1 ${n(b, r2, aci + k)}Z`;
  }
  const ileri = (p, aci, boy) => [p[0] + Math.sin(aci) * boy, p[1] + Math.cos(aci) * boy];
  function Figur(svg) {
    const arka = yap('g', { class: 'arka' }, svg), on = yap('g', { class: 'on' }, svg), nokta = yap('g', { class: 'eklemler' }, svg);
    const P = (g) => yap('path', {}, g);
    const uz = { sag: {}, sol: {} };
    for (const [y, g] of [['sol', arka], ['sag', on]]) for (const k of ['uyluk', 'baldir', 'ayak']) uz[y][k] = P(g);
    for (const k of ['ust', 'alt', 'el']) uz.sol[k] = P(arka);
    const govdeP = P(on), boyunP = P(on), kafa = P(on), omurgaP = yap('g', { class: 'ic-omurga' }, on);
    const omurlar = Array.from({ length: 16 }, () => yap('rect', { x: -7, y: -5.5, width: 14, height: 11, rx: 3 }, omurgaP));
    const kolG = yap('g', { class: 'kol' }, svg); for (const k of ['ust', 'alt', 'el']) uz.sag[k] = P(kolG);
    svg.appendChild(nokta);
    const eklem = {};
    ['ayak-ayak-bilegi', 'diz', 'kalca', 'bel', 'sirt', 'el-bilegi', 'dirsek', 'omuz'].forEach(k => { const g = yap('g', { class: 'eklem', 'data-eklem': k }, nokta); yap('circle', { r: 22, class: 'hale' }, g); yap('circle', { r: 8, class: 'cekirdek' }, g); eklem[k] = g; });
    this.eklem = eklem;
    this.ciz = f => {
      const bacak = y => { const q = f + (y === 'sag' ? 0 : .5); return { k: oku(KALCA, q), d: oku(DIZ, q), a: oku(AYAK, q) }; };
      const kur = b => { const diz = ileri([0, 0], b.k, 172), bilek = ileri(diz, b.k - b.d, 164); const yon = b.k - b.d + b.a; const burun = [bilek[0] + Math.cos(yon) * 62 + Math.sin(yon) * 22, bilek[1] - Math.sin(yon) * 62 + Math.cos(yon) * 22], topuk = [bilek[0] - Math.cos(yon) * 14 + Math.sin(yon) * 20, bilek[1] + Math.sin(yon) * 14 + Math.cos(yon) * 20]; return { diz, bilek, burun, topuk }; };
      const S = kur(bacak('sag')), L = kur(bacak('sol'));
      const zemin = Math.max(S.burun[1], S.topuk[1], L.burun[1], L.topuk[1]) + 11, dy = 360 - zemin; // ayak yere bassın
      const kay = p => [p[0], p[1] + dy];
      const kalca = [0, dy], egik = .045, bel = ileri(kalca, Math.PI - egik + .05, 74), gogus = ileri(bel, Math.PI - egik - .1, 120), omuz = ileri(bel, Math.PI - egik - .02, 142), boyun = ileri(omuz, Math.PI - .16, 44), kafaM = ileri(boyun, Math.PI - .34, 44);
      for (const [y, B] of [['sag', S], ['sol', L]]) {
        uz[y].uyluk.setAttribute('d', uzuv(kalca, kay(B.diz), 39, 25)); uz[y].baldir.setAttribute('d', uzuv(kay(B.diz), kay(B.bilek), 25, 13));
        const [t, u, b] = [kay(B.topuk), kay(B.burun), kay(B.bilek)]; uz[y].ayak.setAttribute('d', uzuv(t, u, 12, 9) + uzuv(b, t, 13, 12) + uzuv(b, u, 13, 9));
        const salinim = -oku(KALCA, f + (y === 'sag' ? 0 : .5)) * .85 + .12, dirsek = ileri(omuz, salinim, 108), bk = salinim + .32 + Math.max(0, salinim) * .7, bilekEl = ileri(dirsek, bk, 96), el = ileri(bilekEl, bk + .1, 26);
        uz[y].ust.setAttribute('d', uzuv(omuz, dirsek, 24, 16)); uz[y].alt.setAttribute('d', uzuv(dirsek, bilekEl, 16, 10)); uz[y].el.setAttribute('d', uzuv(bilekEl, el, 11, 9));
        if (y === 'sag') { this.yer = { 'ayak-ayak-bilegi': b, diz: kay(B.diz), dirsek, 'el-bilegi': bilekEl }; }
      }
      govdeP.setAttribute('d', uzuv(kalca, bel, 43, 37) + uzuv(bel, gogus, 37, 52) + uzuv(gogus, omuz, 52, 34));
      boyunP.setAttribute('d', uzuv(omuz, boyun, 22, 17));
      kafa.setAttribute('d', `M${kafaM[0] - 34},${kafaM[1]} a36,40 0 1 1 72,-4 l6,14 l-8,3 l-2,18 q-4,9 -20,7 l-12,2 q-32,-4 -36,-40Z`);
      const sirtYol = [[kalca[0] - 18, kalca[1] - 10], [bel[0] - 14, bel[1]], [gogus[0] - 34, gogus[1] + 14], [omuz[0] - 12, omuz[1] - 14], [boyun[0] - 4, boyun[1] - 2]];
      // Omurları eğri boyunca eşit aralıkla diz
      const egri = []; for (let k = 0; k < 4; k++) { const p0 = sirtYol[Math.max(0, k - 1)], p1 = sirtYol[k], p2 = sirtYol[k + 1], p3 = sirtYol[Math.min(4, k + 2)]; for (let j = 0; j < 12; j++) { const m = j / 12, e = q => .5 * (2 * p1[q] + (p2[q] - p0[q]) * m + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * m * m + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * m * m * m); egri.push([e(0), e(1)]); } } egri.push(sirtYol[4]);
      const boy = [0]; for (let k = 1; k < egri.length; k++) boy.push(boy[k - 1] + Math.hypot(egri[k][0] - egri[k - 1][0], egri[k][1] - egri[k - 1][1]));
      omurlar.forEach((r, i) => { const h = boy[boy.length - 1] * (i + .3) / omurlar.length; let k = 1; while (k < egri.length - 1 && boy[k] < h) k++; const a = egri[k - 1], b = egri[k], m = (h - boy[k - 1]) / (boy[k] - boy[k - 1] || 1), x = a[0] + (b[0] - a[0]) * m, y = a[1] + (b[1] - a[1]) * m, ac = Math.atan2(b[0] - a[0], a[1] - b[1]) * 57.3; r.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ac.toFixed(1)}) scale(${(1.3 - i * .045).toFixed(2)})`); });
      Object.assign(this.yer, { kalca, bel: [bel[0] - 12, bel[1] + 8], sirt: [gogus[0] - 33, gogus[1] + 10], omuz });
      for (const k in eklem) eklem[k].setAttribute('transform', `translate(${this.yer[k][0].toFixed(1)} ${this.yer[k][1].toFixed(1)})`);
    };
    this.sec = k => { for (const j in eklem) eklem[j].classList.toggle('secili', j === k); };
    this.ciz(.04);
  }
  document.querySelectorAll('svg[data-figur]').forEach(svg => {
    const f = new Figur(svg); svg._figur = f;
    const alan = svg.closest('[data-figur-alan]') || svg.parentElement;
    const baglar = [...alan.querySelectorAll('[data-eklem-sec]')];
    let dur = null;
    const sec = k => { dur = k; f.sec(k); baglar.forEach(b => b.classList.toggle('secili', b.dataset.eklemSec === k)); alan.dispatchEvent(new CustomEvent('eklem', { detail: k })); };
    baglar.forEach(b => { b.addEventListener('pointerenter', () => sec(b.dataset.eklemSec)); b.addEventListener('focus', () => sec(b.dataset.eklemSec)); });
    for (const k in f.eklem) { f.eklem[k].addEventListener('pointerenter', () => sec(k)); f.eklem[k].addEventListener('click', () => { const b = baglar.find(x => x.dataset.eklemSec === k); if (b) b.click(); }); }
    if (svg.dataset.secili) sec(svg.dataset.secili);
    if (azHareket) return;
    let faz = .04, son = scrollY, hiz = 0, gorunur = false;
    const kare = () => { if (!gorunur) return; const v = scrollY - son; son = scrollY; hiz += (v - hiz) * .12; if (Math.abs(hiz) > .02) { faz += hiz / 1150; f.ciz(faz); } requestAnimationFrame(kare); };
    new IntersectionObserver(g => { const y = g[0].isIntersecting; if (y && !gorunur) { gorunur = true; son = scrollY; requestAnimationFrame(kare); } gorunur = y; }).observe(svg);
  });
})();
