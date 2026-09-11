# Anachena — Inventario del salón

Sistema de inventario para el salón de eventos del **Club Ana Chena**. Lleva el stock del
salón, calcula qué falta comprar para cada evento y registra qué se rompió al terminar.

**Maqueta en vivo:** https://fleepx.github.io/Anachena-club/

---

## El problema que resuelve

Antes de cada evento hay que contar los insumos a mano, las planillas de papel se pierden y
nadie sabe el stock real ni qué se rompió el fin de semana pasado. Acá el dato **sobrevive
de un evento al siguiente**.

---

## Lo primero: conectar el equipo

La app **no abre sin conexión**. Al entrar pide la cuenta, el repositorio de datos y un
token de acceso; los dos primeros vienen cargados y solo hay que pegar el token.

No es un paso opcional a propósito: el sentido del sistema es que todos trabajen sobre la
misma información. Un equipo que guardara solo para sí mismo llevaría una contabilidad
paralela sin que nadie se entere, que es exactamente el problema que hay que evitar.

Una vez conectado, los cambios de los demás aparecen solos, sin recargar, en unos segundos.

> **El primer equipo que se conecta es el que manda.** Sube su información al repositorio y
> los demás la bajan. Conectá primero el que tenga los datos buenos.

Si el token vence, la app vuelve sola a pedir uno nuevo. Si falla la conexión, aparece una
franja amarilla arriba: mientras esté ahí los cambios se guardan en ese equipo pero no
viajan, y la actualización se pausa para no pisar lo que todavía no se subió.

---

## Las dos naturalezas del stock

Toda la app se apoya en esta distinción, y es la razón de que haya dos pestañas de
inventario en vez de una:

| | **Menaje e inmueble** | **Insumos de comida** |
|---|---|---|
| Qué es | Copas, sillas, manteles, proyector | Carne, verdura, bebida, hielo |
| Al terminar el evento | **Vuelve** al depósito | **No vuelve**, se consumió |
| Qué importa | Cuánto se rompió | Reponer a tiempo |

Por eso cuatro bodas de 250 personas no necesitan 1.000 copas: necesitan 250, que van y
vuelven. Pero sí necesitan la carne de las cuatro.

---

## Las pestañas

**Resumen** — los eventos que vienen, agrupados por mes: fecha, para quién, cuántas
personas, el menú y el cóctel si se pidió, contacto y notas. Es lo que se mira para preparar
cada evento. El perfil Admin ve además la cotización al pie de cada uno.

**Mes** — solo Admin. La orden de compra consolidada. Elegís el mes y te dice todo lo que hay que
comprar junto, no evento por evento. Se puede tocar un evento del calendario para sacarlo
del cálculo o sumar uno del mes siguiente.

**Insumos de comida** — cada línea muestra, en este orden: el item, **cuánto hay**, **cuánto
falta para el próximo evento** y **cuánto falta para el resto del mes**; después el mínimo.
Es el indicador de lo que hay que comprar. Las tarjetas de arriba
filtran solo lo que falta. Los insumos van separados en Comida, Bebestibles y Desechables.

**Menaje e inmueble** — lo que hay, lo que se rompió y dónde está. No se calculan faltantes:
la loza, las sillas y las mesas las define quien monta según los invitados.

El Admin además carga compras con el botón **Agregar** de cada línea y, desde *Planilla*,
descarga o sube un archivo para contar en Excel.

**Platos** — solo Admin. El pool de opciones que el club le ofrece al cliente, ordenado por
tiempo: cóctel, entrada, fondo y postre. Cada plato lleva los ingredientes de su preparación
por persona; bebidas y desechables se estiman aparte.
Al agendar un evento se eligen los platos que pidió el cliente, y de ahí sale lo que hay que
comprar. Acá también se ajustan las mermas de cada insumo —cuánto se pierde al limpiarlo y
al cocinarlo—, que definen cuánto hay que comprar para que llegue al plato lo de la receta.

**Balance** — ingresos, egresos y margen por mes y por evento. Solo lo ve el perfil Admin.

**Roturas** — el parte de cada evento que ya pasó. Solo lo ve el perfil Admin.

---

## El ciclo de un evento

1. **Agendar** con *Nuevo evento*: cliente, tipo, fecha, cuánta gente y los platos que
   eligió de cada tiempo. Avisa si hay otro evento el mismo día o si la gente no entra.
2. **Cotizar** desde el Resumen. Genera el PDF y prepara el correo al cliente. Cada evento
   guarda su número de cotización: si se vuelve a descargar, sale con el mismo.
3. **Comprar** lo que falta, con la lista de la pestaña Mes.
4. **Cerrar** el evento en Roturas, al día siguiente: se cuenta el menaje que volvió y se
   carga lo roto o lo que no apareció. **Eso descuenta del inventario**, que es lo que
   mantiene el stock real después de cada evento. El acta en PDF queda como constancia.

> Un evento donde no se rompió nada **también se cierra**: el botón dice *"Cerrar sin
> roturas"*. Es importante hacerlo igual, porque mientras un evento siga abierto el stock
> que ves no es el real.

---

## Perfiles

Cada equipo se configura una vez, al conectarlo, como **Administración** o **Personal**.

- **Administración** maneja todo: eventos, platos, compras, precios, cotizaciones, Mes,
  Balance y Roturas. Puede previsualizar cómo lo ve el personal con el selector de arriba.
- **Personal** mira: los eventos que vienen, los insumos, el menaje y lo que falta de cada
  lista. **No ve ningún monto** y no modifica nada. En su equipo no hay selector de perfil:
  para cambiarlo hay que volver a conectar el equipo.

---

## Cosas que conviene saber

**Preparar correo** abre la redacción en Gmail u Outlook, o en el programa de correo del
equipo, con el destinatario y el texto listos; la cotización se descarga para adjuntarla.

**El selector de fecha** de arriba (solo en equipos de Administración) mueve el "día de hoy" del sistema. Es para poder recorrer
el ciclo completo sin esperar a que pasen los eventos. En la versión final lo pone el
servidor.

**Los eventos marcados "PRUEBA"** son de ejemplo, para que se entienda cómo funciona. Se
borran todos juntos desde el pie de la pestaña Roturas, sin tocar el inventario.

**El correo se prepara, no se envía.** El botón abre tu programa de correo con el texto
escrito y el PDF queda descargado para adjuntarlo a mano. Enviar de verdad en nombre del
club es una decisión del cliente, no un detalle técnico.

**Los precios y el umbral de cobro** son provisorios hasta que el club confirme los suyos.

---

## Estado

Maqueta funcional para probar el flujo completo. Falta el catálogo real de items, los datos
de la empresa para el acta y la identidad visual definitiva.
