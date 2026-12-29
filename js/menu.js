// Menú público de Panadería Tino
{
  const S = window.TinoStore, cfg = S.cfg, esc = S.esc, $ = id => document.getElementById(id);
  const CART_KEY = 'tino-pedido-v1';
  let data = { categorias: [], productos: [] }, cart = {}, query = '';

  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}') || {}; } catch { cart = {}; }
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { } };
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const waBase = 'https://wa.me/' + String(cfg.whatsapp || '').replace(/\D/g, '');

  ['delivery'].forEach(id => { $(id).href = waBase + '?text=' + encodeURIComponent('Hola Tino, quiero hacer un pedido'); $(id).target = '_blank'; $(id).rel = 'noopener'; $(id).textContent = 'Delivery ' + cfg.telefonoVisible; });
  $('telPie').textContent = cfg.telefonoVisible; $('telHoja').textContent = cfg.telefonoVisible;
  if (!S.live) $('demo').classList.remove('hide');

  function visibles() {
    const cats = data.categorias.filter(c => c.visible);
    const q = norm(query.trim());
    const prods = data.productos.filter(p => p.visible && (!q || norm(p.nombre + ' ' + p.descripcion + ' ' + p.grupo).includes(q)));
    return cats.map(c => ({ c, items: prods.filter(p => p.categoria === c.id) })).filter(x => x.items.length);
  }

  function addBtn(p) {
    const n = cart[p.id] || 0;
    return `<button class="mas${n ? ' tiene' : ''}" data-add="${esc(p.id)}" ${p.disponible ? '' : 'disabled'} aria-label="Agregar ${esc(p.nombre)}">${n ? '×' + n : '+'}</button>`;
  }
  const badge = p => p.disponible ? '' : '<span class="agotado">Agotado</span>';

  function card(p) {
    const src = S.safeSrc(p.foto);
    return `<article class="card">
      <div class="img">${src ? `<img src="${esc(src)}" alt="${esc(p.nombre)}" loading="lazy">` : ''}</div>
      <div class="info">
        <h4>${esc(p.nombre)}${badge(p)}</h4>
        ${p.descripcion ? `<p class="desc">${esc(p.descripcion)}</p>` : ''}
        <div class="pie"><span class="precio">${esc(S.money(p.precio))}</span>${addBtn(p)}</div>
      </div></article>`;
  }
  function row(p) {
    return `<li><div><div class="fila"><span class="n">${esc(p.nombre)}${badge(p)}</span>${p.precio !== null ? `<span class="linea"></span><span class="precio">${esc(S.money(p.precio))}</span>` : ''}</div>
      ${p.descripcion ? `<p class="desc">${esc(p.descripcion)}</p>` : ''}</div>${addBtn(p)}</li>`;
  }

  function render() {
    const secs = visibles();
    $('chips').innerHTML = secs.map(({ c }) => `<a href="#${esc(c.id)}" data-chip="${esc(c.id)}">${esc(c.nombre)}</a>`).join('');
    if (!secs.length) { $('menu').innerHTML = `<p class="vacio">${query ? 'No encontramos “' + esc(query) + '”.' : 'El menú está vacío por ahora.'}</p>`; return; }
    $('menu').innerHTML = secs.map(({ c, items }) => {
      const dest = items.filter(p => p.destacado && S.safeSrc(p.foto));
      const resto = items.filter(p => !dest.includes(p));
      const grupos = [...new Set(resto.map(p => p.grupo))];
      return `<section class="sec${c.id === 'comida-rapida' ? ' oscura' : ''}" id="${esc(c.id)}">
        <h2 class="banda">${esc(c.nombre)}</h2>
        ${c.nota ? `<p class="nota">${esc(c.nota)}</p>` : ''}
        ${dest.length ? `<div class="destacados">${dest.map(card).join('')}</div>` : ''}
        ${grupos.map(g => `${g ? `<h3 class="grupo">${esc(g)}</h3>` : ''}<ul class="lista">${resto.filter(p => p.grupo === g).map(row).join('')}</ul>`).join('')}
      </section>`;
    }).join('');
    spy();
  }

  // Resalta la categoría visible
  let io;
  function spy() {
    io?.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      document.querySelectorAll('[data-chip]').forEach(a => {
        const on = a.dataset.chip === e.target.id; a.classList.toggle('on', on);
        if (on) a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      });
    }), { rootMargin: '-140px 0px -60% 0px' });
    document.querySelectorAll('.sec').forEach(s => io.observe(s));
  }

  // ---- Pedido ----
  const byId = id => data.productos.find(p => p.id === id);
  function cartLines() { return Object.entries(cart).map(([id, n]) => ({ p: byId(id), n })).filter(x => x.p && x.n > 0); }
  function updateCart() {
    for (const id of Object.keys(cart)) if (!byId(id) || cart[id] <= 0) delete cart[id];
    saveCart();
    const lines = cartLines(), count = lines.reduce((a, x) => a + x.n, 0);
    const total = lines.reduce((a, x) => a + (x.p.precio || 0) * x.n, 0), sinPrecio = lines.some(x => x.p.precio === null);
    $('barra').classList.toggle('hide', !count);
    $('cuenta').innerHTML = `${count} producto${count === 1 ? '' : 's'}<small>${total ? esc(S.money(total)) + (sinPrecio ? ' + por confirmar' : '') : 'Total por confirmar'}</small>`;
    $('items').innerHTML = lines.map(({ p, n }) => `<li><div><div class="n">${esc(p.nombre)}</div><div class="sub">${p.precio !== null ? esc(S.money(p.precio)) + ' c/u' : 'Precio por confirmar'}</div></div>
      <div class="cant"><button type="button" data-menos="${esc(p.id)}" aria-label="Quitar uno">−</button><span>${n}</span><button type="button" data-add="${esc(p.id)}" aria-label="Agregar uno">+</button></div></li>`).join('');
    $('total').textContent = S.money(total) || '$0.00';
    $('aviso').classList.toggle('hide', !sinPrecio);
    document.querySelectorAll('[data-add].mas').forEach(b => { const n = cart[b.dataset.add] || 0; b.classList.toggle('tiene', !!n); b.textContent = n ? '×' + n : '+'; });
    buildLink();
    if (!count && $('hoja').open) $('hoja').close();
  }
  function buildLink() {
    const lines = cartLines(), entrega = document.querySelector('[name=entrega]:checked').value;
    const total = lines.reduce((a, x) => a + (x.p.precio || 0) * x.n, 0), sinPrecio = lines.some(x => x.p.precio === null);
    let t = 'Hola Tino, quiero hacer este pedido:\n\n' + lines.map(({ p, n }) => `• ${n} x ${p.nombre}${p.precio !== null ? ' (' + S.money(p.precio * n) + ')' : ''}`).join('\n');
    t += `\n\nTotal: ${S.money(total) || '$0.00'}${sinPrecio ? ' + productos por confirmar' : ''}`;
    if ($('nombre').value.trim()) t += `\nNombre: ${$('nombre').value.trim()}`;
    t += `\nEntrega: ${entrega}`;
    if (entrega === 'Domicilio' && $('direccion').value.trim()) t += `\nDirección: ${$('direccion').value.trim()}`;
    if ($('nota').value.trim()) t += `\nNota: ${$('nota').value.trim()}`;
    $('enviar').href = waBase + '?text=' + encodeURIComponent(t);
    $('dirL').classList.toggle('hide', entrega !== 'Domicilio');
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'), m = e.target.closest('[data-menos]');
    if (a) { const p = byId(a.dataset.add); if (p && p.disponible) { cart[p.id] = (cart[p.id] || 0) + 1; updateCart(); } }
    if (m) { cart[m.dataset.menos] = (cart[m.dataset.menos] || 0) - 1; updateCart(); }
  });
  $('barra').addEventListener('click', () => { buildLink(); $('hoja').showModal(); });
  $('cerrar').addEventListener('click', () => $('hoja').close());
  $('hoja').addEventListener('click', e => { if (e.target === $('hoja')) $('hoja').close(); });
  $('pedido').addEventListener('input', buildLink);
  $('pedido').addEventListener('submit', e => e.preventDefault());
  $('vaciar').addEventListener('click', () => { cart = {}; updateCart(); });
  $('q').addEventListener('input', e => { query = e.target.value; $('qx').classList.toggle('hide', !query); render(); updateCart(); });
  $('qx').addEventListener('click', () => { $('q').value = ''; query = ''; $('qx').classList.add('hide'); render(); updateCart(); $('q').focus(); });

  async function refresh() {
    try { data = await S.load(); render(); updateCart(); }
    catch (err) { $('menu').innerHTML = `<p class="vacio">No pudimos cargar el menú (${esc(err.message || err)}). Escríbenos al ${esc(cfg.telefonoVisible)}.</p>`; }
  }
  let t; S.onChange(() => { clearTimeout(t); t = setTimeout(refresh, 400); });
  refresh();
}
