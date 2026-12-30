// Panel de edición del menú de Panadería Tino
{
  const S = window.TinoStore, esc = S.esc, $ = id => document.getElementById(id);
  let data = { categorias: [], productos: [], ajustes: {} }, editId = null, fotoActual = '', borrarArmado = false, catsDraft = [];

  // ---- utilidades ----
  let tt;
  function toast(msg, mal) { const t = $('toast'); t.textContent = msg; t.classList.toggle('mal', !!mal); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), mal ? 5000 : 2200); }
  const errMsg = e => {
    const m = String(e?.message || e || 'Error');
    if (/row-level security|permission|not allowed|unauthorized|JWT/i.test(m)) return 'Este usuario no tiene permiso para editar el menú.';
    if (/foreign key/i.test(m)) return 'Esa categoría todavía tiene productos. Muévelos o elimínalos primero.';
    return m;
  };
  const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'categoria';
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const catName = id => data.categorias.find(c => c.id === id)?.nombre || id;

  // ---- lista ----
  function render() {
    const q = norm($('q').value.trim()), fc = $('fcat').value, sinP = $('sinPrecio').checked;
    const prods = data.productos.filter(p => (!fc || p.categoria === fc) && (!sinP || p.precio === null) && (!q || norm(p.nombre + ' ' + p.grupo).includes(q)));
    const total = data.productos.length, conPrecio = data.productos.filter(p => p.precio !== null).length;
    $('resumen').textContent = `${total} productos · ${conPrecio} con precio · ${total - conPrecio} sin precio${prods.length !== total ? ` · mostrando ${prods.length}` : ''}`;
    const cats = data.categorias.filter(c => !fc || c.id === fc);
    const huerfanos = prods.filter(p => !data.categorias.some(c => c.id === p.categoria));
    const bloques = cats.map(c => ({ c, items: prods.filter(p => p.categoria === c.id) })).filter(b => b.items.length || (!q && !sinP));
    if (huerfanos.length) bloques.push({ c: { id: '', nombre: 'Sin categoría', visible: true }, items: huerfanos });
    $('lista').innerHTML = bloques.map(({ c, items }) => `
      <div class="cat-t"><h2>${esc(c.nombre)}</h2><span>${items.length} producto${items.length === 1 ? '' : 's'}${c.visible ? '' : ' · categoría oculta'}</span></div>
      <ul class="tabla">${items.map(fila).join('') || '<li style="display:block;color:var(--gris)">Sin productos todavía.</li>'}</ul>`).join('')
      || '<p class="resumen">No hay productos con ese filtro.</p>';
  }
  function fila(p) {
    const src = S.safeSrc(p.foto);
    return `<li class="${p.visible ? '' : 'oculto'}" data-id="${esc(p.id)}">
      ${src ? `<img class="mini" src="${esc(src)}" alt="" loading="lazy">` : `<div class="mini">${esc(p.nombre.slice(0, 1))}</div>`}
      <div class="nom"><b>${esc(p.nombre)}</b><small>${esc(p.grupo || '')}${p.visible ? '' : (p.grupo ? ' · ' : '') + 'oculto'}</small></div>
      <div class="precio-in"><span>$</span><input class="campo${p.precio === null ? ' vacio' : ''}" type="number" inputmode="decimal" min="0" step="0.01" value="${p.precio ?? ''}" placeholder="—" data-precio aria-label="Precio de ${esc(p.nombre)}"></div>
      <div class="acc">
        <label class="chk"><input type="checkbox" data-disp ${p.disponible ? 'checked' : ''}> Disponible</label>
        <button class="btn claro" type="button" data-editar>Editar</button>
      </div></li>`;
  }

  // Edición rápida en la lista
  $('lista').addEventListener('change', async e => {
    const li = e.target.closest('li[data-id]'); if (!li) return;
    const p = data.productos.find(x => x.id === li.dataset.id); if (!p) return;
    try {
      if (e.target.matches('[data-precio]')) {
        const v = e.target.value.trim(), precio = v === '' ? null : Math.round(Number(v) * 100) / 100;
        if (precio !== null && (isNaN(precio) || precio < 0)) { toast('Ese precio no es válido', true); e.target.value = p.precio ?? ''; return; }
        await S.patchProduct(p.id, { precio }); p.precio = precio; e.target.classList.toggle('vacio', precio === null);
        toast(precio === null ? `${p.nombre}: sin precio` : `${p.nombre}: ${S.money(precio)}`);
        render();
      }
      if (e.target.matches('[data-disp]')) {
        await S.patchProduct(p.id, { disponible: e.target.checked }); p.disponible = e.target.checked;
        toast(`${p.nombre}: ${p.disponible ? 'disponible' : 'agotado'}`);
      }
    } catch (err) { toast(errMsg(err), true); refresh(); }
  });
  $('lista').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-precio]')) e.target.blur(); });
  $('lista').addEventListener('click', e => { const b = e.target.closest('[data-editar]'); if (b) abrir(b.closest('li').dataset.id); });
  ['q', 'fcat', 'sinPrecio'].forEach(id => $(id).addEventListener('input', render));

  // ---- formulario de producto ----
  function llenarSelects() {
    $('fcat').innerHTML = '<option value="">Todas las categorías</option>' + data.categorias.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('');
    $('pCat').innerHTML = data.categorias.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('');
  }
  function grupos(cat) { $('grupos').innerHTML = [...new Set(data.productos.filter(p => p.categoria === cat && p.grupo).map(p => p.grupo))].map(g => `<option value="${esc(g)}">`).join(''); }
  function setFoto(src) { fotoActual = src || ''; const s = S.safeSrc(fotoActual); $('pPrev').src = s || 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; $('pQuitar').classList.toggle('hide', !s); }

  function abrir(id) {
    const p = id ? data.productos.find(x => x.id === id) : null;
    editId = p ? p.id : null; borrarArmado = false;
    const cat = p ? p.categoria : ($('fcat').value || data.categorias[0]?.id || '');
    $('dProdT').textContent = p ? 'Editar producto' : 'Nuevo producto';
    $('pNombre').value = p?.nombre || ''; $('pPrecio').value = p?.precio ?? ''; $('pCat').value = cat;
    $('pGrupo').value = p?.grupo || ''; $('pDesc').value = p?.descripcion || '';
    const maxOrden = Math.max(0, ...data.productos.filter(x => x.categoria === cat).map(x => x.orden));
    $('pOrden').value = p ? p.orden : maxOrden + 10;
    $('pTemp').checked = !!p && (data.ajustes?.temporada?.ids || []).includes(p.id);
    $('pDest').checked = p ? p.destacado : false; $('pDisp').checked = p ? p.disponible : true; $('pVis').checked = p ? p.visible : true;
    $('pBorrar').classList.toggle('hide', !p); $('pBorrar').textContent = 'Eliminar';
    $('pFotoEstado').textContent = ''; $('pFile').value = '';
    setFoto(p?.foto); grupos(cat);
    $('dProd').showModal(); if (!p) $('pNombre').focus();
  }
  $('nuevo').addEventListener('click', () => { if (!data.categorias.length) { toast('Primero crea una categoría', true); return; } abrir(null); });
  $('pCat').addEventListener('change', e => grupos(e.target.value));
  $('pQuitar').addEventListener('click', () => setFoto(''));
  $('pFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast('Elige un archivo de imagen', true); return; }
    $('pFotoEstado').textContent = 'Subiendo…'; $('pGuardar').disabled = true;
    try { setFoto(await S.uploadPhoto(f)); $('pFotoEstado').textContent = 'Foto lista. Recuerda guardar.'; }
    catch (err) { $('pFotoEstado').textContent = ''; toast(errMsg(err), true); }
    finally { $('pGuardar').disabled = false; e.target.value = ''; }
  });
  $('fProd').addEventListener('submit', async e => {
    e.preventDefault();
    const v = $('pPrecio').value.trim(), precio = v === '' ? null : Math.round(Number(v) * 100) / 100;
    if (precio !== null && (isNaN(precio) || precio < 0)) { toast('Ese precio no es válido', true); return; }
    const row = {
      id: editId, nombre: $('pNombre').value.trim(), precio, categoria: $('pCat').value, grupo: $('pGrupo').value.trim(),
      descripcion: $('pDesc').value.trim(), foto: fotoActual, orden: Number($('pOrden').value) || 0,
      destacado: $('pDest').checked, disponible: $('pDisp').checked, visible: $('pVis').checked,
    };
    if (!row.nombre) { toast('Escribe el nombre', true); return; }
    $('pGuardar').disabled = true;
    try {
      const guardado = await S.saveProduct(row);
      const tmp = data.ajustes?.temporada || { visible: true, titulo: 'De temporada', nota: '', ids: [] };
      const ids = tmp.ids.filter(x => x !== guardado.id).concat($('pTemp').checked ? [guardado.id] : []);
      if (ids.join() !== tmp.ids.join() && ($('pTemp').checked || tmp.ids.includes(guardado.id))) data.ajustes = await S.saveAjustes({ ...data.ajustes, temporada: { ...tmp, ids } });
      $('dProd').close(); toast(editId ? 'Cambios guardados' : 'Producto creado'); await refresh(); }
    catch (err) { toast(errMsg(err), true); }
    finally { $('pGuardar').disabled = false; }
  });
  $('pBorrar').addEventListener('click', async () => {
    if (!borrarArmado) { borrarArmado = true; $('pBorrar').textContent = '¿Seguro? Toca otra vez'; return; }
    try { await S.deleteProduct(editId); $('dProd').close(); toast('Producto eliminado'); await refresh(); }
    catch (err) { toast(errMsg(err), true); }
  });

  // ---- categorías ----
  function pintarCats() {
    $('catsL').innerHTML = catsDraft.map((c, i) => {
      const n = data.productos.filter(p => p.categoria === c.id).length;
      return `<li data-i="${i}">
        <input class="campo" data-k="nombre" value="${esc(c.nombre)}" placeholder="Nombre" aria-label="Nombre de la categoría" required>
        <input class="campo" data-k="orden" type="number" value="${c.orden}" aria-label="Orden">
        <input class="campo" data-k="nota" value="${esc(c.nota)}" placeholder="Nota manuscrita (opcional)" aria-label="Nota" style="grid-column:1/-1">
        <div class="full"><label class="chk"><input type="checkbox" data-k="visible" ${c.visible ? 'checked' : ''}> Visible</label>
        <span class="ayuda" style="margin:0">${n} producto${n === 1 ? '' : 's'}</span>
        ${n ? '' : `<button class="btn peligro" type="button" data-borrar-cat="${i}">Eliminar</button>`}</div></li>`;
    }).join('');
  }
  $('verCats').addEventListener('click', () => { catsDraft = data.categorias.map(c => ({ ...c, _orig: c.id })); pintarCats(); $('dCats').showModal(); });
  $('catsL').addEventListener('input', e => {
    const li = e.target.closest('li'), k = e.target.dataset.k; if (!li || !k) return;
    const c = catsDraft[li.dataset.i];
    c[k] = k === 'visible' ? e.target.checked : k === 'orden' ? Number(e.target.value) || 0 : e.target.value;
  });
  $('cNueva').addEventListener('click', () => {
    catsDraft.push({ id: '', nombre: '', nota: '', orden: Math.max(0, ...catsDraft.map(c => c.orden)) + 10, visible: true });
    pintarCats(); $('catsL').lastElementChild?.querySelector('input')?.focus();
  });
  $('catsL').addEventListener('click', async e => {
    const b = e.target.closest('[data-borrar-cat]'); if (!b) return;
    const c = catsDraft[b.dataset.borrarCat];
    if (b.dataset.armado !== '1') { b.dataset.armado = '1'; b.textContent = '¿Seguro?'; return; }
    try { if (c._orig) await S.deleteCategory(c._orig); catsDraft.splice(b.dataset.borrarCat, 1); pintarCats(); toast('Categoría eliminada'); await refresh(); }
    catch (err) { toast(errMsg(err), true); }
  });
  $('fCats').addEventListener('submit', async e => {
    e.preventDefault();
    if (catsDraft.some(c => !c.nombre.trim())) { toast('Cada categoría necesita un nombre', true); return; }
    try {
      for (const c of catsDraft) {
        let id = c._orig;
        if (!id) { id = slug(c.nombre); let k = 2; while (data.categorias.some(x => x.id === id) || catsDraft.some(x => x !== c && x._orig === id)) id = slug(c.nombre) + '-' + k++; }
        await S.saveCategory({ id, nombre: c.nombre.trim(), nota: (c.nota || '').trim(), orden: c.orden, visible: c.visible });
      }
      $('dCats').close(); toast('Categorías guardadas'); await refresh();
    } catch (err) { toast(errMsg(err), true); }
  });

  // ---- Datos del local ----
  $('verLocal').addEventListener('click', () => {
    const a = data.ajustes || {}, cb = a.combo || {};
    $('aDir').value = a.direccion || ''; $('aMapa').value = a.mapa || ''; $('aIg').value = a.instagram ? '@' + a.instagram : '';
    $('aHor').value = (a.horarios || []).map(h => `${h.dias} | ${h.horas}`).join('\n');
    $('cVis').checked = !!cb.visible; $('cTit').value = cb.titulo || ''; $('cPrecio').value = cb.precio ?? ''; $('cItems').value = (cb.items || []).join('\n');
    const conFoto = data.productos.filter(p => S.safeSrc(p.foto));
    $('aFav').innerHTML = '<option value="">— Ninguno —</option>' + conFoto.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join('');
    $('aFav').value = conFoto.some(p => p.id === a.favorito) ? a.favorito : '';
    const tp = a.temporada || {}; $('tVis').checked = !!tp.visible; $('tTit').value = tp.titulo || ''; $('tNota').value = tp.nota || '';
    $('dLocal').showModal();
  });
  $('fLocal').addEventListener('submit', async e => {
    e.preventDefault();
    const mapa = $('aMapa').value.trim();
    if (mapa && !/^https:\/\//.test(mapa)) { toast('El enlace del mapa debe empezar con https://', true); return; }
    const pv = $('cPrecio').value.trim(), precio = pv === '' ? null : Math.round(Number(pv) * 100) / 100;
    if (precio !== null && (isNaN(precio) || precio < 0)) { toast('El precio del combo no es válido', true); return; }
    const lineas = t => t.split('\n').map(x => x.trim()).filter(Boolean);
    const ajustes = {
      direccion: $('aDir').value, mapa, instagram: $('aIg').value,
      horarios: lineas($('aHor').value).map(l => { const [dias, ...h] = l.split('|'); return { dias: dias.trim(), horas: h.join('|').trim() }; }),
      combo: { visible: $('cVis').checked, titulo: $('cTit').value, items: lineas($('cItems').value), precio },
      temporada: { visible: $('tVis').checked, titulo: $('tTit').value, nota: $('tNota').value, ids: data.ajustes?.temporada?.ids || [] },
      favorito: $('aFav').value,
    };
    if (ajustes.combo.visible && !ajustes.combo.items.length) { toast('Escribe qué incluye el combo o desmarca "Mostrar"', true); return; }
    try { data.ajustes = await S.saveAjustes(ajustes); $('dLocal').close(); toast('Datos del local guardados'); }
    catch (err) { toast(errMsg(err), true); }
  });

  document.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  // ---- sesión y carga ----
  async function refresh() {
    try { data = await S.load(); const f = $('fcat').value; llenarSelects(); $('fcat').value = data.categorias.some(c => c.id === f) ? f : ''; render(); }
    catch (err) { toast(errMsg(err), true); }
  }
  function mostrarPanel() { $('login').classList.add('hide'); $('panel').classList.remove('hide'); $('nuevo').classList.remove('hide'); refresh(); }

  $('reset').addEventListener('click', () => { S.resetDemo(); toast('Menú original restaurado'); refresh(); });
  $('loginF').addEventListener('submit', async e => {
    e.preventDefault(); $('loginErr').classList.add('hide');
    try { await S.auth.login($('email').value.trim(), $('pass').value); $('pass').value = ''; $('salir').classList.remove('hide'); mostrarPanel(); }
    catch (err) { $('loginErr').textContent = /invalid/i.test(err.message) ? 'Correo o contraseña incorrectos.' : errMsg(err); $('loginErr').classList.remove('hide'); }
  });
  $('salir').addEventListener('click', async () => { await S.auth.logout(); location.reload(); });

  (async () => {
    if (!S.live) { $('demo').classList.remove('hide'); mostrarPanel(); return; }
    try {
      const s = await S.auth.session();
      if (s) { $('salir').classList.remove('hide'); mostrarPanel(); } else $('login').classList.remove('hide');
    } catch (err) { $('login').classList.remove('hide'); toast(errMsg(err), true); }
  })();
}
