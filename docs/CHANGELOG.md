# ReeTruco · Una sola noche

## 30 de diciembre de 2026 · Voces apagadas

- Las ocho tomas de Malena y Melina quedan desactivadas hasta tener las grabaciones definitivas. No se descargan, no suenan en la mesa y la pausa no muestra «Voz de Malena» ni «Voz de Melina». Los MP3 y sus tiempos siguen en el repositorio.
- Para volver a encenderlas, `voicesEnabled` en `src/game/night/voices.ts`. Los textos, los gestos y los efectos de la mesa no cambian.

## 16 de diciembre de 2026 · El repasador de Alfredo

- Se incorpora un retrato transparente independiente para el gesto de alcanzar el repasador. Se precarga con el resto del arte y solo se usa en el diálogo de la lluvia.
- El encuentro utiliza retratos sin marca expuesta en los primeros diálogos, muestra el reloj donde corresponde y el anotador al registrar al jugador. Se conservan todos los cuadros de los atlas originales, los diálogos, las voces y las condiciones de los finales.
- Pasaron 188 pruebas y la compilación. Pendientes la comprobación visual en producción y en un teléfono físico. Continúa el aviso previo de Vite por el tamaño del paquete principal. Sin datos persistentes nuevos.

## 15 de diciembre de 2026 · La pulpería y las despedidas

- Se redibujaron las manos del protagonista y las 39 poses de Don Alfredo. Se ajustó el agarre para una, dos y tres cartas. La sala muestra los cuatro objetos y la escena del amanecer tiene un encuadre propio en vertical.
- Se puede recorrer la pulpería desde el menú durante el juego y después de cada mano no definitiva. Se puede arrastrar, deslizar o usar las flechas. Al volver se conservan las cartas, los tantos y el turno. El pacto y el punto de recuperación siguen ligados a los descansos de cinco puntos.
- Se amplió el encuentro con Alfredo y se agregaron despedidas de tres a cinco escenas con avance manual. Los gestos, los fundidos y las pausas respetan el ajuste de movimiento reducido. Se mantienen los cinco idiomas, las condiciones de cada final y las voces existentes.
- La posición, el objeto seleccionado, la respuesta al reloj y el paso de la despedida se usan en la mesa en memoria. Se reinician al iniciar otra noche y se pierden al cerrar la pestaña. La libreta conserva las últimas 80 notas locales y se vacía desde su menú. Sin nuevos datos persistentes ni servicios externos.
- Pasaron 184 pruebas y la compilación. Se probaron las nueve variantes con estados controlados y el recorrido desde el inicio en la compilación de producción, con Chromium de escritorio y controles táctiles emulados a 320, 768, 1024 y 1366 px. Quedan pendientes la revisión en teléfono físico y el aviso previo de Vite por el tamaño del paquete principal.

## 14 de diciembre de 2026 · Pausa, cuarta pared y voces de Melina

- Volver conserva la pantalla de origen aunque se alterne entre la libreta, la ayuda y el menú. Repetir el toque en el engranaje o la libreta cierra el panel. Escape permite regresar sin confirmar una salida.
- La cuarta pared queda activa con o sin apodo. Se retiran el selector inicial y el botón de pausa en los cinco idiomas. Se conserva el límite de una intervención por partido.
- Melina tiene cinco escenas en la pausa. En partida se escucha su retruco al subir a tres y la confesión solo al acusarla con pruebas. Las dos tomas nuevas se sirven desde el juego y el reproductor libera los audios al salir de la mesa. Sin nuevas preferencias ni datos persistentes.
- Pasaron 168 pruebas y la compilación. Se probaron las dos rivales en Chromium con controles táctiles emulados a 320, 360, 768 y 1024 px. Pendientes la verificación en teléfono físico y el aviso previo de Vite por el tamaño del paquete principal.

## 14 de diciembre de 2026 · Voces de Malena y Melina

