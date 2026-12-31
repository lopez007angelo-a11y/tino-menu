# Menú digital · Panadería Tino

- **Menú para clientes:** `index.html`. Se abre con el QR, tiene buscador y categorías, y el cliente arma su pedido y lo envía por WhatsApp.
- **Panel de edición:** `admin.html`, o el enlace "Editar menú" al pie del menú. Desde ahí se crean, editan, ocultan y eliminan productos y categorías. También se cambian precios (directo en la lista), se marcan productos como agotados y se suben fotos.

## Conectar la base de datos (una sola vez)

Mientras `js/config.js` no tenga los datos de Supabase, el menú funciona en **modo demostración**: se ve completo, pero los cambios del panel quedan solo en el navegador de quien los hizo.

1. Entra a [supabase.com](https://supabase.com) con la cuenta donde vivirá el menú y crea un proyecto (por ejemplo `tino-menu`).
2. Abre **SQL Editor**, pega todo el archivo `supabase/setup.sql` y pulsa **Run**.
   Antes de ejecutarlo, cambia `CAMBIA-ESTE-CORREO@ejemplo.com` por el correo de quien va a editar el menú. Puedes añadir varios correos.
   Esto crea las tablas, los permisos, el espacio para las fotos y carga los 150 productos de la lista.
3. En **Authentication → Users → Add user**, crea ese mismo correo con una contraseña. Marca "Auto confirm user".
4. En **Authentication → Sign In / Providers**, desactiva **"Allow new users to sign up"**, para que nadie más pueda crearse una cuenta.
5. En **Project Settings → API**, copia la **Project URL** y la clave **anon / publishable**. Pégalas en `js/config.js` (`supabaseUrl` y `supabaseKey`) y sube el cambio.

Desde ese momento:

- todo lo que se edite en `admin.html` se ve al instante en el menú de cualquier celular;
- el panel pide correo y contraseña;
- solo los correos de la tabla `tino_admins` pueden guardar cambios.

## Cambiar el número de WhatsApp

Edita `whatsapp` y `telefonoVisible` en `js/config.js`.

## Volver a generar los productos iniciales

La lista original está en `tools/productos.js`. Para regenerar `data/menu.json` y `supabase/setup.sql`, ejecuta `node tools/productos.js`.

## Fotos y animaciones

- Las fotos de productos vienen de [Pexels](https://www.pexels.com/es-es/), de uso libre incluso comercial. Desde el panel se pueden cambiar por fotos propias cuando quieran.
- Las capas de la hamburguesa triple y del club house (`img/capas/`) se recortaron de los afiches de Tino. La sección aparece si existen productos con esos nombres exactos.

## Caché del navegador

Los archivos `js/` y `css/` se cargan con `?v=AAAAMMDD` en `index.html` y `admin.html`. Al publicar cambios de código (o al poner las claves de Supabase en `js/config.js`), sube ese número para que los clientes no se queden con la versión vieja.
