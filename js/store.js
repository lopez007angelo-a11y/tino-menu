// Acceso a los datos del menú: Supabase si está configurado; si no, modo demostración.
(function () {
  const cfg = window.TINO_CONFIG || {};
  const DEMO_KEY = 'tino-menu-demo-v1';
  const SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  const live = !!(cfg.supabaseUrl && cfg.supabaseKey);
  let sb = null;
  const ready = !live ? Promise.resolve() : new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = SB_LIB;
    s.onload = () => { sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey); ok(); };
    s.onerror = () => ko(new Error('No se pudo conectar con la base de datos. Revisa tu conexión.'));
    document.head.appendChild(s);
  });

  const clean = p => ({
    id: String(p.id), categoria: p.categoria || '', grupo: p.grupo || '', nombre: p.nombre || '',
    descripcion: p.descripcion || '', precio: p.precio === null || p.precio === '' || p.precio === undefined ? null : Number(p.precio),
    foto: p.foto || '', destacado: !!p.destacado, disponible: p.disponible !== false,
    visible: p.visible !== false, orden: Number(p.orden) || 0,
  });
  const cleanCat = c => ({ id: String(c.id), nombre: c.nombre || '', nota: c.nota || '', orden: Number(c.orden) || 0, visible: c.visible !== false });
  const txt = (v, n = 200) => String(v ?? '').trim().slice(0, n);
  const cleanAjustes = a => {
    a = a && typeof a === 'object' ? a : {};
    const c = a.combo && typeof a.combo === 'object' ? a.combo : {};
    const t = a.temporada && typeof a.temporada === 'object' ? a.temporada : {};
    const pr = c.precio === null || c.precio === '' || c.precio === undefined || isNaN(Number(c.precio)) ? null : Math.max(0, Number(c.precio));
    return {
      direccion: txt(a.direccion), mapa: /^https:\/\//.test(a.mapa || '') ? txt(a.mapa, 500) : '',
      instagram: txt(a.instagram, 60).replace(/^@|^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, ''),
      horarios: (Array.isArray(a.horarios) ? a.horarios : []).map(h => ({ dias: txt(h?.dias, 60), horas: txt(h?.horas, 60) })).filter(h => h.dias || h.horas).slice(0, 8),
      combo: { visible: !!c.visible, titulo: txt(c.titulo, 60), items: (Array.isArray(c.items) ? c.items : []).map(x => txt(x, 80)).filter(Boolean).slice(0, 8), precio: pr },
      temporada: { visible: !!t.visible, titulo: txt(t.titulo, 60), nota: txt(t.nota, 120), ids: [...new Set((Array.isArray(t.ids) ? t.ids : []).map(x => txt(x, 80)).filter(Boolean))].slice(0, 24) },
      favorito: txt(a.favorito, 80),
    };
  };
  const sortBy = (a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es');

  function readDemo() { try { return JSON.parse(localStorage.getItem(DEMO_KEY) || 'null'); } catch { return null; } }
  function writeDemo(d) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); return true; } catch { return false; } }
  async function seed() { const r = await fetch('data/menu.json', { cache: 'no-store' }); if (!r.ok) throw new Error('No se pudo leer el menú'); return r.json(); }

  async function load() {
    await ready;
    let d;
    if (live) {
      const [c, p, a] = await Promise.all([
        sb.from('tino_categorias').select('*'),
        sb.from('tino_productos').select('*'),
        sb.from('tino_ajustes').select('datos').eq('id', 1).maybeSingle(),
      ]);
      if (c.error) throw c.error; if (p.error) throw p.error;
      d = { categorias: c.data, productos: p.data, ajustes: a.error ? {} : a.data?.datos };
    } else {
      d = readDemo() || await seed();
      if (!d.ajustes) d.ajustes = (await seed()).ajustes;
    }
    return { categorias: d.categorias.map(cleanCat).sort(sortBy), productos: d.productos.map(clean).sort(sortBy), ajustes: cleanAjustes(d.ajustes) };
  }

  // Demo: muta la copia local completa
  async function demoMutate(fn) {
    const d = readDemo() || await seed();
    fn(d);
    if (!writeDemo(d)) throw new Error('El navegador no tiene espacio para guardar (prueba con una foto más pequeña).');
  }
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : 'p' + Date.now() + Math.random().toString(36).slice(2));

  async function saveProduct(p) {
    const row = clean({ ...p, id: p.id || newId() });
    if (live) {
      const { error } = await sb.from('tino_productos').upsert({ ...row, actualizado: new Date().toISOString() });
      if (error) throw error;
    } else {
      await demoMutate(d => { const i = d.productos.findIndex(x => String(x.id) === row.id); if (i >= 0) d.productos[i] = row; else d.productos.push(row); });
    }
    return row;
  }
  async function patchProduct(id, fields) {
    if (live) { const { error } = await sb.from('tino_productos').update({ ...fields, actualizado: new Date().toISOString() }).eq('id', id); if (error) throw error; }
    else await demoMutate(d => { const p = d.productos.find(x => String(x.id) === id); if (p) Object.assign(p, fields); });
  }
  async function deleteProduct(id) {
    if (live) { const { error } = await sb.from('tino_productos').delete().eq('id', id); if (error) throw error; }
    else await demoMutate(d => { d.productos = d.productos.filter(x => String(x.id) !== id); });
  }
  async function saveCategory(c) {
    const row = cleanCat(c);
    if (live) { const { error } = await sb.from('tino_categorias').upsert(row); if (error) throw error; }
    else await demoMutate(d => { const i = d.categorias.findIndex(x => x.id === row.id); if (i >= 0) d.categorias[i] = row; else d.categorias.push(row); });
    return row;
  }
  async function deleteCategory(id) {
    if (live) { const { error } = await sb.from('tino_categorias').delete().eq('id', id); if (error) throw error; }
    else await demoMutate(d => { d.categorias = d.categorias.filter(x => x.id !== id); });
  }

  async function saveAjustes(a) {
    const datos = cleanAjustes(a);
    if (live) { const { error } = await sb.from('tino_ajustes').upsert({ id: 1, datos, actualizado: new Date().toISOString() }); if (error) throw error; }
    else await demoMutate(d => { d.ajustes = datos; });
    return datos;
  }

  // Reduce la foto en el navegador antes de subirla (máx. 1200 px, JPEG)
  async function shrink(file, max = 1200, q = 0.82) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('Esa imagen no se pudo abrir')); i.src = url; });
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      return await new Promise(ok => cv.toBlob(ok, 'image/jpeg', q));
    } finally { URL.revokeObjectURL(url); }
  }
  async function uploadPhoto(file) {
    if (live) {
      const blob = await shrink(file);
      const name = `productos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await sb.storage.from('tino-fotos').upload(name, blob, { contentType: 'image/jpeg', upsert: false });
      if (error) throw error;
      return sb.storage.from('tino-fotos').getPublicUrl(name).data.publicUrl;
    }
    const blob = await shrink(file, 640, 0.72);
    return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  }

  // Sesión (solo con Supabase)
  const auth = {
    async session() { if (!live) return null; await ready; const { data } = await sb.auth.getSession(); return data.session; },
    async login(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
    async logout() { if (live) await sb.auth.signOut(); },
  };

  function resetDemo() { try { localStorage.removeItem(DEMO_KEY); } catch { } }
  async function onChange(cb) {
    await ready.catch(() => {});
    if (live) {
      sb.channel('tino-menu').on('postgres_changes', { event: '*', schema: 'public', table: 'tino_productos' }, cb)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tino_categorias' }, cb)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tino_ajustes' }, cb).subscribe();
    } else addEventListener('storage', e => { if (e.key === DEMO_KEY) cb(); });
  }

  const money = v => v === null || v === undefined || isNaN(v) ? '' : (cfg.moneda || '$') + Number(v).toFixed(2);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeSrc = s => { s = String(s || ''); return /^(https:\/\/|img\/|data:image\/)/.test(s) ? s : ''; };

  window.TinoStore = { live, ready, cfg, load, saveProduct, patchProduct, deleteProduct, saveCategory, deleteCategory, saveAjustes, uploadPhoto, auth, resetDemo, onChange, money, esc, safeSrc };
})();