- Se integran seis tomas en español, tres por hermana. Durante el juego se escuchan fragmentos para la primera mano, el chamuyo y las jugadas confirmadas. Malena responde a un ancho bravo ganador y canta su retruco. Melina anuncia 33 solo si ganó el envido aceptado con ese puntaje.
- En la pausa, con el sonido activo, «Voz de Malena» y «Voz de Melina» permiten escuchar cada escena completa con subtítulos, gestos y movimiento de cola. Volver, cambiar de escena u ocultar la pestaña corta la voz. Se respeta la preferencia de movimiento reducido.
- Los MP3 se sirven desde el sitio del juego. La mesa en español carga solo los tres de la rival elegida y libera los audios decodificados al salir. Sin nuevas claves de almacenamiento ni servicios externos. No cambian las reglas, los puntos ni la IA.
- Pasaron 157 pruebas y la compilación. Se verificaron ambas rivales en Chromium con controles táctiles emulados de 320 a 1024 px, el reintento al fallar la descarga y el recorrido desde el inicio en la versión compilada. Quedan pendientes la prueba en un teléfono físico y el aviso previo de Vite por el tamaño del paquete principal.

## 14 de diciembre de 2026 · Colas de Malena y Melina

- Las dos rivales alternan barrido bajo, arco alto, amague y latigazo en ambos sentidos. Conservan el lado al cambiar de gesto y tienen ritmos diferentes. Con movimiento reducido la cola queda quieta.
- La selección de silla y la mesa usan una capa detrás del personaje. Se ocultan las colas pintadas con máscaras por pose y se conservan los WebP originales. En pantallas angostas se reserva espacio entre las dos siluetas.
- La animación y las texturas auxiliares viven en la escena. Se liberan al salir. La animación solo lee la pose, los tiempos y el espacio visible. No consulta las cartas ni cambia las reglas o el almacenamiento.
- Verificación local con 148 pruebas, compilación y controles táctiles emulados en Chromium de 320 a 1024 px. Pendiente la prueba en un teléfono físico. Continúa el aviso de Vite por el tamaño del paquete principal.

## 14 de diciembre de 2026 · Humor infernal

- Se agregan seis réplicas por voz para Malena, Melina, Don Alfredo y el Diablo en español, inglés, portugués, italiano y japonés. Los comentarios automáticos dejan dos manos completas entre remates. Se descartan si interfieren con una pista física o un canto. El diálogo elegido conserva su respuesta.
- Perder una mano de un punto permite elegir «¡Andate al diablo!» en la siguiente. El saludo del Diablo depende de haberlo llamado y de llegar al duelo por los medios normales. El saco de Alfredo puede aparecer cuando falta un punto para liberarlo.
- Las afirmaciones sobre un 2 o más se alternan con las de las cuatro bravas. La libreta evalúa la frase vista al cierre. Leer un farol sobre el 2 permite reclamarlo sin usar Acusar. Las escenas especiales no alteran los puntos, la IA ni el alma.
- La mesa guarda los remates, el saludo y las ofertas de diálogo en memoria. Una revancha reinicia los remates y entrar al duelo solo conserva el llamado elegido. Volver al título o recargar descarta esos datos. Se mantiene el historial local de 80 notas de la libreta, que el jugador puede borrar desde su panel. No se crean claves ni se envían datos.
- Verificación local con 139 pruebas, las 9.880 manos posibles, compilación, controles táctiles emulados de 320 a 1152 px y partida controlada hasta el rescate. Pendiente la prueba en un teléfono físico.
- Pendiente de rendimiento. Vite advierte que el paquete principal supera 500 kB minificado. Se conserva la carga actual.

## 14 de diciembre de 2026 · Chamuyo y vínculos

