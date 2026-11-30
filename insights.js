/* ============================================================
   TRAMAS PERCEPTUALES · insights.js
   El recorrer como una negociación perceptual.
   Base interpretativa de los registros de 2026.
   Depende de data.js; no modifica datos, DOM ni geometría.
   ============================================================ */
(() => {
  "use strict";
  const IDS = ["seguridad", "luminosidad", "transitabilidad", "actividad"];
  const LABEL = { seguridad: "seguridad", luminosidad: "luminosidad", transitabilidad: "transitabilidad", actividad: "actividad urbana" };
  const FAVOR = { seguridad: "la confianza en el recorrido", luminosidad: "la visibilidad del entorno", transitabilidad: "la facilidad de desplazamiento", actividad: "la valoración de la vida urbana" };
  const AVOID = { seguridad: "la percepción de inseguridad", luminosidad: "las dificultades de iluminación", transitabilidad: "las dificultades para desplazarse", actividad: "la valoración desfavorable de la actividad urbana" };
  // Reutilizar el formateador en todas las lecturas porcentuales.
  const percentFormatter = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });
  const fmt = n => percentFormatter.format(n);
  const pct = n => n == null ? "sin registros" : `${fmt(n * 100)} %`;
  const join = a => a.length < 2 ? (a[0] || "") : `${a.slice(0, -1).join(", ")} y ${a.at(-1)}`;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const where = c => c.cityId === "all" && !c.date ? "En los recorridos portuarios estudiados" : `En ${c.place}`;
  const direction = r => !r?.total ? 0 : Math.sign(r.positive - r.negative);
  const signature = s => IDS.map(id => { const r = s.records.find(x => x.id === id); return r ? `${r.positive}/${r.negative}` : "?"; }).join(" ");
  const scopedKey = c => c.streetId === "general" ? c.cityId : `${c.cityId}/${c.streetId}`;
  // Los perfiles de data.js ya contienen los conteos necesarios para una firma.
  const profileSignature = profile => IDS.map(id => `${Number(profile.positive[id] || 0)}/${Number(profile.negative[id] || 0)}`).join(" ");
  const tensionKey = (a, b) => IDS.filter(id => id === a || id === b).join("|");
  /* 01. Hallazgos acumulados redactados a partir de los conteos.
     Orden de evidencia: seguridad, luminosidad, transitabilidad, actividad.
     La firma evita reutilizar una lectura histórica si cambian sus registros. */
  const SCOPES = {
    all: {
      signature: "43/192 65/51 135/91 133/55",
      text: "En los recorridos portuarios estudiados, la posibilidad de caminar no equivale a la confianza en hacerlo. Ambas ciudades presentan una transitabilidad mayoritariamente favorable y una seguridad predominantemente desfavorable; en cambio, la actividad urbana se valora favorablemente en Valparaíso y desfavorablemente en Buenos Aires. El recorrer aparece como una negociación entre condiciones de paso y percepciones del entorno, no como una decisión determinada por una sola variable.",
      variable: ["La inseguridad es una tensión compartida: predomina en las fichas de seguridad de ambos territorios, aun cuando otras dimensiones del recorrido son favorables.", "La visibilidad recibe más valoraciones favorables que desfavorables en ambas campañas, pero por sí sola no permite caracterizar un trayecto como seguro.", "La facilidad de desplazamiento es favorable en ambas ciudades en proporciones casi iguales; las fichas sugieren que la posibilidad física de recorrer es una dimensión diferenciada de la confianza.", "La actividad urbana distingue a las campañas: tiene un balance favorable en Valparaíso y desfavorable en Buenos Aires. La presencia de movimiento no tiene un significado perceptual uniforme."]
    },
    valparaiso: {
      signature: "36/163 47/41 108/73 117/32",
      text: "En Valparaíso, la vitalidad urbana y la facilidad de desplazamiento configuran una experiencia favorable del recorrido, especialmente en Serrano, pero conviven con un fuerte predominio de inseguridad. El equilibrio casi exacto del conjunto oculta contrastes entre calles: la preferencia en Serrano y la evitación en Cochrane y Blanco. La lectura del territorio exige distinguir dónde se recorre y qué dimensión se está valorando.",
      variable: ["La seguridad constituye la tensión más persistente de la campaña: las seis jornadas presentan más fichas negativas que positivas en esta dimensión.", "La luminosidad mantiene un balance cercano al equilibrio; el contraste entre calles impide considerarla una condición favorable homogénea del Barrio Puerto.", "La transitabilidad es favorable en el conjunto, pero Serrano y Errázuriz contrastan con las dificultades registradas en Cochrane y Blanco.", "La actividad urbana es una dimensión favorable del territorio, con una concentración muy marcada en Serrano (96 de las 117 fichas positivas de actividad). Su significado cambia según la calle."]
    },
    buenosAires: {
      signature: "7/29 18/10 27/18 16/23",
      text: "En Buenos Aires, la facilidad de desplazamiento y la luminosidad ofrecen una lectura favorable, pero la seguridad y la actividad urbana se inclinan hacia la evitación. La posibilidad de recorrer no basta para producir una percepción favorable del entorno. Las tres jornadas muestran además que las condiciones valoradas pueden cambiar de signo, por lo que esta lectura corresponde a la campaña observada y no a una característica permanente de la ciudad.",
      variable: ["La inseguridad predomina en las tres jornadas de Buenos Aires. El descenso de las fichas negativas entre el 19 y el 21/11 no elimina ese predominio.", "La luminosidad pasa de un equilibrio de fichas el 19 y 20/11 a un balance favorable el 21/11. La visibilidad adquiere mayor peso en la última jornada.", "La transitabilidad tiene balance favorable en el acumulado, aunque el 21/11 se invierte: poder recorrer aparece como una condición variable entre jornadas.", "La actividad urbana no funciona como un atractivo uniforme: su balance es desfavorable en el conjunto, pero Azopardo constituye una excepción favorable."]
    },
    "valparaiso/serrano": {
      signature: "17/31 25/5 47/7 96/1",
      text: "En Serrano, el carácter favorable del recorrido se construye principalmente desde la actividad urbana, acompañada por la facilidad de paso y la luminosidad. Es la calle con mayor proporción de fichas positivas de Valparaíso. Sin embargo, las valoraciones de seguridad siguen siendo mayoritariamente negativas: la vitalidad del lugar no equivale a una percepción de protección.",
      variable: ["La inseguridad permanece como contrapunto a la preferencia general de Serrano; el balance favorable de la calle no debe confundirse con confianza en el trayecto.", "La luminosidad es una dimensión claramente favorable de Serrano y forma parte de una lectura del espacio distinta de la seguridad.", "La facilidad de paso recibe un respaldo favorable consistente en todas las jornadas de Serrano, reforzando su perfil como recorrido preferido en las fichas.", "La actividad urbana es el rasgo perceptual distintivo de Serrano: 96 fichas favorables frente a una desfavorable. Su peso configura buena parte de la preferencia registrada."]
    },
    "valparaiso/cochrane": {
      signature: "3/43 3/20 10/34 13/2",
      text: "En Cochrane, la evitación no se limita a la inseguridad: las dificultades de tránsito y las valoraciones desfavorables de luminosidad conforman una tensión simultánea. La actividad urbana conserva una lectura favorable, pero no revierte el balance general de ninguna jornada. La calle muestra que la presencia de vida urbana puede coexistir con condiciones de recorrido desfavorables.",
      variable: ["La seguridad es una tensión sostenida en Cochrane: las seis jornadas presentan un balance desfavorable de esta variable.", "La luminosidad recibe más fichas negativas en cada jornada de Cochrane; la legibilidad visual del entorno forma parte de su perfil de evitación.", "Las dificultades para desplazarse predominan en las seis jornadas de Cochrane. El problema perceptual del recorrido no se reduce a la seguridad.", "La actividad urbana constituye una excepción favorable dentro de Cochrane. Su valoración contrasta con el balance negativo de la calle en todas las jornadas."]
    },
    "valparaiso/blanco": {
      signature: "1/56 1/7 15/24 2/7",
      text: "En Blanco, la evitación es transversal a las cuatro variables y se mantiene durante toda la campaña. La inseguridad alcanza 56 fichas negativas frente a una positiva; incluso la transitabilidad, que reúne gran parte de las escasas valoraciones favorables, conserva un balance desfavorable. El recorrido presenta una acumulación de tensiones, no una dificultad aislada.",
      variable: ["La seguridad es el aspecto más crítico de Blanco: casi todas las fichas de esta dimensión son negativas, y no hay una jornada con balance favorable.", "La luminosidad también se inclina hacia la evitación en el acumulado, aunque cuenta con pocas fichas y no todas las jornadas tienen registros de esta variable.", "La transitabilidad aporta la mayoría de las fichas favorables de Blanco, pero sus propias valoraciones negativas predominan. La posibilidad de paso es limitada en la lectura perceptual del conjunto.", "La actividad urbana tiene pocas fichas y un balance desfavorable; no constituye el contrapeso favorable que se observa en Serrano o Cochrane."]
    },
    "valparaiso/errazuriz": {
      signature: "15/33 18/9 36/8 6/22",
      text: "En Errázuriz, la preferencia y la evitación se mantienen próximas. La facilidad de desplazamiento y la luminosidad configuran un perfil de paso favorable, mientras la seguridad y la actividad urbana concentran valoraciones desfavorables. La calle aparece como un recorrido funcional cuya valoración no coincide necesariamente con la de su ambiente urbano.",
      variable: ["La seguridad permanece desfavorable en el acumulado de Errázuriz, a pesar de que el recorrido recibe una valoración general casi equilibrada.", "La luminosidad se inclina hacia la preferencia, complementando la valoración favorable de la facilidad de paso en esta calle.", "La transitabilidad es favorable en las seis jornadas de Errázuriz. La continuidad del recorrido emerge como su dimensión positiva más consistente.", "La actividad urbana presenta balance negativo en las seis jornadas de Errázuriz, a diferencia de Serrano. La vida urbana no se valora del mismo modo en todos los recorridos."]
    },
    "buenosAires/paseoColon": {
      signature: "1/6 5/2 9/5 7/9",
      text: "En Avenida Paseo Colón, el equilibrio exacto entre preferencia y evitación reúne dos lecturas distintas: la facilidad de paso y la luminosidad son favorables, mientras seguridad y actividad urbana son desfavorables. El recorrido puede ofrecer condiciones de tránsito valoradas positivamente sin que el entorno completo resulte igualmente favorable.",
      variable: ["La seguridad se inclina hacia la evitación en Paseo Colón; el equilibrio general de la avenida no expresa equilibrio en esta dimensión.", "La luminosidad es favorable en el acumulado de Paseo Colón, aunque el 20/11 presenta un empate de fichas positivas y negativas.", "La facilidad de paso aporta una lectura favorable del recorrido, pero el 21/11 su balance se invierte; no es una condición perceptual estable entre las tres jornadas.", "La actividad urbana cambia de signo entre jornadas: favorable el 19 y 21/11 y desfavorable el 20/11. Su significado no es uniforme en esta avenida."]
    },
    "buenosAires/azopardo": {
      signature: "1/11 2/3 5/4 6/1",
      text: "En Azopardo, la seguridad configura una tensión dominante que contrasta con la actividad urbana y, en menor medida, con la facilidad de paso. Las fichas favorables de actividad se concentran el 19/11; la mejora del balance general el 21/11 se apoya en luminosidad y transitabilidad, no en seguridad. La preferencia cambia de composición entre jornadas.",
      variable: ["La inseguridad se mantiene desfavorable en las tres jornadas de Azopardo, incluso cuando el balance general de la calle pasa a ser favorable el 21/11.", "La luminosidad cambia de un balance desfavorable al comienzo de la campaña a uno favorable el 21/11; su lectura depende de la jornada.", "La transitabilidad pasa de un balance desfavorable el 19/11 a uno favorable en las dos jornadas siguientes, configurando una transformación del perfil del recorrido.", "La actividad urbana favorable se concentra en la primera jornada; el 20 y 21/11 no hay fichas de actividad, lo que no permite interpretar esas fechas como una pérdida efectiva de vida urbana."]
    },
    "buenosAires/ingenieroHuergo": {
      signature: "2/7 3/0 7/7 0/6",
      text: "En Av. Ingeniero Huergo, la luminosidad aporta una pequeña base favorable, pero la seguridad y la actividad urbana se inclinan hacia la evitación. El equilibrio acumulado de transitabilidad oculta una inversión: pasa de una lectura favorable las dos primeras jornadas a una desfavorable el 21/11. La posibilidad de desplazarse aparece como una condición cambiante, no como un atributo estable de la avenida.",
      variable: ["La seguridad presenta predominio negativo en Ingeniero Huergo durante las tres jornadas, aunque su volumen de fichas disminuye después del 19/11.", "La luminosidad registra una ficha positiva en cada jornada y ninguna negativa. Es una señal favorable de alcance reducido, no evidencia suficiente para caracterizar toda la avenida.", "El equilibrio de transitabilidad (7 positivas y 7 negativas) oculta una inversión temporal: la última jornada reúne seis fichas negativas frente a dos positivas.", "Las seis fichas de actividad urbana son desfavorables, sin registros positivos. Esta dimensión no aporta un contrapeso favorable a la lectura de evitación."]
    },
    "buenosAires/aliciaMoreau": {
      signature: "3/5 8/5 6/2 3/7",
      text: "En Av. Alicia Moreau de Justo, la luminosidad y la facilidad de desplazamiento sostienen el balance favorable por un margen mínimo. La seguridad y la actividad urbana se inclinan hacia la evitación. La última jornada transforma el balance general de la calle, mostrando que una lectura favorable puede emerger de una composición diferente de variables.",
      variable: ["La seguridad pasa de un balance desfavorable las dos primeras jornadas a uno favorable el 21/11, aunque el acumulado conserva más fichas negativas.", "La luminosidad pasa de dos jornadas equilibradas a una favorable el 21/11; esta dimensión contribuye al cambio del perfil perceptual de la avenida.", "La transitabilidad es favorable en las dos primeras jornadas y desfavorable en la última. El balance acumulado no refleja por sí solo esa inversión.", "La actividad urbana es desfavorable en las dos primeras jornadas y favorable el 21/11. La dimensión cambia de signo junto al balance general de la avenida."]
    }
  };
  /* 02. Lecturas de jornadas territoriales (sin mezclar campañas). */
  const DAYS = {
    "valparaiso/27/10": ["10/27 11/8 13/12 11/7", "La facilidad de paso, la luminosidad y la actividad urbana aportan una base de preferencia, pero la inseguridad pesa más en la lectura de evitación. El recorrido comienza con una tensión entre posibilidad de caminar y confianza."],
    "valparaiso/05/11": ["5/26 8/5 19/14 20/5", "La actividad urbana y la transitabilidad ganan presencia favorable respecto al 27/10, mientras disminuye el peso de la seguridad positiva. El balance pasa a la preferencia sin que la inseguridad deje de predominar."],
    "valparaiso/06/11": ["7/27 7/5 21/12 22/7", "La actividad urbana y la facilidad de paso mantienen una presencia favorable próxima entre sí. La preferencia general continúa, pero no se traduce en una valoración favorable de seguridad."],
    "valparaiso/08/11": ["6/38 4/16 13/9 11/4", "La inseguridad y la luminosidad desfavorable coinciden con una reducción de las fichas favorables de actividad y transitabilidad. La jornada concentra el mayor desequilibrio hacia la evitación de Valparaíso: la lectura del entorno cambia en varias dimensiones a la vez."],
    "valparaiso/13/11": ["4/25 7/5 18/13 20/5", "La recuperación de la actividad urbana favorable y de la facilidad de paso devuelve el balance a una situación casi equilibrada. La inseguridad sigue presente; la recuperación no implica una mejora uniforme del recorrido."],
    "valparaiso/15/11": ["4/20 10/2 24/13 33/4", "La actividad urbana y la transitabilidad alcanzan sus mayores conteos favorables de la campaña. La última jornada se inclina claramente hacia la preferencia, aunque las fichas de seguridad siguen siendo predominantemente negativas."],
    "buenosAires/19/11": ["3/16 4/4 11/6 10/9", "La facilidad de paso ofrece una base favorable y la actividad urbana se aproxima al equilibrio. La inseguridad domina la evitación, mostrando que las condiciones de tránsito y la confianza reciben valoraciones distintas."],
    "buenosAires/20/11": ["0/8 5/5 10/2 1/9", "La actividad urbana pierde su balance favorable y no aparecen fichas positivas de seguridad. La transitabilidad permanece favorable, pero no basta para invertir el balance de evitación de la jornada."],
    "buenosAires/21/11": ["4/5 9/1 6/10 5/5", "La luminosidad adquiere una valoración claramente favorable y la seguridad se acerca al equilibrio, mientras la transitabilidad pasa a ser desfavorable. El giro hacia la preferencia no significa que todas las dimensiones del recorrido hayan mejorado."]
  };
  // En cada jornada, la zona elegida cambia el énfasis interpretativo.
  const DAY_ZONES = {
    "valparaiso/27/10": ["La transitabilidad y la luminosidad aportan una base favorable, pero la facilidad para recorrer no implica confianza: el balance general aún se inclina hacia la evitación.", "La inseguridad concentra la tensión de esta jornada. Su predominio contrasta con las fichas favorables de paso e iluminación, revelando que poder caminar y percibir protección son lecturas distintas."],
    "valparaiso/05/11": ["La actividad urbana gana protagonismo junto a la transitabilidad. La preferencia registrada aumenta aunque las fichas positivas de seguridad pierdan presencia: el cambio favorable no es uniforme.", "La seguridad sigue concentrando la evitación, pese al aumento del peso de la actividad urbana favorable. La vitalidad no equivale a protección percibida."],
    "valparaiso/06/11": ["La actividad urbana y la facilidad de paso mantienen una valoración favorable muy próxima. La preferencia se configura desde la combinación de ambas dimensiones, sin un balance favorable de seguridad.", "La inseguridad sigue siendo el principal contrapunto al balance general favorable. Las dificultades de tránsito también aparecen, por lo que la lectura positiva del recorrido no es homogénea."],
    "valparaiso/08/11": ["La facilidad de paso conserva un balance favorable incluso en la jornada de mayor desequilibrio negativo. La posibilidad física de caminar no impide una valoración general de evitación.", "La inseguridad y la luminosidad desfavorable ganan peso simultáneamente respecto al 06/11. La evitación no se concentra en una sola dimensión; también cambia la lectura de visibilidad del entorno."],
    "valparaiso/13/11": ["La recuperación de actividad urbana y transitabilidad favorables permite reconocer un giro en la composición de las fichas respecto al 08/11. La seguridad permanece como contrapunto.", "Disminuye el peso negativo de seguridad y luminosidad respecto al 08/11, pero la inseguridad continúa predominando. El retorno al equilibrio general no borra esta tensión."],
    "valparaiso/15/11": ["La actividad urbana alcanza su mayor conteo favorable y se acompaña de una transitabilidad también favorable. La preferencia de esta jornada se vincula a la valoración del movimiento y del paso, no a una seguridad favorable.", "La inseguridad mantiene el mayor conteo negativo, aunque pierde peso respecto al 13/11. La jornada termina con una lectura general favorable, sin que desaparezcan las valoraciones de evitación."],
    "buenosAires/19/11": ["La facilidad de paso y la actividad urbana ofrecen una base de preferencia. La inseguridad, sin embargo, configura una lectura opuesta del mismo conjunto de recorridos.", "La seguridad concentra la evitación de la primera jornada. La valoración desfavorable no implica que caminar sea percibido como difícil en todas las dimensiones."],
    "buenosAires/20/11": ["La transitabilidad es la principal dimensión favorable, pero su peso no compensa la valoración desfavorable de seguridad y actividad urbana. La facilidad de paso no garantiza una lectura general de preferencia.", "La actividad urbana se inclina hacia la evitación y no hay fichas favorables de seguridad. El entorno recibe una lectura desfavorable aun cuando la facilidad de desplazamiento conserva un balance positivo."],
    "buenosAires/21/11": ["La luminosidad pasa a destacar favorablemente y la seguridad se aproxima al equilibrio. El giro hacia la preferencia no implica una mejora de todas las dimensiones: la transitabilidad se vuelve desfavorable.", "La transitabilidad reemplaza a la seguridad como la dimensión con más fichas negativas. La evitación cambia de composición, pese al giro favorable del balance general."]
  };
  /* 03. Relaciones semánticas: se aplican solo si los balances las respaldan. */
  const TENSIONS = {
    "seguridad|luminosidad": "La visibilidad del entorno y la confianza en el recorrido no son equivalentes.",
    "seguridad|transitabilidad": "La posibilidad de desplazarse no equivale a sentirse seguro al hacerlo.",
    "seguridad|actividad": "La valoración de la vida urbana no equivale a una percepción de protección.",
    "luminosidad|transitabilidad": "Las condiciones de visibilidad y de desplazamiento configuran dimensiones distintas del recorrido.",
    "luminosidad|actividad": "La valoración de la visibilidad no coincide necesariamente con la del movimiento urbano.",
    "transitabilidad|actividad": "Las condiciones de paso y la valoración de la vida urbana no se comportan del mismo modo."
  };
  function relationReading(c) {
    const rs = c.current.records.filter(r => r.total);
    const fav = rs.filter(r => direction(r) > 0), bad = rs.filter(r => direction(r) < 0);
    if (c.cityId === "all" && !c.date && c.campaigns.length === 2) {
      const contrast = rs.find(r => {
        const a = c.campaigns[0].accumulated?.records.find(x => x.id === r.id);
        const b = c.campaigns[1].accumulated?.records.find(x => x.id === r.id);
        return direction(a) * direction(b) === -1;
      });
      if (contrast) {
        const a = c.campaigns[0], b = c.campaigns[1];
        const r1 = a.accumulated.records.find(x => x.id === contrast.id), r2 = b.accumulated.records.find(x => x.id === contrast.id);
        const base = `${cap(LABEL[contrast.id])} tiene una valoración ${direction(r1) > 0 ? "favorable" : "desfavorable"} en ${a.name} y ${direction(r2) > 0 ? "favorable" : "desfavorable"} en ${b.name}. El significado perceptual de esta dimensión cambia entre las campañas.`;
        const shared = rs.find(r => r.id !== contrast.id && c.campaigns.every(x => direction(x.accumulated?.records.find(y => y.id === r.id)) === direction(r)) && direction(r));
        return base + (shared ? ` En contraste, ${LABEL[shared.id]} mantiene un balance ${direction(shared) > 0 ? "favorable" : "desfavorable"} en ambas.` : "");
      }
    }
    if (fav.length && bad.length) {
      // Seguridad como tensión interpretativa; luego el contraste más fuerte.
      // Buscar el máximo sin crear ni ordenar todos los pares; conservar el primer empate.
      let bestA, bestB, bestScore = -Infinity;
      for (const a of fav)
        for (const b of bad) {
          const score = Math.abs(a.positiveRatio - b.positiveRatio) + ((a.id === "seguridad" || b.id === "seguridad") ? .12 : 0);
          if (score > bestScore) {
            bestA = a;
            bestB = b;
            bestScore = score;
          }
        }
      const a = bestA, b = bestB;
      const key = tensionKey(a.id, b.id);
      return `${where(c)}, ${FAVOR[a.id]} recibe un balance favorable, mientras predomina ${AVOID[b.id]}. ${TENSIONS[key]}`;
    }
    if (fav.length > 1)
      return `${where(c)}, ${join(fav.map(r => FAVOR[r.id]))} convergen hacia la preferencia. La lectura favorable reúne más de una dimensión del recorrido.`;
    if (bad.length > 1)
      return `${where(c)}, ${join(bad.map(r => AVOID[r.id]))} coinciden en la evitación. La dificultad perceptual no se concentra en una única dimensión.`;
    if (rs.length === 1) return singleReading(c, rs[0]);
    if (fav.length || bad.length) {
      const r = (fav[0] || bad[0]);
      return `${where(c)}, ${LABEL[r.id]} se inclina hacia ${fav.length ? "la preferencia" : "la evitación"}, mientras las demás dimensiones con registros permanecen equilibradas. No se observa un balance uniforme.`;
    }
    return `${where(c)}, las dimensiones seleccionadas presentan balances equilibrados. Las fichas no permiten identificar una orientación predominante del recorrido.`;
  }
  function singleReading(c, r) {
    const sign = direction(r);
    const tail = r.total < 5 ? " El número de fichas es reducido; la lectura es puntual." : "";
    if (!sign)
      return `${where(c)}, las valoraciones de ${LABEL[r.id]} se reparten por igual entre preferencia y evitación; esta dimensión no orienta el recorrido en un solo sentido.${tail}`;
    return `${where(c)}, ${sign > 0 ? FAVOR[r.id] : AVOID[r.id]} configura una dimensión de ${sign > 0 ? "preferencia" : "evitación"} en los registros (${pct(sign > 0 ? r.positiveRatio : r.negativeRatio)} de sus fichas).${tail}`;
  }
  /* 04. Cambios: se comparan proporciones del total de cada jornada,
     exactamente como en las curvas de Síntesis perceptual. */
  function temporalReading(c, short = false) {
    if (!c.date || !c.previous.length) return "";
    const changes = c.changes.filter(d => Math.abs(d.percentagePointDelta) >= .05).sort((a, b) => Math.abs(b.percentagePointDelta) - Math.abs(a.percentagePointDelta));
    if (!changes.length) return "";
    const first = changes[0];
    const describe = d => `${LABEL[d.variable]} (${d.polarity === "positive" ? "preferencia" : "evitación"}) ${d.percentagePointDelta > 0 ? "gana" : "pierde"} ${fmt(Math.abs(d.percentagePointDelta))} pp`;
    const second = short ? null : changes.find(d => d.variable !== first.variable && Math.sign(d.percentagePointDelta) !== Math.sign(first.percentagePointDelta) && Math.abs(d.percentagePointDelta) >= 3);
    return `Respecto al ${first.from}, ${describe(first)}${!short && second ? ` mientras ${describe(second)}` : ""} del total diario. ${!short && second ? "El cambio modifica la composición perceptual, no necesariamente la experiencia de las mismas personas." : ""}`.trim();
  }
  function zoneReading(c, short) {
    const side = c.polarity, positive = side === "positive", kind = positive ? "preferencia" : "evitación";
    const active = c.current.records.filter(r => r[side] > 0).sort((a, b) => b[side] - a[side]);
    if (!active.length)
      return `${where(c)}, no se registraron fichas de ${kind} para esta selección${c.date ? " en esta jornada" : ""}. La ausencia de registros no demuestra ausencia de esa percepción.`;
    const opposite = positive ? "negative" : "positive";
    const leaders = active.filter(r => r[side] === active[0][side]);
    const concepts = leaders.map(r => positive ? FAVOR[r.id] : AVOID[r.id]);
    let text = `${where(c)}, ${join(concepts)} ${leaders.length === 1 ? "constituye" : "constituyen"} ${leaders.length === 1 ? "el principal componente" : "los principales componentes"} de ${kind} ${c.date ? "en esta jornada" : "en la selección"}.`;
    const other = c.current.records.filter(r => r[opposite] > 0).sort((a, b) => b[opposite] - a[opposite]);
    const distinct = other.find(r => !leaders.some(a => a.id === r.id));
    if (distinct && !short) {
      const key = tensionKey(leaders[0].id, distinct.id);
      text += ` Al mismo tiempo, ${positive ? AVOID[distinct.id] : FAVOR[distinct.id]} aparece en las fichas ${positive ? "negativas" : "positivas"}. ${TENSIONS[key] || "El balance de la jornada reúne apreciaciones contrapuestas."}`;
    } else if (c.current.records.length === 1) {
      const r = active[0];
      text = `${where(c)}, ${r[side] === 1 ? "la única ficha" : `las ${r[side]} fichas`} de ${kind} de ${LABEL[r.id]} ${r[opposite] > r[side] ? (r[side] === 1 ? "no revierte" : "no revierten") + " el predominio de la polaridad contraria" : r[opposite] === r[side] ? (r[side] === 1 ? "equilibra" : "equilibran") + " las valoraciones de la polaridad contraria" : (r[side] === 1 ? "predomina" : "predominan") + " sobre las de la polaridad contraria"}.`;
      if (r.total < 5)
        text += " La lectura es puntual por el reducido número de fichas.";
    }
    else if (short && distinct)
      text += ` Coexiste con ${positive ? AVOID[distinct.id] : FAVOR[distinct.id]}.`;
    const prev = temporalReading(c, short);
    // En tarjetas pequeñas, priorizar la interpretación sobre la estadística duplicada.
    if (prev)
      text += ` ${prev}`;
    return text;
  }
  /* Énfasis editorial: extractos literales de las conclusiones históricas.
     No se modifica el texto ni la evidencia; solo se indica qué destacar. */
  const EMPHASIS = {
    "all": "El recorrer aparece como una negociación entre condiciones de paso y percepciones del entorno, no como una decisión determinada por una sola variable.",
    "valparaiso": "El equilibrio casi exacto del conjunto oculta contrastes entre calles: la preferencia en Serrano y la evitación en Cochrane y Blanco.",
    "buenosAires": "La posibilidad de recorrer no basta para producir una percepción favorable del entorno.",
    "valparaiso/serrano": "la vitalidad del lugar no equivale a una percepción de protección.",
    "valparaiso/cochrane": "la presencia de vida urbana puede coexistir con condiciones de recorrido desfavorables.",
    "valparaiso/blanco": "la evitación es transversal a las cuatro variables y se mantiene durante toda la campaña.",
    "valparaiso/errazuriz": "La calle aparece como un recorrido funcional cuya valoración no coincide necesariamente con la de su ambiente urbano.",
    "buenosAires/paseoColon": "El recorrido puede ofrecer condiciones de tránsito valoradas positivamente sin que el entorno completo resulte igualmente favorable.",
    "buenosAires/azopardo": "la mejora del balance general el 21/11 se apoya en luminosidad y transitabilidad, no en seguridad.",
    "buenosAires/azopardo/actividad": "no hay fichas de actividad, lo que no permite interpretar esas fechas como una pérdida efectiva de vida urbana.",
    "buenosAires/ingenieroHuergo": "El equilibrio acumulado de transitabilidad oculta una inversión: pasa de una lectura favorable las dos primeras jornadas a una desfavorable el 21/11.",
    "buenosAires/aliciaMoreau": "La última jornada transforma el balance general de la calle, mostrando que una lectura favorable puede emerger de una composición diferente de variables.",
    "valparaiso/27/10": "El recorrido comienza con una tensión entre posibilidad de caminar y confianza.",
    "valparaiso/05/11": "El balance pasa a la preferencia sin que la inseguridad deje de predominar.",
    "valparaiso/08/11": "La jornada concentra el mayor desequilibrio hacia la evitación de Valparaíso",
    "valparaiso/13/11": "la recuperación no implica una mejora uniforme del recorrido.",
    "valparaiso/15/11": "La última jornada se inclina claramente hacia la preferencia, aunque las fichas de seguridad siguen siendo predominantemente negativas.",
    "valparaiso/15/11/positive": "La preferencia de esta jornada se vincula a la valoración del movimiento y del paso, no a una seguridad favorable.",
    "buenosAires/19/11": "las condiciones de tránsito y la confianza reciben valoraciones distintas.",
    "buenosAires/20/11/positive": "La transitabilidad es la principal dimensión favorable, pero su peso no compensa la valoración desfavorable de seguridad y actividad urbana.",
    "buenosAires/20/11/negative": "El entorno recibe una lectura desfavorable aun cuando la facilidad de desplazamiento conserva un balance positivo.",
    "buenosAires/21/11": "El giro hacia la preferencia no significa que todas las dimensiones del recorrido hayan mejorado.",
    "buenosAires/21/11/positive": "El giro hacia la preferencia no implica una mejora de todas las dimensiones: la transitabilidad se vuelve desfavorable."
  };
  const sentenceSegmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("es", { granularity: "sentence" }) : null;
  function selectEmphasis(text, { id = "", source = "dynamic", prefix = "" } = {}) {
    if (typeof text !== "string" || text.trim().split(/\s+/).length <= 30) return null;
    const edited = source === "curated" ? EMPHASIS[id] : null;
    if (edited && text.includes(edited)) return edited;
    // Las lecturas dinámicas presentan el hallazgo antes de su contexto temporal.
    // Se excluye la introducción territorial cuando está repetida en el encabezado.
    const content = prefix && text.startsWith(prefix) ? text.slice(prefix.length) : text;
    const first = sentenceSegmenter
      ? sentenceSegmenter.segment(content)[Symbol.iterator]().next().value?.segment
      : content.match(/^.*?[.!?](?=\s|$)/)?.[0];
    const phrase = first?.trim();
    return phrase && phrase !== text.trim() ? phrase : null;
  }
  /* 05. Selección y validación. La evidencia acompaña la respuesta para
     reutilizarla en documentación; visualization.js consume solo text. */
  function resolve(c, { mode = "synthesis" } = {}) {
    if (!c?.current || !Array.isArray(c.current.records)) return null;
    const short = mode === "relations";
    const all = c.variableIds.length === IDS.length;
    const scope = SCOPES[scopedKey(c)];
    let text, source = "dynamic", id = "selection";
    if (!c.current.total) {
      text = `${where(c)}, no hay fichas para esta selección${c.date ? " en esta jornada" : ""}. No es posible formular una conclusión perceptual.`;
      id = "no-data";
    } else if (c.polarity && !c.zoneTotal) {
      text = zoneReading(c, short);
      id = "empty-zone";
    } else if (!c.date && scope && all && !c.polarity && signature(c.current) === scope.signature) {
      text = scope.text;
      source = "curated";
      id = scopedKey(c);
      // Las lecturas comparativas entre ciudades requieren también que se
      // mantengan sus firmas individuales, no únicamente el total combinado.
      if (c.cityId === "all" && !c.campaigns.every(x => SCOPES[x.cityId] && signature(x.accumulated) === SCOPES[x.cityId].signature)) {
        text = relationReading(c);
        source = "dynamic";
        id = "updated-territories";
      }
    } else if (!c.date && scope && c.variableIds.length === 1 && !c.polarity) {
      const i = IDS.indexOf(c.variableIds[0]);
      if (scope.signature.split(" ")[i] === `${c.current.records[0].positive}/${c.current.records[0].negative}` && c.campaigns.every(x => x.days.length === (x.cityId === "valparaiso" ? 6 : 3))) {
        // Validar también la distribución por día/calle antes de usar texto histórico.
        const h = window.TramasData?.helpers;
        const profile = c.streetId === "general" ? h?.aggregateCity(c.cityId) : h?.getStreetProfile(c.cityId, c.streetId);
        if (profile && profileSignature(profile) === scope.signature && historicalMatch(c.cityId, c.streetId)) {
          text = scope.variable[i];
          source = "curated";
          id = `${scopedKey(c)}/${c.variableIds[0]}`;
        }
      }
      if (!text)
        text = singleReading(c, c.current.records[0]);
    } else if (c.date && all && c.streetId === "general" && c.territoryIds.length === 1) {
      const dayKey = `${c.territoryIds[0]}/${c.date}`;
      const entry = DAYS[dayKey];
      if (entry && signature(c.current) === entry[0] && historicalMatch(c.territoryIds[0], "general")) {
        text = c.polarity ? DAY_ZONES[dayKey][c.polarity === "positive" ? 0 : 1] : entry[1];
        source = "curated";
        id = dayKey + (c.polarity ? `/${c.polarity}` : "");
      }
      else
        text = c.polarity ? zoneReading(c, short) : relationReading(c);
    } else if (c.polarity) {
      text = zoneReading(c, short);
      id = "zone";
    }
    else if (c.current.records.length === 1)
      text = singleReading(c, c.current.records[0]);
    else
      text = relationReading(c);
    // Verificación temporal y espacial de afirmaciones históricas generales.
    if (source === "curated" && !c.date && all && !historicalMatch(c.cityId, c.streetId, c.campaigns.map(x => x.cityId))) {
      text = relationReading(c);
      source = "dynamic";
      id = "updated-data";
    }
    if (!short && c.date && !c.polarity && source !== "curated") {
      const change = temporalReading(c);
      if (change)
        text += ` ${change}`;
    }
    return { id, source, text, emphasis: selectEmphasis(text, { id, source, prefix: where(c) + ", " }), evidence: { place: c.place, date: c.date, polarity: c.polarity, variables: [...c.variableIds], positive: c.current.positive, negative: c.current.negative, total: c.current.total, records: c.current.records.map(r => ({ ...r })), changes: c.changes.map(d => ({ ...d })) } };
  }
  /* 06. Huella de las observaciones que sustentan el conocimiento curado.
     Se almacena como literal, no se regenera al cargar la página. */
  const HISTORICAL = {
    "valparaiso/serrano": "27/10:10/2 5/2 5/2 6/0;05/11:1/6 5/0 9/1 17/0;06/11:2/6 3/0 9/1 20/1;08/11:1/9 3/3 6/1 11/0;13/11:1/5 4/0 8/1 17/0;15/11:2/3 5/0 10/1 25/0",
    "valparaiso/cochrane": "27/10:0/10 0/4 0/7 5/2;05/11:1/6 1/3 1/6 1/0;06/11:1/6 0/3 2/5 1/0;08/11:1/9 0/5 2/5 0/0;13/11:0/7 1/3 2/6 2/0;15/11:0/5 1/2 3/5 4/0",
    "valparaiso/blanco": "27/10:0/5 0/2 3/3 0/3;05/11:0/10 0/0 3/5 0/1;06/11:0/11 1/0 3/5 0/1;08/11:1/13 0/4 1/3 0/0;13/11:0/9 0/1 2/4 0/1;15/11:0/8 0/0 3/4 2/1",
    "valparaiso/errazuriz": "27/10:0/10 6/0 5/0 0/2;05/11:3/4 2/2 6/2 2/4;06/11:4/4 3/2 7/1 1/5;08/11:3/7 1/4 4/0 0/4;13/11:3/4 2/1 6/2 1/4;15/11:2/4 4/0 8/3 2/3",
    "buenosAires/paseoColon": "19/11:0/2 1/0 4/2 4/3;20/11:0/3 2/2 4/1 0/4;21/11:1/1 2/0 1/2 3/2",
    "buenosAires/azopardo": "19/11:1/6 0/2 0/2 6/1;20/11:0/3 0/1 2/1 0/0;21/11:0/2 2/0 3/1 0/0",
    "buenosAires/ingenieroHuergo": "19/11:2/5 1/0 3/1 0/1;20/11:0/1 1/0 2/0 0/2;21/11:0/1 1/0 2/6 0/3",
    "buenosAires/aliciaMoreau": "19/11:0/3 2/2 4/1 0/4;20/11:0/1 2/2 2/0 1/3;21/11:3/1 4/1 0/1 2/0"
  };
  // Verificar las mismas huellas históricas con perfiles diarios simples.
  // No reconstruir contextos completos (proporciones, campañas y variaciones)
  // ni guardar un resultado permanente: los cambios de datos deben detectarse.
  function historicalMatch(cityId, streetId, campaignIds = null) {
    const h = window.TramasData?.helpers;
    if (!h) return false;
    const ids = cityId === "all" ? (campaignIds ?? h.getAvailableCityIds()) : [cityId];
    if (!ids.length || (cityId === "all" && ids.length !== 2)) return false;
    return ids.every(city => {
      const streets = streetId === "general" ? h.getStreetIds(city) : [streetId];
      if (streetId === "general" && streets.length !== 4) return false;
      const dates = h.getObservationDates(city);
      return streets.every(street => {
        const expected = HISTORICAL[`${city}/${street}`];
        if (!expected) return false;
        const fingerprint = dates.flatMap(date => {
          const profile = h.getDailyProfile(city, date, street);
          return profile ? [`${date}:${profileSignature(profile)}`] : [];
        }).join(";");
        return fingerprint === expected;
      });
    });
  }
  window.TramasInsights = Object.freeze({ version: "1.2.0", concept: "El recorrer como una negociación perceptual", resolve, selectEmphasis });
})();
