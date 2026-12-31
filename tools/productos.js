// Fuente de los productos iniciales (de "lista de productos.pdf").
// Ejecuta: node tools/productos.js  -> genera data/menu.json y supabase/setup.sql
const fs = require('fs'), path = require('path');
const C = (id, nombre, nota, items) => ({ id, nombre, nota, items });
const P = (nombre, o = {}) => ({ nombre, ...o });
const cats = [
  C('pan-de-jamon', 'Temporada navideña', 'Pan de jamón · solo por estas fiestas', [
    P('Pan de jamón tradicional', { foto: 'img/pan-jamon-hero.jpg', destacado: true }),
    P('Pan de jamón especial', { foto: 'img/pan-jamon-cortado.jpg', destacado: true }),
    P('Pan de jamón mediano', { foto: 'img/pan-jamon-fila.jpg', destacado: true }),
    P('Pan de jamón pequeño', { foto: 'img/pan-jamon-peq.jpg', destacado: true }),
    P('Rollitos de pan de jamón', { foto: 'img/rollitos.jpg', destacado: true }),
  ]),
  C('panaderia', 'Panadería', 'Recién horneado', [
    ...['Pan francés|img/frances.jpg', 'Pan andino|img/andino.jpg'].map(s => { const [n, f] = s.split('|'); return P(n, { grupo: 'Panes de sal', foto: f, destacado: true }); }),
    ...['Francés x6', 'Andino x2', 'Acema', 'Campesino', 'Canilla', 'Sobado', 'Pan x3', 'Pan oferta x10', 'Pan surtido', 'Surtido x6', 'Pan de hamburguesa', 'Pan de hot dog'].map(n => P(n, { grupo: 'Panes de sal' })),
    P('Donas', { grupo: 'Panes dulces', foto: 'img/donas.jpg', destacado: true }),
    ...['Pan de guayaba', 'Andino de guayaba', 'Pan de coco', 'Pan de frutas', 'Pan de arequipe', 'Pan de chocolate (masa)', 'Pan de chocolate relleno', 'Pan piñita', 'Trenza dulce', 'Golfeados', 'Bombas', 'Empanada dulce de mermelada', 'Palmeritas', 'Fagot de manzana', 'Fagot de guayaba', 'Canolo de hojaldre', 'Cacho de chocolate (hojaldre)', 'Hojaldre'].map(n => P(n, { grupo: 'Panes dulces' })),
    P('Cachitos de jamón y queso', { grupo: 'Salados', foto: 'img/cachitos.jpg', destacado: true }),
    ...['Enrollado de jamón y queso', 'Enrollados / cachitos', 'Pan de queso', 'Tequeños x25'].map(n => P(n, { grupo: 'Salados' })),
  ]),
  C('pasteleria', 'Pastelería', '', [
    P('Porción de torta', { foto: 'img/torta.jpg', destacado: true }),
    P('Galleta surtida', { foto: 'img/galletas.jpg', destacado: true }),
    ...['Milhojas individual', 'Torta de piña individual', 'Torta de quesillo individual', 'Natilla'].map(n => P(n)),
  ]),
  C('cafeteria', 'Cafetería', '', ['Americano', 'Espresso', 'Capuccino', 'Mocaccino', 'Latte de vainilla', 'Marrón', 'Café con leche'].map(n => P(n))),
  C('comida-rapida', 'Comida rápida', 'Menú nocturno · de jueves a domingo', [
    P('Hamburguesa sencilla', { precio: 4, foto: 'img/hamburguesa.jpg', destacado: true, descripcion: 'Una carne, tomate, cebolla, lechuga, jamón, queso, huevo y salsas.' }),
    P('Hamburguesa doble', { precio: 6, descripcion: 'Dos carnes, tomate, cebolla, lechuga, jamón, queso, huevo, salsas y papas fritas.' }),
    P('Hamburguesa triple', { precio: 8, descripcion: 'Tres carnes, tomate, cebolla, lechuga, jamón, queso, huevo, salsas y papas fritas.' }),
    P('Club house', { precio: 8, foto: 'img/clubhouse.jpg', destacado: true, descripcion: 'Tres pisos: jamón y queso; pollo a la plancha y huevo; tomate, lechuga, jamón y queso. Con papas fritas.' }),
    P('Hot dog sencillo', { precio: 1.5, foto: 'img/hotdog.jpg', destacado: true, descripcion: 'Salchicha, salsas, ensalada, papas de perro y queso rallado.' }),
    P('Hot dog doble', { precio: 2, descripcion: 'Doble salchicha, salsas, ensalada, papas de perro y queso rallado.' }),
    P('Ingrediente adicional', { precio: 1 }),
  ]),
  C('bebidas', 'Bebidas', '', [
    ...['Coca-Cola 300 ml', 'Coca-Cola desechable 300 ml', 'Coca-Cola Zero 250 ml', 'Coca-Cola 1 L', 'Coca-Cola 1,35 L', 'Coca-Cola retornable 2 L', 'Fanta 300 ml', 'Fanta 1,35 L', 'Big Cola 300 ml', 'Big Cola 1,2 L', 'Fox caramel 400 ml', 'Fox caramel 2 L', 'Cifrut 1 L'].map(n => P(n, { grupo: 'Gaseosas' })),
    ...['Agua Cielo 625 ml', 'Agua Cielo 1,2 L', 'Agua Dasani', 'Jugo de naranja Del Valle 1 L', 'Jugo de durazno Del Valle 1 L', 'Nutri Malta 330 ml', 'Nutri Malta 550 ml'].map(n => P(n, { grupo: 'Aguas, jugos y maltas' })),
    ...['Leche Toni chocolate 135 ml', 'Leche Toni chocolate 200 ml', 'Leche Toni frutilla 135 ml', 'Leche Toni frutilla 200 ml', 'Cafelato capuchino 250 ml', 'Cafelato moca 250 ml'].map(n => P(n, { grupo: 'Lácteos' })),
    ...['Cerveza Budweiser 269 ml', 'Cerveza Club lata 269 ml', 'Cerveza Corona 269 ml', 'Anís Cartujo 1 L'].map(n => P(n, { grupo: 'Cervezas y licores' })),
  ]),
  C('snacks', 'Snacks y golosinas', '', ['Doritos 43 g', 'Doritos 77 g', 'De Todito natural 55 g', 'De Todito queso 55 g', 'Cheese Tris 47 g', 'Cheese Tris 107 g', 'Cheddar Kiosco 75 g', 'Crokitos 10 g', 'Kachitos natural', 'Kachitos picantes 60 g', 'Ducales 120 g', 'Gansito surtido 27 g', 'Gelatoni 120 g', 'Gelatoni 190 g'].map(n => P(n))),
  C('despensa', 'Despensa', 'Para llevar a casa', [
    ...['Huevos x unidad', 'Huevos x6', 'Huevos cubeta', 'Harina P.A.N.', 'Almidón de yuca', 'Fósforos El Sol x40', 'Caroreña'].map(n => P(n, { grupo: 'Básicos' })),
    ...['Leche Vita entera 450 ml', 'Leche Vita entera 1 L', 'Leche Vita semidescremada 1 L', 'Leche Vita descremada 1 L', 'Leche Vita chocolatada 900 ml', 'Mantequilla Bonella 190 g', 'Mantequilla Regia 125 g', 'Mantequilla Regia 220 g', 'Jamonada 160 g', 'Mortadela tradicional 160 g', 'Mozzarella laminada', 'Mix sanduchero', 'Atún De Gusto 140 g'].map(n => P(n, { grupo: 'Lácteos y embutidos' })),
    ...['Café Buen Día 8 g', 'Café Buen Día 20 g', 'Café Minerva 7 g', 'Café Minerva 20 g', 'Café Minerva 70 g', 'Nescafé 10 g', 'Nescafé 20 g', 'Café Oro 8 g', 'Café Oro 15 g', 'Café Sello Rojo 50 g', 'Café Sello Rojo 125 g', 'Colcafé 8 g', "Café D'Gusto", 'Cocoa La Universal 115 g', 'Chocolisto 15 g', 'Chocolisto 90 g'].map(n => P(n, { grupo: 'Café y chocolate' })),
    ...['Ajo en polvo Condimensa 23 g', 'Anís español Condimensa 12 g', 'Bicarbonato Condimensa 10 g', 'Canela molida Condimensa 12 g', 'Canela en rama 4 g', 'Clavo de olor Condimensa 6 g', 'Orégano Condimensa 8 g'].map(n => P(n, { grupo: 'Condimentos' })),
  ]),
];
// Fotos (Pexels, licencia libre) por nombre de producto
const FOTOS = {
  'Pan de jamón tradicional': 'pan-jamon-tradicional', 'Pan de jamón especial': 'pan-jamon-especial', 'Pan de jamón mediano': 'pan-jamon-mediano', 'Pan de jamón pequeño': 'pan-jamon-pequeno', 'Rollitos de pan de jamón': 'rollitos',
  'Pan francés': 'pan-frances', 'Pan andino': 'pan-andino', 'Canilla': 'canilla', 'Campesino': 'campesino',
  'Donas': 'donas', 'Golfeados': 'golfeados', 'Cacho de chocolate (hojaldre)': 'cacho-chocolate', 'Pan de chocolate relleno': 'pan-chocolate', 'Hojaldre': 'hojaldre',
  'Cachitos de jamón y queso': 'cachitos', 'Enrollado de jamón y queso': 'enrollado', 'Pan de queso': 'pan-queso', 'Tequeños x25': 'tequenos',
  'Porción de torta': 'torta', 'Galleta surtida': 'galletas', 'Milhojas individual': 'milhojas', 'Torta de quesillo individual': 'quesillo',
  'Americano': 'americano', 'Espresso': 'espresso', 'Capuccino': 'capuccino', 'Mocaccino': 'mocaccino', 'Latte de vainilla': 'latte', 'Marrón': 'marron', 'Café con leche': 'cafe-leche',
  'Hamburguesa sencilla': 'hamburguesa', 'Hamburguesa doble': 'hamburguesa-doble', 'Club house': 'clubhouse', 'Hot dog sencillo': 'hotdog', 'Hot dog doble': 'hotdog-doble',
};
// "destacado" = sale en la página principal (los panes principales). El resto se ve en su categoría.
const PRINCIPALES = ['Pan francés', 'Pan andino', 'Canilla', 'Campesino', 'Pan de queso', 'Cachitos de jamón y queso', 'Golfeados', 'Cacho de chocolate (hojaldre)'];
for (const c of cats) for (const p of c.items) { const f = FOTOS[p.nombre]; p.foto = f ? `img/${f}.jpg` : ''; p.destacado = PRINCIPALES.includes(p.nombre); }
let n = 0;
const categorias = cats.map((c, i) => ({ id: c.id, nombre: c.nombre, nota: c.nota || '', orden: (i + 1) * 10, visible: true }));
// Productos venezolanos: se mueven a su propia sección (los ids no cambian). El cliente puede mover más desde el panel.
const VENEZOLANOS = [['Tequeños x25', 'Salados'], ['Cachitos de jamón y queso', 'Salados'], ['Golfeados', 'Panes'], ['Canilla', 'Panes'], ['Acema', 'Panes'], ['Torta de quesillo individual', 'Dulces'], ['Harina P.A.N.', 'Para llevar a casa']];
categorias.splice(1, 0, { id: 'venezolanos', nombre: 'Productos venezolanos', nota: 'El sabor de Venezuela en Quito', orden: 15, visible: true });
const productos = cats.flatMap(c => c.items.map((p, i) => ({
  id: 'p' + String(++n).padStart(3, '0'), categoria: c.id, grupo: p.grupo || '', nombre: p.nombre,
  descripcion: p.descripcion || '', precio: p.precio ?? null, foto: p.foto || '',
  destacado: !!p.destacado, disponible: true, visible: true, orden: (i + 1) * 10,
})));
VENEZOLANOS.forEach(([nombre, grupo], i) => { const p = productos.find(x => x.nombre === nombre); Object.assign(p, { categoria: 'venezolanos', grupo, orden: (i + 1) * 10 }); });
const root = path.join(__dirname, '..');
// Datos del local (se editan en el panel → "Datos del local"). El horario aún no lo tenemos: solo el del menú nocturno.
const DIR = 'Av. de los Nogales y Los Robles, Quito';
const ajustes = {
  direccion: DIR,
  mapa: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Panadería Tino, ' + DIR),
  instagram: 'panaderia_tino_',
  horarios: [{ dias: 'Jueves a domingo', horas: 'Menú nocturno' }],
  combo: { visible: true, titulo: 'Desayuno Tino', items: ['2 cachitos de jamón y queso', 'Café con leche'], precio: null },
  temporada: { visible: true, titulo: 'Temporada navideña', nota: 'El pan de jamón de estas fiestas', ids: productos.filter(p => p.categoria === 'pan-de-jamon').map(p => p.id) },
  favorito: (productos.find(p => p.nombre === 'Cachitos de jamón y queso') || {}).id || '',
};
fs.writeFileSync(path.join(root, 'data/menu.json'), JSON.stringify({ categorias, productos, ajustes }, null, 1));
const q = v => v === null || v === undefined || v === '' ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const sql = fs.readFileSync(path.join(__dirname, 'setup-base.sql'), 'utf8')
  + '\n-- Productos iniciales (de la lista de productos)\n'
  + 'insert into public.tino_categorias (id, nombre, nota, orden, visible) values\n'
  + categorias.map(c => `(${[c.id, c.nombre, c.nota, c.orden, c.visible].map(q).join(', ')})`).join(',\n') + '\non conflict (id) do nothing;\n\n'
  + 'insert into public.tino_productos (id, categoria, grupo, nombre, descripcion, precio, foto, destacado, disponible, visible, orden) values\n'
  + productos.map(p => `(${[p.id, p.categoria, p.grupo, p.nombre, p.descripcion, p.precio, p.foto, p.destacado, p.disponible, p.visible, p.orden].map(q).join(', ')})`).join(',\n') + '\non conflict (id) do nothing;\n\n'
  + `insert into public.tino_ajustes (id, datos) values (1, ${q(JSON.stringify(ajustes))}::jsonb)\non conflict (id) do nothing;\n`;
fs.writeFileSync(path.join(root, 'supabase/setup.sql'), sql);
console.log(categorias.length, 'categorías,', productos.length, 'productos');