- Las sillas se distinguen por la luz y la voz. La ubicación queda disponible para lectores de pantalla. Las rivales siguen presentándose después de la elección.
- Don Alfredo ofrece anotar un apodo opcional de hasta 12 caracteres. Lo leen el tanteador y las conversaciones. Las alusiones a la cuarta pared se pueden desactivar antes de elegir rival o en el menú de la mesa. Hay como máximo una por partido, al volver tras una ausencia de al menos 3,5 segundos, consultar dos veces la libreta en una mano o pedir la revancha.
- El apodo, las preferencias de la charla y sus recuerdos viven en la escena de la mesa hasta volver al menú o recargar. La marca de tiempo de una ausencia se descarta al volver. No se consultan cuentas, no hay envíos de datos ni escrituras nuevas en la libreta o en el almacenamiento del navegador.
- Chamuyar ofrece tres opciones en tu turno, con 30 frases iniciales, 60 respuestas base y siete continuaciones en cinco idiomas. Cerrar el cuadro conserva el uso. La charla de las hermanas espera durante cantos y pistas físicas. Se conservan los efectos del chamuyo sobre la IA y las reglas del truco.
- Los recuerdos del mate, el contrato, las acusaciones y los faroles dependen de acciones verificables. Los comentarios sobre el ancho solo consideran las cartas jugadas. La brasa, el reflejo y la luz de la madera responden a la rival, los sellos y los vínculos. Con movimiento reducido se usan luces fijas.
- Pasaron 119 pruebas y la compilación. Se probó con controles táctiles emulados de 320 a 1152 px, incluidos los cinco idiomas, la rotación y una partida controlada a 15 hasta el duelo por Alfredo. Queda la prueba en teléfono físico.

## 14 de diciembre de 2026 · Dos veces

- La nena pide dos apretones. Si se vio la última frase, el protagonista pregunta por ella y la mano aparece limpia al despertar. Si se salta antes, pregunta dónde está.
- El crupier y la rival elegida hablan como «???» hasta presentarse. Se conserva el reconocimiento visual en partidas siguientes. La elección de silla lleva a una presentación sin avance automático y a «Que reparta».
- El reloj ofrece el recuerdo opcional de los dos golpes. El diario, el hilo y la confesión del crupier dan contexto a los nombres. No cambian los requisitos del duelo por Alfredo ni las reglas del truco.
- Los nombres aprendidos y el estado del recuerdo viven en la partida, se descartan al salir y no añaden datos a localStorage. La libreta enmascara nombres pendientes al mostrar las notas sin modificar los originales.
- Pasaron 103 pruebas, compilación y un recorrido controlado de 15 manos con exploración y acceso al duelo por Alfredo. Se probaron los cinco idiomas en Chromium con controles táctiles emulados, siete tamaños de 320 a 1152 px, rotación, movimiento reducido y almacenamiento bloqueado. Pendiente la prueba en teléfono físico.

## 14 de diciembre de 2026 · Dos sillas en el limbo

- El despertar suma parpadeos, una pista de la nena y un encuentro con Don Alfredo. Al aceptar jugar, elegís una silueta. La rival se revela antes de repartir. Disponible en los cinco idiomas.
- Al terminar el primer reparto la mesa guarda `reetruco.encuentro.v1=1` en localStorage. El menú lee esa marca para mostrar ambas caras en partidas posteriores. Se elimina con «Volver a las sombras» o al borrar los datos del sitio. Si el navegador bloquea el almacenamiento, solo dura hasta recargar. La libreta queda intacta.
- Si viste el mensaje en la intro, podés entregarlo una vez al examinar el reloj en un descanso. Solo vive en la memoria de esa partida. No afecta las reglas ni los requisitos del duelo por Alfredo.
- Verificado en Chromium con controles táctiles emulados en siete tamaños de 320 a 1152 px, con ambos puntajes, primera partida, repetición, reinicio de sombras y un recorrido controlado de 15 manos con exploración. Pendiente la prueba en un teléfono físico.

## 14 de diciembre de 2026 · Orden del duelo

