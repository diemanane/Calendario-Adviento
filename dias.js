/* =====================================================================
   🎄 CONTENIDO DEL CALENDARIO — este es el ÚNICO archivo que tienes que tocar
   ---------------------------------------------------------------------
   - Cambia los textos entre comillas.
   - Para saltar de línea dentro de un texto usa \n  (y \n\n para párrafo nuevo).
   - {diasJuntos} se cambia solo por los días que lleváis juntos.
   - Las fotos van en la carpeta "fotos/" con el nombre que pone en cada día.
     Si falta una foto, simplemente no se muestra (ella no verá nada raro).
   - Tipos disponibles: carta, foto, cancion, video, vale, quiz, memory,
     pista, regalo.
   - En "quiz", "correcta" es la posición de la respuesta buena: 0 = primera,
     1 = segunda, 2 = tercera.
   - En "pista", puedes aceptar varias respuestas separándolas con |
   - Para PROBAR la web sin que cuente como abierta:
       https://TU-WEB/?prueba=elfo-secreto&hoy=5   (simula que es 5 de diciembre)
   ===================================================================== */

const CONFIG = {
  nombre: "Alexandra",
  firma: "Con todo mi amor, Diego ❤️",
  contrasena: "IIMMXXIII",
  pistaContrasena: "Pista: ¿Qué pone en la pulsera que me regalaste? 🤍",
  clavePrueba: "elfo-secreto",
  aniversario: "2023-01-01",
  anio: 2026,
  zonaHoraria: "Europe/Madrid",
};

/* 🎁 Regalos físicos (unos 25-30 € en total):
   - Día 3  → ingredientes para la cena de pasta (vale)       ~5 €
   - Día 6  → chocolate con churros al recogerla del trabajo  ~6-8 €
   - Día 8  → vale de sushi (se paga cuando lo canjee)
   - Día 9  → guantes o bufanda                               ~5-8 €
   - Día 13 → vale de Solo en Casa: palomitas + Coca-Cola     ~4 € (cuando lo canjee)
   - Día 15 → la carta del día escrita a mano                 0 €
   - Día 17 → una flor o un ramito pequeño                    ~3-5 €
   - Día 20 → una foto vuestra impresa y enmarcada            ~6-8 €
   - Día 22 → una moneda grande de chocolate (el "Gordo")     ~1-2 €
   - Día 24 → una hucha para "nuestros viajes"                ~8-10 €
*/

