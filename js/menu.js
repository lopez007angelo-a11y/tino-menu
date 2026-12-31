// Menú público de Panadería Tino (estilo app de pedidos)
{
  const S = window.TinoStore, cfg = S.cfg, esc = S.esc, $ = id => document.getElementById(id);
  const CART_KEY = 'tino-pedido-v1', CAT_KEY = 'tino-cat';
  let data = { categorias: [], productos: [], ajustes: {} }, cart = {}, query = '', cat = '', detId = null, detN = 1;

  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}') || {}; cat = sessionStorage.getItem(CAT_KEY) || ''; } catch { cart = {}; }
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { } };
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const waBase = 'https://wa.me/' + String(cfg.whatsapp || '').replace(/\D/g, '');

  // Íconos por categoría (las nuevas toman uno según su nombre)
  const ICON = [[/venez/, 'venez'], [/jamon/, 'jamon'], [/pan|hornead/, 'pan'], [/paste|torta|dulce|postre/, 'torta'], [/cafe/, 'cafe'], [/rapida|comida|combo|hambur/, 'burger'], [/bebida|jugo|refresco/, 'bebida'], [/snack|golosina/, 'snack'], [/despensa|viveres|tienda/, 'canasta']];
  const iconOf = c => { const n = norm(c.id + ' ' + c.nombre); return (ICON.find(([r]) => r.test(n)) || [0, 'pan'])[1]; };
  const ico = name => `<svg class="i"><use href="#i-${name}"/></svg>`;

  const h = new Date().getHours();
  $('hola').textContent = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
  $('delivery').href = waBase + '?text=' + encodeURIComponent('Hola Tino, quiero hacer un pedido');
  $('delivery').target = '_blank'; $('delivery').rel = 'noopener';
  $('telPie').textContent = cfg.telefonoVisible; $('telHoja').textContent = cfg.telefonoVisible;
  if (!S.live) $('demo').classList.remove('hide');

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Tino con la bandeja ----
  const FRASES = ['¡Recién horneado!', '¡Prueba los cachitos!', '¿Un cafecito?', '¡Buen provecho!'];
  let fi = 0, bt;
  function decir() {
    const b = $('burbuja'); b.textContent = FRASES[fi++ % FRASES.length]; b.classList.add('on');
    clearTimeout(bt); bt = setTimeout(() => b.classList.remove('on'), 2000);
  }
  $('tino').addEventListener('click', () => {
    decir();
    if (quieto) return;
    document.querySelectorAll('#tino .pan').forEach((p, i) => p.animate([
      { transform: 'none' }, { transform: 'translateY(-22px) rotate(-8deg)', offset: .4 }, { transform: 'scale(1.1, .86)', offset: .75 }, { transform: 'none' }
    ], { duration: 620, delay: i * 70, easing: 'ease-out' }));
  });
  setTimeout(decir, quieto ? 300 : 2300);

  let tt;
  function toast(m) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 1800); }

  const cats = () => data.categorias.filter(c => c.visible && data.productos.some(p => p.visible && p.categoria === c.id));
  const byId = id => data.productos.find(p => p.id === id);
  const catOf = p => data.categorias.find(c => c.id === p.categoria);

  // ---- piezas ----
  function control(p, largo) {
    if (!p.disponible) return '<span class="consultar">Agotado</span>';
    const n = cart[p.id] || 0;
    return n ? `<span class="paso"><button type="button" data-menos="${esc(p.id)}" aria-label="Uno menos de ${esc(p.nombre)}">−</button><span>${n}</span><button type="button" class="mas" data-add="${esc(p.id)}" aria-label="Uno más de ${esc(p.nombre)}">+</button></span>`
      : `<button type="button" class="agregar${p.precio === null ? '' : ' solo'}" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)}">${p.precio === null || largo ? '+ Agregar' : '+'}</button>`;
  }
  const precio = p => p.precio === null ? '' : `<span class="precio">${esc(S.money(p.precio))}</span>`;

  function card(p) {
    return `<article class="card" data-ver="${esc(p.id)}">
      ${p.disponible ? '' : '<span class="agotado">Agotado</span>'}
      <div class="foto"><img src="${esc(S.safeSrc(p.foto))}" alt="${esc(p.nombre)}" loading="lazy"></div>
      <h4>${esc(p.nombre)}</h4>
      ${p.descripcion || p.grupo ? `<p class="sub">${esc(p.descripcion || p.grupo)}</p>` : ''}
      <div class="pie">${precio(p) || '<span></span>'}<span data-ctl="${esc(p.id)}">${control(p)}</span></div>
    </article>`;
  }
  function fila(p, icon) {
    const src = S.safeSrc(p.foto);
    return `<li class="${p.disponible ? '' : 'no'}" data-ver="${esc(p.id)}">
      <span class="ic">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ico(icon)}</span>
      <span class="tx"><span class="tl"><b>${esc(p.nombre)}</b>${p.precio !== null ? `<i class="pts" aria-hidden="true"></i>${precio(p)}` : ''}</span>${p.descripcion ? `<span>${esc(p.descripcion)}</span>` : ''}</span>
      <span data-ctl="${esc(p.id)}">${control(p)}</span></li>`;
  }

  function seccion(c, items, resumen) {
    const icon = iconOf(c);
    const fotos = items.filter(p => S.safeSrc(p.foto));
    let resto = items.filter(p => !fotos.includes(p));
    const total = resto.length;
    if (resumen && fotos.length) resto = resto.slice(0, 0);
    else if (resumen) resto = resto.slice(0, 4);
    const grupos = [...new Set(resto.map(p => p.grupo))];
    const mas = resumen && (total > resto.length);
    return `<section class="sec" id="s-${esc(c.id)}">
      <div class="sec-t"><div><h3>${esc(c.nombre)}</h3>${c.nota ? `<span class="nota">${esc(c.nota)}</span>` : ''}</div>
        ${mas ? `<button type="button" data-cat="${esc(c.id)}">Ver todo (${items.length})</button>` : ''}</div>
      ${fotos.length ? `<div class="grid">${fotos.map(card).join('')}</div>` : ''}
      ${grupos.map(g => `${g && !resumen && grupos.length > 1 ? `<div class="grupo">${esc(g)}</div>` : ''}<ul class="filas"${fotos.length || (g && !resumen && grupos.length > 1) ? ' style="margin-top:12px"' : ''}>${resto.filter(p => p.grupo === g).map(p => fila(p, icon)).join('')}</ul>`).join('')}
    </section>`;
  }

  // ---- Página principal: temporada + panes principales + accesos a cada categoría ----
  function bloque(id, titulo, nota, items, extra = '') {
    if (!items.length) return '';
    const fotos = items.filter(p => S.safeSrc(p.foto)), resto = items.filter(p => !fotos.includes(p));
    return `<section class="sec ${extra}" id="${id}">
      <div class="sec-t"><div>${extra ? '<span class="sello-t">De temporada</span>' : ''}<h3>${esc(titulo)}</h3>${nota ? `<span class="nota">${esc(nota)}</span>` : ''}</div></div>
      ${fotos.length ? `<div class="grid">${fotos.map(card).join('')}</div>` : ''}
      ${resto.length ? `<ul class="filas"${fotos.length ? ' style="margin-top:12px"' : ''}>${resto.map(p => fila(p, iconOf(catOf(p) || {}))).join('')}</ul>` : ''}
    </section>`;
  }
  function inicio(cs) {
    const ok = p => p && p.visible && cs.some(c => c.id === p.categoria);
    const t = data.ajustes.temporada;
    const temp = t.visible ? t.ids.map(byId).filter(ok) : [];
    const prin = data.productos.filter(p => ok(p) && p.destacado && !temp.includes(p));
    const tiles = cs.map(c => {
      const items = data.productos.filter(p => p.visible && p.categoria === c.id), f = items.find(p => S.safeSrc(p.foto));
      return `<button type="button" class="tile" data-cat="${esc(c.id)}">
        <span class="tf">${f ? `<img src="${esc(S.safeSrc(f.foto))}" alt="" loading="lazy">` : ico(iconOf(c))}</span>
        <b>${esc(c.nombre)}</b><span>${items.length} ${items.length === 1 ? 'producto' : 'productos'}</span></button>`;
    }).join('');
    return bloque('s-temporada', t.titulo || 'De temporada', t.nota, temp, 'temporada')
      + bloque('s-principales', 'Los panes de la casa', 'Los que más salen del horno', prin)
      + `<section class="sec" id="s-explora"><div class="sec-t"><div><h3>Explora el menú</h3><span class="nota">Toca una categoría para verla completa</span></div></div><div class="tiles">${tiles}</div></section>`;
  }

  // ---- Productos estrella por capas (como en los afiches de Tino) ----
  // capas: [desde, hasta, etiqueta, lado] en píxeles de la imagen recortada (img/capas/<img>-N.webp)
  const ESTRELLAS = [
    { nombre: 'Hamburguesa triple', pre: 'Nuestra', titulo: 'Hamburguesa', post: 'triple', img: 'burger', w: 420, h: 1105, ancho: 46, k: .42,
      capas: [[0, 131], [131, 232, 'Cebolla caramelizada', 'L'], [232, 392, 'Tomate y lechuga', 'R'], [392, 505, 'Queso cheddar y carne', 'L'], [505, 619, 'Pollo', 'R'], [619, 715, 'Jamón', 'L'], [715, 819, 'Huevo frito', 'R'], [819, 941, 'Chuleta', 'L'], [941, 1105, 'Salsas', 'R']] },
    { nombre: 'Club house', pre: 'Nuestro', titulo: 'Club house', post: 'completo', img: 'club', w: 600, h: 952, ancho: 58, k: .36,
      capas: [[0, 72], [72, 143, 'Jamón y queso', 'L'], [143, 239, 'Tomate y lechuga', 'R'], [239, 334], [334, 430, 'Pollo a la plancha y salsas', 'R'], [430, 525, 'Huevo frito', 'L'], [525, 605], [605, 780, 'Jamón, queso y salsas', 'R'], [780, 952, 'Papas fritas', 'L']] },
  ];
  const PAD_CAPA = 16; // px de borde suave en img/capas/*.webp
  let est = 0, estKey = '', estVisto = false, estT = [];
  {
    const pts = []; for (let i = 0; i <= 28; i++) pts.push(`${(100 - i * 100 / 28).toFixed(2)}% calc(100% - ${(i % 2 ? 6 + Math.random() * 10 : Math.random() * 5).toFixed(1)}px)`);
    document.documentElement.style.setProperty('--rasgado', `polygon(0 0, 100% 0, ${pts.join(', ')})`);
  }
  const estrellas = () => ESTRELLAS.map(e => ({ e, p: data.productos.find(p => p.visible && norm(p.nombre) === norm(e.nombre)) }))
    .filter(x => x.p && cats().some(c => c.id === x.p.categoria) && (!cat || x.p.categoria === cat));

  function renderEstrella(mostrar) {
    const box = $('estrella'), lista = mostrar ? estrellas() : [];
    box.classList.toggle('hide', !lista.length);
    if (!lista.length) { estKey = ''; return; }
    if (est >= lista.length) est = 0;
    const { e, p } = lista[est], c = catOf(p), n = e.capas.length;
    const key = JSON.stringify([est, lista.map(x => x.p.nombre), p.precio, p.descripcion, p.disponible, c?.nota]);
    if (key === estKey) return;
    estKey = key;
    let k = 0;
    box.style.setProperty('--ancho', e.ancho + '%');
    box.innerHTML = `<div class="est-papel"><span class="pre">${e.pre}</span><h2>${esc(e.titulo)}</h2><span class="post">${e.post}</span></div>
      ${lista.length > 1 ? `<div class="est-tabs" role="tablist" aria-label="Productos estrella">${lista.map((x, i) => `<button type="button" data-est="${i}" class="${i === est ? 'on' : ''}" role="tab" aria-selected="${i === est}">${esc(x.p.nombre)}</button>`).join('')}</div>` : ''}
      <div class="escena" id="escena" role="img" aria-label="${esc(p.nombre)} por capas: ${esc(e.capas.filter(x => x[2]).map(x => x[2]).join(', '))}">
        <div class="pila oculto armado" id="pila" style="aspect-ratio:${e.w}/${e.h}">${e.capas.map(([y0, y1], i) => {
          // Cada imagen trae PAD_CAPA px extra arriba y abajo que se desvanecen: así no se ve una línea en el corte cuando las capas flotan.
          const t0 = y0 - PAD_CAPA, alto = y1 - y0 + 2 * PAD_CAPA;
          const centro = (y0 + y1) / 2 / e.h, arm = ((.5 - centro) * e.k * e.h / alto * 100).toFixed(1);
          return `<div class="capa" style="top:${(t0 / e.h * 100).toFixed(3)}%;height:${(alto / e.h * 100).toFixed(3)}%;z-index:${n - i};--arm:${arm}%;--dd:${(n - 1 - i) * 110}ms;--fd:${(i * -.42).toFixed(2)}s"><img src="img/capas/${e.img}-${i + 1}.webp?v=2" alt=""></div>`;
        }).join('')}</div>
        ${e.capas.map(([y0, y1, t, lado]) => t ? `<div class="etq ${lado}" style="top:${((y0 + y1) / 2 / e.h * 100).toFixed(2)}%;--ed:${k++ * 140}ms"><span>${esc(t)}</span><svg viewBox="0 0 40 18" aria-hidden="true"><path d="M2 3c12-1 25 2 34 11M36 14l-8-1.5M36 14l-1.5-8"/></svg></div>` : '').join('')}
      </div>
      <div class="est-pie">${c?.nota ? `<span class="nota">${esc(c.nota)}</span>` : ''}${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ''}
        <div class="est-fila">${precio(p) || '<span></span>'}<div class="est-btns"><button type="button" class="est-armar" id="estArmar">Ver armada</button><span data-ctl="${esc(p.id)}" data-largo>${control(p, true)}</span></div></div>
      </div>`;
    if (estVisto || quieto) animarEstrella();
  }
  function animarEstrella() {
    estT.forEach(clearTimeout); estT = [];
    const pila = $('pila'), escena = $('escena'); if (!pila) return;
    const n = pila.children.length;
    if (quieto) { pila.classList.remove('oculto', 'armado'); escena.classList.add('etiquetas'); return; }
    pila.className = 'pila oculto armado'; escena.classList.remove('etiquetas');
    void pila.offsetWidth;
    pila.classList.add('cae'); pila.classList.remove('oculto');
    estT.push(setTimeout(() => pila.classList.remove('cae', 'armado'), n * 110 + 850));
    estT.push(setTimeout(() => { escena.classList.add('etiquetas'); pila.classList.add('listo'); }, n * 110 + 1350));
    const b = $('estArmar'); if (b) b.textContent = 'Ver armada';
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { if (es[0].isIntersecting && !estVisto) { estVisto = true; animarEstrella(); } }, { threshold: .3 }).observe($('estrella'));
  } else estVisto = true;

  // ---- Aparición de productos al hacer scroll ----
  const io = !quieto && 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el); el.classList.add('vis');
    setTimeout(() => el.classList.remove('rv', 'vis'), 1300);
  }), { rootMargin: '0px 0px -6% 0px' }) : null;
  function revelar(root) {
    if (!io) return;
    let i = 0;
    root.querySelectorAll('.card, .filas li, .sec-t').forEach(el => { el.classList.add('rv'); el.style.setProperty('--d', (i++ % 4) * 70 + 'ms'); io.observe(el); });
  }

  // ---- Producto que vuela al pedido ----
  function rebote() {
    if (quieto) return;
    $('barra').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    $('bN').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
  }
  function volar(p, r) {
    if (quieto || !r.width) return rebote();
    const bar = $('bN').getBoundingClientRect(), d = document.createElement('div'), src = S.safeSrc(p.foto);
    d.className = 'vuela';
    if (src) d.style.backgroundImage = `url("${src.replace(/["\\\n]/g, '')}")`;
    const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, dx = bar.left + bar.width / 2 - x0, dy = bar.top + bar.height / 2 - y0;
    d.style.left = x0 + 'px'; d.style.top = y0 + 'px';
    document.body.appendChild(d);
    d.animate([
      { transform: 'translate(0, 0) scale(.4)', opacity: .7 },
      { transform: `translate(${dx * .45}px, ${Math.min(dy * .45, 0) - 90}px) scale(1.15)`, opacity: 1, offset: .45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: .9 }
    ], { duration: 720, easing: 'cubic-bezier(.45, 0, .55, 1)' }).onfinish = () => { d.remove(); rebote(); };
  }

  function render() {
    const cs = cats();
    if (cat && !cs.some(c => c.id === cat)) cat = '';
    $('chips').innerHTML = [`<button type="button" class="chip${cat ? '' : ' on'}" data-cat="" role="tab" aria-selected="${!cat}"><span class="ic">${ico('todo')}</span>Todo</button>`]
      .concat(cs.map(c => `<button type="button" class="chip${cat === c.id ? ' on' : ''}" data-cat="${esc(c.id)}" role="tab" aria-selected="${cat === c.id}"><span class="ic">${ico(iconOf(c))}</span>${esc(c.nombre)}</button>`))
      .concat(data.ajustes.horarios?.length ? [`<button type="button" class="chip ir" data-ir="horarios">Horarios</button>`] : [])
      .concat([`<button type="button" class="chip ir" data-ir="contacto">Contacto</button>`]).join('');

    // Banner: primer producto de temporada con foto; si no hay, el primer pan principal con foto
    const enMenu = p => p && p.visible && S.safeSrc(p.foto) && cs.some(c => c.id === p.categoria);
    const tmp = data.ajustes.temporada;
    const top = (tmp.visible ? tmp.ids.map(byId).find(enMenu) : null) || cs.flatMap(c => data.productos.filter(p => p.categoria === c.id && p.destacado && enMenu(p)))[0];
    $('oferta').classList.toggle('hide', !top || !!query || !!cat);
    if (top) {
      $('oferta').dataset.ver = top.id;
      const esTemp = tmp.visible && tmp.ids.includes(top.id);
      $('oferta').innerHTML = `<div><span class="et">${esc(esTemp ? (tmp.titulo || 'De temporada') : (catOf(top)?.nota || 'Recién horneado'))}</span><h2>${esc(top.nombre)}</h2>
        <p>${top.precio !== null ? 'Desde ' + esc(S.money(top.precio)) : 'Recién horneado en Tino'}</p><span class="ver">Pedir ahora</span></div>
        <span class="ofoto"><img src="${esc(S.safeSrc(top.foto))}" alt="${esc(top.nombre)}"></span><span class="mano">¡del horno!</span>`;
    }

    const q = norm(query.trim());
    if (q) {
      const hits = data.productos.filter(p => p.visible && cs.some(c => c.id === p.categoria) && norm(p.nombre + ' ' + p.descripcion + ' ' + p.grupo).includes(q));
      renderEstrella(false); renderCombo(false); renderFavorito(false);
      $('menu').innerHTML = hits.length ? cs.map(c => ({ c, items: hits.filter(p => p.categoria === c.id) })).filter(x => x.items.length).map(x => seccion(x.c, x.items, false)).join('')
        : `<p class="vacio">No encontramos “${esc(query)}”. Prueba con otra palabra.</p>`;
      revelar($('menu'));
      return;
    }
    const lista = cat ? cs.filter(c => c.id === cat) : cs;
    renderEstrella(true); renderCombo(!cat); renderFavorito(!cat);
    $('menu').innerHTML = (cat ? lista.map(c => seccion(c, data.productos.filter(p => p.visible && p.categoria === c.id), false)).join('') : inicio(cs)) || '<p class="vacio">El menú está vacío por ahora.</p>';
    revelar($('menu'));
    espiar();
  }

  // ---- Combo del día, favorito, horarios y contacto (se editan en el panel → Datos del local) ----
  const COMBO_ID = 'combo-del-dia';
  function renderCombo(mostrar) {
    const p = byId(COMBO_ID), cb = data.ajustes.combo, box = $('combo');
    const ok = mostrar && p && cb.visible && cb.items.length;
    box.classList.toggle('hide', !ok);
    if (!ok) return;
    box.innerHTML = `<div class="combo-cab"><div><span class="et">Combo del día</span><h3>${esc(cb.titulo || 'Combo del día')}</h3></div><img class="chef-mini" src="img/chef.png" alt=""></div>
      <ul>${cb.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="combo-pie">${p.precio !== null ? precio(p) : '<span class="consultar">Precio por confirmar</span>'}<span data-ctl="${esc(p.id)}" data-largo>${control(p, true)}</span></div>`;
  }
  function renderFavorito(mostrar) {
    const p = data.productos.find(x => x.id === data.ajustes.favorito && x.visible), box = $('favorito');
    const src = p && S.safeSrc(p.foto), ok = mostrar && p && src && cats().some(c => c.id === p.categoria);
    box.classList.toggle('hide', !ok);
    if (!ok) return;
    box.dataset.ver = p.id;
    box.innerHTML = `<div class="mancha"><img src="${esc(src)}" alt="${esc(p.nombre)}" loading="lazy"><span class="sello">★ Hecho en casa</span></div>
      <div class="fav-tx"><span class="et">El favorito de la casa</span><h2>${esc(p.nombre)}</h2>${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : `<p>${esc(catOf(p)?.nota || 'Recién horneado en Tino.')}</p>`}
        <div class="fila-f">${precio(p)}<span data-ctl="${esc(p.id)}" data-largo>${control(p, true)}</span></div></div>`;
  }
  function renderLocal() {
    const a = data.ajustes;
    $('horarios').classList.toggle('hide', !a.horarios.length);
    $('horGrid').innerHTML = a.horarios.map(h => `<div class="hor"><span>${esc(h.dias)}</span><b>${esc(h.horas)}</b></div>`).join('');
    $('pDir').classList.toggle('hide', !a.direccion);
    $('pDirA').textContent = a.direccion;
    $('pDirA').href = a.mapa || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a.direccion);
    $('pIg').classList.toggle('hide', !a.instagram);
    $('pIgA').textContent = '@' + a.instagram;
    $('pIgA').href = 'https://www.instagram.com/' + encodeURIComponent(a.instagram) + '/';
  }

  // ---- Menú fijo: marca la sección que estás viendo ----
  const stickyH = () => $('chips').getBoundingClientRect().height;
  function irA(el) { if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - stickyH() - 10, behavior: quieto ? 'auto' : 'smooth' }); }
  let spyRaf = 0, chipOn = null;
  function espiar() {
    cancelAnimationFrame(spyRaf);
    spyRaf = requestAnimationFrame(() => {
      const ch = $('chips'), lim = ch.getBoundingClientRect().bottom + 70;
      ch.classList.toggle('pegado', ch.getBoundingClientRect().top <= 1 && scrollY > 200);
      if (query) return;
      let act = cat ? `[data-cat="${CSS.escape(cat)}"]` : '[data-cat=""]';
      for (const el of [$('horarios'), $('contacto')]) if (el && !el.classList.contains('hide') && el.getBoundingClientRect().top < lim) act = `[data-ir="${el.id}"]`;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && $('contacto')) act = '[data-ir="contacto"]';
      const b = ch.querySelector(act);
      if (!b || b === chipOn && b.classList.contains('on')) return;
      ch.querySelectorAll('.chip.on').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-selected', 'true'); chipOn = b;
      ch.scrollLeft = b.offsetLeft - ch.clientWidth / 2 + b.offsetWidth / 2;
    });
  }
  addEventListener('scroll', espiar, { passive: true });

  function refreshControls() {
    document.querySelectorAll('[data-ctl]').forEach(el => { const p = byId(el.dataset.ctl); if (p) el.innerHTML = control(p, el.hasAttribute('data-largo')); });
  }

  // ---- pedido ----
  const lines = () => Object.entries(cart).map(([id, n]) => ({ p: byId(id), n })).filter(x => x.p && x.n > 0);
  function updateCart() {
    for (const id of Object.keys(cart)) if (!byId(id) || cart[id] <= 0) delete cart[id];
    saveCart();
    const ls = lines(), count = ls.reduce((a, x) => a + x.n, 0);
    const total = ls.reduce((a, x) => a + (x.p.precio || 0) * x.n, 0), sinPrecio = ls.some(x => x.p.precio === null);
    $('barra').classList.toggle('hide', !count);
    $('bN').textContent = count;
    $('bT').innerHTML = `<b>${total ? esc(S.money(total)) : 'Por confirmar'}</b>${sinPrecio && total ? '+ productos por confirmar' : count === 1 ? '1 producto' : count + ' productos'}`;
    $('items').innerHTML = ls.map(({ p, n }) => {
      const src = S.safeSrc(p.foto), c = catOf(p);
      return `<li><span class="ic">${src ? `<img src="${esc(src)}" alt="">` : ico(c ? iconOf(c) : 'pan')}</span>
        <span class="tx"><b>${esc(p.nombre)}</b>${p.precio !== null ? esc(S.money(p.precio)) + ' c/u' : 'Precio por confirmar'}</span>
        <span class="paso"><button type="button" data-menos="${esc(p.id)}" aria-label="Uno menos">−</button><span>${n}</span><button type="button" class="mas" data-add="${esc(p.id)}" aria-label="Uno más">+</button></span></li>`;
    }).join('');
    $('cProd').textContent = count;
    $('cTot').textContent = (S.money(total) || '$0.00') + (sinPrecio ? ' +' : '');
    $('aviso').classList.toggle('hide', !sinPrecio);
    refreshControls(); buildLink();
    if (!count && $('dPed').open) $('dPed').close();
  }
  function buildLink() {
    const ls = lines(), entrega = document.querySelector('[name=entrega]:checked').value;
    const total = ls.reduce((a, x) => a + (x.p.precio || 0) * x.n, 0), sinPrecio = ls.some(x => x.p.precio === null);
    let t = 'Hola Tino, quiero hacer este pedido:\n\n' + ls.map(({ p, n }) => `• ${n} x ${p.nombre}${p.precio !== null ? ' (' + S.money(p.precio * n) + ')' : ''}`).join('\n');
    t += `\n\nTotal: ${S.money(total) || '$0.00'}${sinPrecio ? ' + productos por confirmar' : ''}`;
    if ($('nombre').value.trim()) t += `\nNombre: ${$('nombre').value.trim()}`;
    t += `\nEntrega: ${entrega}`;
    if (entrega === 'Domicilio' && $('direccion').value.trim()) t += `\nDirección: ${$('direccion').value.trim()}`;
    if ($('nota').value.trim()) t += `\nNota: ${$('nota').value.trim()}`;
    $('enviar').href = waBase + '?text=' + encodeURIComponent(t);
    $('dirL').classList.toggle('hide', entrega !== 'Domicilio');
  }

  // ---- detalle ----
  function abrirDetalle(id) {
    const p = byId(id); if (!p) return;
    detId = id; detN = 1;
    const src = S.safeSrc(p.foto), c = catOf(p);
    $('detFoto').innerHTML = src ? `<img src="${esc(src)}" alt="${esc(p.nombre)}">` : ico(c ? iconOf(c) : 'pan');
    $('detTag').innerHTML = `${ico(c ? iconOf(c) : 'pan')}${esc(c ? c.nombre : '')}${p.grupo ? ' · ' + esc(p.grupo) : ''}`;
    $('detN').textContent = p.nombre;
    $('detP').textContent = p.precio !== null ? S.money(p.precio) : 'Precio por confirmar';
    $('detP').style.fontSize = p.precio !== null ? '' : '15px';
    $('detD').textContent = p.descripcion || (c?.nota ? c.nota + '.' : '');
    const otros = data.productos.filter(x => x.visible && x.categoria === p.categoria && x.id !== p.id)
      .sort((a, b) => !!S.safeSrc(b.foto) - !!S.safeSrc(a.foto)).slice(0, 4);
    $('detOtros').innerHTML = otros.length && c ? `<h3>También en ${esc(c.nombre)}</h3><ul>${otros.map(x => {
      const s = S.safeSrc(x.foto);
      return `<li data-ver="${esc(x.id)}"><span class="mini">${s ? `<img src="${esc(s)}" alt="" loading="lazy">` : ico(iconOf(c))}</span><b>${esc(x.nombre)}</b>${precio(x)}</li>`;
    }).join('')}</ul>` : '';
    pintarDet();
    $('dDet').scrollTop = 0;
    if (!$('dDet').open) $('dDet').showModal();
  }
  function pintarDet() {
    const p = byId(detId); if (!p) return;
    $('detC').textContent = detN;
    $('detAdd').disabled = !p.disponible;
    $('detAdd').textContent = !p.disponible ? 'Agotado por hoy' : `Agregar ${detN} al pedido${p.precio !== null ? ' · ' + S.money(p.precio * detN) : ''}`;
  }
  $('detMenos').addEventListener('click', () => { detN = Math.max(1, detN - 1); pintarDet(); });
  $('detMas').addEventListener('click', () => { detN = Math.min(99, detN + 1); pintarDet(); });
  // El panel del producto sale por un lado y se va por el mismo lado
  function cerrarDet() {
    const d = $('dDet'); if (!d.open || d.classList.contains('saliendo')) return;
    if (quieto) { d.close(); return; }
    d.classList.add('saliendo');
    setTimeout(() => { d.classList.remove('saliendo'); d.close(); }, 210);
  }
  $('dDet').addEventListener('cancel', e => { e.preventDefault(); cerrarDet(); });
  $('dDet').addEventListener('click', e => { if (e.target === $('dDet') || e.target.closest('[data-cerrar]')) cerrarDet(); });
  $('detAdd').addEventListener('click', () => { const p = byId(detId); if (!p || !p.disponible) return; cart[p.id] = (cart[p.id] || 0) + detN; updateCart(); cerrarDet(); toast(`${p.nombre} agregado`); rebote(); });

  // ---- eventos ----
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'), m = e.target.closest('[data-menos]'), c = e.target.closest('[data-cat]'), v = e.target.closest('[data-ver]');
    if (a) {
      const p = byId(a.dataset.add);
      if (p && p.disponible) {
        const r = a.getBoundingClientRect(), nuevo = !cart[p.id];
        cart[p.id] = (cart[p.id] || 0) + 1; updateCart();
        if (!quieto) document.querySelectorAll(`[data-ctl="${CSS.escape(p.id)}"] .paso`).forEach(el => el.classList.add('pop'));
        if (a.closest('dialog')) rebote(); else if (nuevo || a.closest('.estrella')) volar(p, r); else rebote();
      }
      return;
    }
    const t = e.target.closest('[data-est]');
    if (t) { est = +t.dataset.est; estKey = ''; renderEstrella(true); animarEstrella(); return; }
    if (e.target.closest('#estArmar')) {
      const pila = $('pila'), arm = !pila.classList.contains('armado');
      pila.classList.remove('cae'); pila.classList.toggle('armado', arm); $('escena').classList.toggle('etiquetas', !arm);
      e.target.closest('#estArmar').textContent = arm ? 'Ver por capas' : 'Ver armada';
      return;
    }
    if (m) { cart[m.dataset.menos] = (cart[m.dataset.menos] || 0) - 1; updateCart(); return; }
    const ir = e.target.closest('[data-ir]');
    if (ir) { irA($(ir.dataset.ir)); return; }
    if (c) {
      cat = c.dataset.cat; try { sessionStorage.setItem(CAT_KEY, cat); } catch { }
      if (query) { query = ''; $('q').value = ''; $('qx').classList.add('hide'); }
      render(); refreshControls();
      irA($('chips').previousElementSibling);
      return;
    }
    if (v && !e.target.closest('button, a')) abrirDetalle(v.dataset.ver);
    if (v && e.target.closest('#oferta')) abrirDetalle(v.dataset.ver);
  });
  $('barra').addEventListener('click', () => { buildLink(); $('dPed').showModal(); });
  document.querySelectorAll('[data-cerrar]').forEach(b => { if (!b.closest('#dDet')) b.addEventListener('click', () => b.closest('dialog').close()); });
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  $('pedido').addEventListener('input', buildLink);
  $('pedido').addEventListener('submit', e => e.preventDefault());
  $('enviar').addEventListener('click', () => setTimeout(() => toast('Abriendo WhatsApp…'), 100));
  $('vaciar').addEventListener('click', () => { cart = {}; updateCart(); });
  $('q').addEventListener('input', e => { query = e.target.value; $('qx').classList.toggle('hide', !query); render(); });
  $('qx').addEventListener('click', () => { $('q').value = ''; query = ''; $('qx').classList.add('hide'); render(); $('q').focus(); });

  async function refresh() {
    try {
      data = await S.load();
      const tp = data.ajustes.temporada;
      if (!tp.visible) data.productos.forEach(p => { if (tp.ids.includes(p.id)) p.visible = false; });
      const cb = data.ajustes.combo;
      if (cb.visible && cb.items.length) data.productos.push({ id: COMBO_ID, categoria: '', grupo: '', nombre: 'Combo: ' + (cb.titulo || 'del día'), descripcion: cb.items.join(' + '), precio: cb.precio, foto: '', destacado: false, disponible: true, visible: false, orden: 0 });
      renderLocal(); render(); updateCart();
    }
    catch (err) { $('menu').innerHTML = `<p class="vacio">No pudimos cargar el menú (${esc(err.message || err)}). Escríbenos al ${esc(cfg.telefonoVisible)}.</p>`; }
  }
  let rt; S.onChange(() => { clearTimeout(rt); rt = setTimeout(refresh, 400); });
  refresh();
}