- La portada en la calle ofrece idioma y puntaje. Fácil juega a 15 y Normal a 30. Se conserva la elección durante la intro y la bienvenida.
- Al despertar o saltar la escena aparece Don Alfredo. Explica la partida y permite consultar las reglas antes de elegir rival. La ayuda durante el duelo sigue mostrando los tantos de la mano.
- Malena y Melina se presentan en la pulpería sin selección previa. Cada una tiene su invitación en los cinco idiomas. Al confirmar se abre la mesa y se reparte una sola vez. La elección queda en memoria y se limpia al volver al título.
- Verificado en Chromium táctil emulado de 320 a 1152 px de ancho, en vertical y horizontal, con ambas rivales, ambos puntajes, ayuda, salto, regreso al título y movimiento reducido. Pendiente la prueba en teléfono físico.

## 14 de diciembre de 2026 · El despertar

- El progreso de Phaser se refleja en un mazo de 40 cartas y siete luces de alma. El contador es visual y no toca el alma de la partida. La carga permite reintentar si falla un recurso.
- El menú conserva la elección de rival y puntaje al cambiar de idioma. La apertura dura 13 segundos. Una nena llama desde fuera de cuadro, el protagonista descubre sangre en la mano y despierta en la pulpería. Se puede saltar por botón o Escape. El modo de movimiento reducido mantiene los subtítulos sin parpadeos.
- Catálogos locales para español rioplatense, inglés, japonés, italiano y portugués de Brasil. El navegador sugiere el primer idioma compatible. La elección dura hasta recargar la página. La libreta conserva el texto original de cada nota y el borrado existente. Sin servicios de traducción externos.
- Las rivales alternan expresiones según el número de mano. Las frases conservan la misma afirmación verificable sobre las bravas. Los nombres tradicionales de los cantos se conservan en los cinco idiomas.
- Se agregan dos ilustraciones WebP y pruebas de progreso, cortes, movimiento reducido, idiomas, accesibilidad de los naipes y faroles. Sin cambios en el motor de truco ni en la IA.
- Pendiente de grabación de voces, música, revisión por hablantes nativos y prueba en un celular físico. Vite sigue avisando por el tamaño del paquete que incluye Phaser.

## 13 de diciembre de 2026 · Animación de la mesa

- Se sincronizan la preparación, la salida de la carta y la reacción a la baza. Una acción nueva descarta las reacciones pendientes. Los cambios de panel y de puntaje dejan de repetir la última carta.
- El menú y el duelo toman la altura de apoyo de cada ilustración. La selección se ilumina sin transparentar el cuerpo. Mirar fijo mantiene el contacto con la madera y los efectos de furia tienen entrada y salida propias.
- El abanico y los pulgares se acomodan al jugar. Se agregan indicadores de bazas y valor de la mano, se reubica la pista de la trampa y se separan controles y anotador en pantallas bajas.
- Los tiempos y posiciones solo viven en la escena y su interfaz. Se conserva la reducción de movimiento del sistema. Sin cambios en la baraja, las reglas, la IA, la persistencia ni el audio.
- Prueba local con Chromium táctil emulado en nueve tamaños de 320 × 568 a 1877 × 934. Partida controlada a 15 contra Melina con reducción de movimiento, exploración, acusación, desbloqueo del Diablo y regreso al menú.
- Pendiente de prueba en un celular físico. Algunas ilustraciones tienen naipes incorporados y los cambios de gesto todavía dependen de dibujos separados.

## 13 de diciembre de 2026 · Rama de prueba

El menú arranca un duelo contra Malena o Melina, a 30 o 15 puntos. Alfredo reparte y explica las reglas. Los siete sellos representan momentos de una sola madrugada. Las reglas, el mazo, el orden de mano y los puntos los sigue resolviendo el motor existente.

### Decisiones para probar