const DIAS = {
  1: {
    tipo: "carta",
    titulo: "¡Bienvenida, amor!",
    texto: "Hoy empieza diciembre… y también tu calendario de Adviento 🎄\n\nHasta Nochebuena, cada día se abrirá una casilla nueva. Algunas tienen cartas, otras fotos, canciones, juegos… y alguna sorpresa de verdad 😏\n\nSolo hay una regla: no se puede abrir una casilla antes de su día. Lo he intentado yo y no funciona \n\nY como hoy es 1 de diciembre, el Día Nacional de Rumanía: La mulți ani, România! Gracias por haberme dado a la mejor persona de este mundo.\n\nPor cierto, hoy llevamos {diasJuntos} días juntos. Y aún quiero muchísimos más.",
  },
  2: {
    tipo: "cancion",
    titulo: "Nuestra canción",
    spotify: "https://open.spotify.com/track/3fVnlF4pGqWI9flVENcT28",
    texto: "No podía empezar con otra. Cada vez que suena Wildest Dreams pienso en ti, así que hoy te toca escucharla pensando en mí 🎶\n\nSay you'll remember me… como si pudiera olvidarte, amor.",
  },
  3: {
    tipo: "vale",
    titulo: "Rasca y gana",
    vale: "Una cena de pasta cocinada por mí",
    condiciones: "Tú eliges la receta (carbonara, boloñesa, al pesto…). Yo cocino y friego. Válido hasta el 10 de enero.",
  },
  4: {
    tipo: "foto",
    titulo: "Tu primera vez en Retascón",
    imagen: "fotos/retascon.jpeg",
    texto: "Una de mis fotos favoritas del mundo.\n\nTraerte a mi pueblo y verte ahí, sentí que todo estaba en su sitio, porque estabamos juntos",
  },
  5: {
    tipo: "quiz",
    titulo: "¿Cuánto sabes de nosotros?",
    preguntas: [
      { pregunta: "¿Dónde nos conocimos?", opciones: ["En la Ribera del Ebro", "En la fiesta de Nochevieja del parque de atracciones", "En el Pilar"], correcta: 1 },
      { pregunta: "¿Qué me pasó después de nuestra primera cita?", opciones: ["Me perdí volviendo a casa", "Me puse malo del frío que hizo", "No pude dormir de los nervios"], correcta: 1 },
      { pregunta: "¿Dónde fuimos a cenar por primera vez?", opciones: ["TikTak", "El Foso", "Un kebab"], correcta: 0 },
      { pregunta: "¿Cómo se llama de verdad el restaurante al que yo siempre llamo «El Foso»?", opciones: ["El Pozo", "El Foco", "El Foro"], correcta: 2 },
      { pregunta: "¿Qué decimos siempre en vez de «pues»?", opciones: ["Posssss", "Puesss", "Pos vale"], correcta: 0 },
      { pregunta: "¿Adónde viniste por sorpresa por mi cumpleaños?", opciones: ["Madrid", "Logroño", "Sevilla"], correcta: 2 },
    ],
    premio: "Da igual cuántas hayas acertado: te has ganado un abrazo de un minuto entero en cuanto nos veamos 🤗",
  },
  6: {
    tipo: "regalo",
    titulo: "Moș Nicolae ha pasado por aquí",
    texto: "En Rumanía, la noche del 5 al 6 de diciembre Moș Nicolae deja dulces en las botas de los que se han portado bien… y tú te has portado muy bien 🥾✨\n\nAsí que este año tu Moș Nicolae soy yo. Pero en vez de dulces en la bota… hoy, cuando te recoja del trabajo, te invito a chocolate con churros ☕🍫",
  },
  7: {
    tipo: "carta",
    titulo: "7 cosas que me encantan de ti",
    texto: "1. La paz que me das. Contigo todo está más tranquilo.\n2. El cariño y el cuidado que le pones a todo lo que haces.\n3. La fuerza que tienes para seguir adelante, pase lo que pase.\n4. Tu valentía. Me inspira muchísimo.\n5. Tu sonrisa. Ya sabes lo que me hace.\n6. Tu forma de ser, tal cual, sin cambiar nada.\n7. Todo el cariño que me das cada día.\n\n(Y podría seguir, pero hoy es día 7 😌)",
  },
  8: {
    tipo: "vale",
    titulo: "Rasca y gana",
    vale: "Una cena de sushi a gastos pagados 🍣",
    condiciones: "Por aguantar tres días seguidos trabajando como una campeona 💪 Tú eliges el día y el sitio; yo invito.",
  },
  9: {
    tipo: "carta",
    titulo: "La historia de un 2 de enero",
    texto: "Nos conocimos en Nochevieja y al día siguiente ya quería volver a verte. El día 2 quedamos para dar una vuelta por la Ribera del Ebro.\n\nEstábamos los dos nerviosísimos, y hacía un frío que no era normal. Tanto que al día siguiente me puse malo 🤧\n\nPero te digo una cosa: volvería a pasar ese frío y ese catarro mil veces más si al final del camino estás tú.\n\nP.D.: Para que esta vez no pase frío ninguno de los dos, la próxima vez que nos veamos te daré algo calentito 🧣",
  },
  10: {
    tipo: "vale",
    titulo: "Rasca y gana",
    vale: "Un paseo por la Ribera… esta vez bien abrigados",
    condiciones: "Incluye chocolate caliente (o café) para entrar en calor. Prometo no ponerme malo esta vez 🤧 Válido hasta el 10 de enero.",
  },
  11: {
    tipo: "cancion",
    titulo: "Tu canción favorita",
    spotify: "https://open.spotify.com/track/6jVCPLg3AZaM7tXAzpXBcG",
    texto: "Si hay una canción que es tuya, es esta. Ponla bien alto y cántala como tú sabes 🎤\n\nY yo también te hago una promesa: seguir haciéndote sonreír todos los días que pueda.",
  },
  12: {
    tipo: "pista",
    titulo: "Adivinanza del día",
    adivinanza: "Soy un restaurante de Zaragoza con nombre romano,\npero alguien siempre me cambia una letra\ny me convierte en el agujero con agua que rodea un castillo.\n¿Cómo me llama Diego? 🏰",
    solucion: "foso",
    pistaExtra: "No es «El Foro»… es como lo digo yo 😅",
    texto: "😂 ¡Exacto! El Foso (digo… El Foro).\n\nYa sé que nunca lo voy a decir bien… pero tú tampoco vas a dejar nunca de reírte cuando lo digo, y eso me encanta ❤️",
  },
  13: {
    tipo: "quiz",
    titulo: "Quiz: Solo en Casa",
    preguntas: [
      { pregunta: "¿Cómo se llama el niño protagonista?", opciones: ["Kevin", "Kyle", "Kenny"], correcta: 0 },
      { pregunta: "¿A qué ciudad se va la familia sin él?", opciones: ["Londres", "París", "Roma"], correcta: 1 },
      { pregunta: "¿Qué hace Kevin cuando se echa la loción de afeitar?", opciones: ["Se ríe", "Estornuda", "Grita"], correcta: 2 },
    ],
    premio: "Has ganado un VALE por una noche de Solo en Casa 🎬 con mantita, palomitas y Coca-Cola 🍿🥤\n\nCanjeable cuando acabemos con los estudios y el trabajo. Haz captura de pantalla para no perderlo 😉",
  },
  14: {
    tipo: "foto",
    titulo: "La sorpresa de Sevilla",
    imagen: "fotos/sevilla.jpeg",
    texto: "Mi cumpleaños en Sevilla, cuando apareciste por sorpresa.\n\nNo sé si te lo he dicho bien alguna vez: fue uno de los mejores regalos que me han hecho nunca. Cruzarte media España solo para verme sonreír… eso eres tú.",
  },
  15: {
    tipo: "carta",
    titulo: "Lo que aún no te he dicho",
    texto: "A veces pienso en todo lo que has pasado y en cómo sigues adelante, siempre con esa fuerza y esa valentía. Te admiro muchísimo, amor, aunque no te lo diga tanto como debería.\n\nZaragoza, Logroño, Madrid, Sevilla, Retascón… Da igual dónde estemos: si estás tú, estoy en casa.\n\nGracias por la paz que me das, por cuidarme como lo haces y por quererme tal como soy.\n\nTe iubesc ❤️\n\nP.D.: Esta carta no se queda solo en la pantalla. Te la he escrito a mano, y te la daré la próxima vez que nos veamos ✍️",
  },
  16: {
    tipo: "vale",
    titulo: "Rasca y gana",
    vale: "Un día entero en el que yo digo a todo que sí",
    condiciones: "Tú organizas el plan, yo no me quejo. Válido hasta el 6 de enero.",
  },
  17: {
    tipo: "foto",
    titulo: "La boda de tu prima",
    imagen: "fotos/boda.jpeg",
    texto: "El día que te tocó el ramo 💐\n\nDicen que la que lo coge es la siguiente… Yo solo digo que me parece una tradición muy seria y que hay que respetarla 👀😏\n\nY por si acaso, la próxima vez que nos veamos tendrás otro ramo. Este te lo doy yo 💐😉",
  },
  18: {
    tipo: "cancion",
    titulo: "Para un viernes",
    spotify: "https://open.spotify.com/track/7KycPEpja6c9Dk2qWbNBzN",
    texto: "Hoy no nos vemos, así que te mando un poquito de Melendi para que me eches de menos (pero poco) 🎶\n\nMañana, más.",
  },
  19: {
    tipo: "pista",
    titulo: "¿Adónde iremos?",
    adivinanza: "Nueve islas en mitad del Atlántico,\nverdes, con lagos dentro de volcanes\ny más vacas que personas.\nEstán en tu lista de viajes… ¿cuáles son? 🌋",
    solucion: "azores|azoras",
    pistaExtra: "Son portuguesas",
    texto: "¡Las Azores! 🌋💚\n\nGuarda bien esta palabra en la cabeza… El día 24 entenderás por qué 😉",
  },
  20: {
    tipo: "regalo",
    titulo: "Algo para verlo cada día",
    texto: "Hoy tu regalo no está en la pantalla 📸\n\nLa próxima vez que nos veamos te daré una de nuestras fotos favoritas, impresa y enmarcada, para que la veas cada día y te acuerdes de lo bonito que es estar juntos ❤️",
  },
  21: {
    tipo: "vale",
    titulo: "Segunda oportunidad 💚",
    vale: "Volver a ver El Grinch… y esta vez DESPIERTO",
    condiciones: "Sé que dijiste que no la volvíamos a ver juntos, pero merezco una segunda oportunidad 🥺 Si me vuelvo a dormir, ganas automáticamente una discusión (aunque no tengas razón) 😂 Válido hasta el 10 de enero.",
  },
  22: {
    tipo: "carta",
    titulo: "Hoy es la Lotería…",
    texto: "…y todo el mundo está pendiente del Gordo 🎱\n\nPero a mí ya me tocó hace tiempo: el 1 de enero de 2023, en una fiesta de Nochevieja en el parque de atracciones de Zaragoza.\n\nEl mejor premio que me ha tocado nunca. Y sin comprar décimo 😌❤️\n\nPero hoy tú también te mereces tu Gordo: la próxima vez que nos veamos te daré uno de chocolate 🪙🍫",
  },
  23: {
    tipo: "carta",
    titulo: "Nuestra lista de sitios pendientes",
    texto: "Hasta ahora hemos estado en Logroño, en Madrid, en Sevilla, en Retascón… y todos esos sitios ya son un poco nuestros.\n\nPero sé que tú sueñas con mucho más:\n🌋 Las Azores\n🏝️ Zanzíbar\n🗾 Japón\n…y todos los que se te ocurran.\n\nMañana es el último día. Y creo que ya te imaginas por dónde van los tiros 😉",
  },
  24: {
    tipo: "regalo",
    titulo: "¡Feliz Nochebuena, amor!",
    texto: "Hemos llegado al final 🎄\n\nTu regalo es una hucha. Pero no una hucha cualquiera: es la hucha de NUESTROS VIAJES. Azores, Zanzíbar, Japón… Vamos a ir llenándola juntos, poco a poco, hasta que podamos cumplir esos sueños uno a uno. Ya lleva la primera moneda 🪙✈️\n\nGracias por estos casi cuatro años. Dentro de nada, el 1 de enero, hacemos 4 desde aquella Nochevieja en la que todo empezó. {diasJuntos} días contigo y no cambiaría ni uno.\n\nGracias por la paz, por el cariño, por cuidarme, por tu sonrisa, por ser tan valiente y por elegirme cada día.\n\nCrăciun fericit, iubirea mea. Te iubesc ❤️\n\nDiego",
  },
};