- El reloj va de 00:00 a 05:00 con el mejor puntaje. El desenlace ocupa la última hora. Una revancha vuelve a abrir la misma noche. Pensar o explorar no consume tiempo.
- Al cruzar un múltiplo de cinco se ofrece una pausa al cierre de la mano. Si se cruzan varios a la vez se agrupan. El final tiene prioridad. Se puede seguir sin explorar.
- La rival elegida juega todo el partido principal. Una vez ganado, se puede elegir entre irse y quedarse. Sin gastar vidas se sale libre. Si se gastó alguna, la variante compartida requiere 60 de alma, descubrir una maniobra y encontrar el diario de Malena o el hilo de Melina.
- La apuesta de 15 de alma es opcional al aceptar el vale cuatro. La rival acepta en esta versión. La falta en el séptimo sello conserva el cálculo del motor y suma el riesgo de alma. El pacto de descanso muestra una carta en la siguiente mano.
- Mirar fijo repite un gesto. Las frases sobre bravas se verifican al cerrar la mano. Chamuyar cambia la propensión al farol durante esa mano. Una maniobra visible permite acusar durante 2,2 segundos. Hay señuelos. El resultado mueve el alma, sin manipular el reparto ni quitar puntos de truco.

<details>
<summary>Prueba interna de la ruta oculta de Alfredo</summary>

La condición es provisional. Está aislada en la función canRescue de src/game/night/story.ts. Ganar contra cualquiera de las dos, examinar el reloj y el contrato, y acertar una acusación en ese partido. El orden es libre. Una victoria directa por falta sin pruebas no abre la ruta. Las notas de otra partida no cuentan.

En la escena de cierre, elegir Preguntar por Alfredo. Se puede declinar. Aceptar inicia un duelo independiente contra el Diablo con el mismo objetivo. Se conserva el alma restante. Una derrota normal deja a Alfredo condenado. Ganar permite irse juntos.

</details>

### Mapa del cambio

- src/game/scenes/menuScene.ts carga recursos y pasa la rival y las reglas a la mesa.
- src/game/scenes/tableScene.ts conserva el ciclo de Phaser y consume la interfaz pública de TrucoMatch y BasicAi. Los botones de juego derivan de legalActions.
- src/game/night/ contiene la historia, la libreta, la reconstrucción del descanso, el escenario, las caras de las cartas y los estilos.
- public/arte/ contiene 21 láminas de tres columnas con 156 poses registrables, dos fondos fijos, la ira de Malena y las manos del jugador. Las secuencias usan una selección de las poses. El escenario responde a la preferencia de movimiento reducido.
- tests/night.test.ts cubre los hitos, los finales, las pruebas, el alma, el reloj y la recuperación.

### Datos locales

La mesa conserva en memoria el puntaje, las cartas, los intentos, los hallazgos, la rival y el historial necesario para reconstruir el último descanso. Se descartan al reiniciar la partida o recargar. La libreta del navegador guarda las últimas 80 notas de ese origen en reetruco.libreta.v1. Solo el juego las consulta. Se eliminan desde Libreta → Borrar notas o al limpiar los datos del sitio. Si el almacenamiento falla se mantiene la copia en memoria. No se agregaron servicios, autenticación ni telemetría.

### Verificación

Ejecutar npm ci, npm test y npm run build. Para probar con npm run dev, elegir cada rival, rotar el equipo en mitad de una mano, jugar una carta y responder un canto. Revisar las bazas, el ajuste de 320, 768 y 1024 píxeles, el zoom y la reducción de movimiento. Abrir una pausa, recorrer la sala y volver sin perder puntos ni repetir mano. Verificar las rutas con y sin pruebas y que no se muestre el desafío durante el duelo común.

### Pendiente

- Validar la condición definitiva de Alfredo y balancear las frecuencias, el final compartido y el costo de las apuestas. El familiar y las señas regionales no están desarrollados en esta versión.
- Sustituir los dorsos pintados de algunas poses por capas independientes. El conteo de dorsos en la interfaz y las cartas interactivas ya provienen del motor. Completar la animación articulada, los cuadros intermedios y el sonido ambiental.
- Medir memoria y tiempos de carga en móviles físicos. Vite señala el tamaño del paquete JavaScript con Phaser.
