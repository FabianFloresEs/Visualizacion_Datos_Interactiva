/* ============================================================
   TRAMAS PERCEPTUALES
   data.js

   Nueva estructura de datos para:

   01. Forma perceptual por calle
   02. Relaciones entre variables
   03. Comparación entre ciudades

   Este archivo NO dibuja nada.
============================================================ */


/* ============================================================
   01. VARIABLES PERCEPTUALES
============================================================ */

const VARIABLES = {

  seguridad: {
    id: "seguridad",
    label: "Seguridad",
    description:
      "Sensación de seguridad, protección o exposición durante el recorrido.",
    color: "#2F80ED",

    /*
                 Actividad
                    90°
                     ↑
      Seguridad ← centro → Luminosidad
          180°               0°
                     ↓
             Transitabilidad
                    270°
    */

    angle: 180
  },


  luminosidad: {
    id: "luminosidad",
    label: "Luminosidad",
    description:
      "Luz, visibilidad y sensación de apertura del espacio.",
    color: "#F2C94C",
    angle: 0
  },


  transitabilidad: {
    id: "transitabilidad",
    label: "Transitabilidad",
    description:
      "Facilidad para caminar, continuidad y condiciones del tránsito peatonal.",
    color: "#27AE60",
    angle: 270
  },


  actividad: {
    id: "actividad",
    label: "Actividad urbana",
    description:
      "Presencia de personas, comercio, vehículos y movimiento en la calle.",
    color: "#EB5757",
    angle: 90
  }

};



/* Orden fijo para mantener consistencia visual */

const VARIABLE_ORDER = [
  "seguridad",
  "luminosidad",
  "transitabilidad",
  "actividad"
];



/* ============================================================
   02. DATOS ORIGINALES
============================================================ */

/* ============================================================
   02. REGISTROS TEMPORALES
============================================================ */

const OBSERVATION_DATES = [
  "27/10",
  "05/11",
  "06/11",
  "08/11",
  "13/11",
  "15/11"
];

const DAILY_DATA = {
  valparaiso: {
    "27/10":{
      serrano:{positive:{luminosidad:5,transitabilidad:5,seguridad:10,actividad:6},negative:{luminosidad:2,transitabilidad:2,seguridad:2,actividad:0}},
      cochrane:{positive:{luminosidad:0,transitabilidad:0,seguridad:0,actividad:5},negative:{luminosidad:4,transitabilidad:7,seguridad:10,actividad:2}},
      blanco:{positive:{luminosidad:0,transitabilidad:3,seguridad:0,actividad:0},negative:{luminosidad:2,transitabilidad:3,seguridad:5,actividad:3}},
      errazuriz:{positive:{luminosidad:6,transitabilidad:5,seguridad:0,actividad:0},negative:{luminosidad:0,transitabilidad:0,seguridad:10,actividad:2}}
    },
    "05/11":{
      serrano:{positive:{luminosidad:5,transitabilidad:9,seguridad:1,actividad:17},negative:{luminosidad:0,transitabilidad:1,seguridad:6,actividad:0}},
      cochrane:{positive:{luminosidad:1,transitabilidad:1,seguridad:1,actividad:1},negative:{luminosidad:3,transitabilidad:6,seguridad:6,actividad:0}},
      blanco:{positive:{luminosidad:0,transitabilidad:3,seguridad:0,actividad:0},negative:{luminosidad:0,transitabilidad:5,seguridad:10,actividad:1}},
      errazuriz:{positive:{luminosidad:2,transitabilidad:6,seguridad:3,actividad:2},negative:{luminosidad:2,transitabilidad:2,seguridad:4,actividad:4}}
    },
    "06/11":{
      serrano:{positive:{luminosidad:3,transitabilidad:9,seguridad:2,actividad:20},negative:{luminosidad:0,transitabilidad:1,seguridad:6,actividad:1}},
      cochrane:{positive:{luminosidad:0,transitabilidad:2,seguridad:1,actividad:1},negative:{luminosidad:3,transitabilidad:5,seguridad:6,actividad:0}},
      blanco:{positive:{luminosidad:1,transitabilidad:3,seguridad:0,actividad:0},negative:{luminosidad:0,transitabilidad:5,seguridad:11,actividad:1}},
      errazuriz:{positive:{luminosidad:3,transitabilidad:7,seguridad:4,actividad:1},negative:{luminosidad:2,transitabilidad:1,seguridad:4,actividad:5}}
    },
    "08/11":{
      serrano:{positive:{luminosidad:3,transitabilidad:6,seguridad:1,actividad:11},negative:{luminosidad:3,transitabilidad:1,seguridad:9,actividad:0}},
      cochrane:{positive:{luminosidad:0,transitabilidad:2,seguridad:1,actividad:0},negative:{luminosidad:5,transitabilidad:5,seguridad:9,actividad:0}},
      blanco:{positive:{luminosidad:0,transitabilidad:1,seguridad:1,actividad:0},negative:{luminosidad:4,transitabilidad:3,seguridad:13,actividad:0}},
      errazuriz:{positive:{luminosidad:1,transitabilidad:4,seguridad:3,actividad:0},negative:{luminosidad:4,transitabilidad:0,seguridad:7,actividad:4}}
    },
    "13/11":{
      serrano:{positive:{luminosidad:4,transitabilidad:8,seguridad:1,actividad:17},negative:{luminosidad:0,transitabilidad:1,seguridad:5,actividad:0}},
      cochrane:{positive:{luminosidad:1,transitabilidad:2,seguridad:0,actividad:2},negative:{luminosidad:3,transitabilidad:6,seguridad:7,actividad:0}},
      blanco:{positive:{luminosidad:0,transitabilidad:2,seguridad:0,actividad:0},negative:{luminosidad:1,transitabilidad:4,seguridad:9,actividad:1}},
      errazuriz:{positive:{luminosidad:2,transitabilidad:6,seguridad:3,actividad:1},negative:{luminosidad:1,transitabilidad:2,seguridad:4,actividad:4}}
    },
    "15/11":{
      serrano:{positive:{luminosidad:5,transitabilidad:10,seguridad:2,actividad:25},negative:{luminosidad:0,transitabilidad:1,seguridad:3,actividad:0}},
      cochrane:{positive:{luminosidad:1,transitabilidad:3,seguridad:0,actividad:4},negative:{luminosidad:2,transitabilidad:5,seguridad:5,actividad:0}},
      blanco:{positive:{luminosidad:0,transitabilidad:3,seguridad:0,actividad:2},negative:{luminosidad:0,transitabilidad:4,seguridad:8,actividad:1}},
      errazuriz:{positive:{luminosidad:4,transitabilidad:8,seguridad:2,actividad:2},negative:{luminosidad:0,transitabilidad:3,seguridad:4,actividad:3}}
    }
  },

  buenosAires: {}
};

function aggregateRecordedStreet(cityId, streetId) {
  const positive = {
    seguridad: 0,
    luminosidad: 0,
    transitabilidad: 0,
    actividad: 0
  };

  const negative = {
    seguridad: 0,
    luminosidad: 0,
    transitabilidad: 0,
    actividad: 0
  };

  OBSERVATION_DATES.forEach(date => {
    const record = DAILY_DATA[cityId]?.[date]?.[streetId];
    if (!record) return;

    VARIABLE_ORDER.forEach(variable => {
      positive[variable] += Number(record.positive?.[variable] || 0);
      negative[variable] += Number(record.negative?.[variable] || 0);
    });
  });

  return {positive, negative};
}

/* ============================================================
   03. DATOS ACUMULADOS
============================================================ */

const DATA = {
  valparaiso: {
    id: "valparaiso",
    name: "Valparaíso",
    country: "Chile",
    studyArea: "Barrio Puerto",
    origin: "Plaza Sotomayor",
    destination: "Plaza Echaurren",
    status: "complete",

    streets: {
      serrano: {
        id: "serrano",
        name: "Serrano",
        ...aggregateRecordedStreet("valparaiso", "serrano")
      },

      cochrane: {
        id: "cochrane",
        name: "Cochrane",
        ...aggregateRecordedStreet("valparaiso", "cochrane")
      },

      blanco: {
        id: "blanco",
        name: "Blanco",
        ...aggregateRecordedStreet("valparaiso", "blanco")
      },

      errazuriz: {
        id: "errazuriz",
        name: "Errázuriz",
        ...aggregateRecordedStreet("valparaiso", "errazuriz")
      }
    }
  },

  buenosAires: {
    id: "buenosAires",
    name: "Buenos Aires",
    country: "Argentina",
    studyArea: "Sector portuario",
    origin: null,
    destination: null,
    status: "pending",
    streets: {}
  }
};



/* ============================================================
   03. FUNCIONES GENERALES
============================================================ */

function sumValues(values = {}) {

  return Object
    .values(values)
    .reduce(
      (total, value) =>
        total + Number(value || 0),

      0
    );

}

function createEmptyVariables() {

  return {
    seguridad: 0,
    luminosidad: 0,
    transitabilidad: 0,
    actividad: 0
  };

}

function getObservationDates(cityId) {
  return OBSERVATION_DATES.filter(date => Boolean(DAILY_DATA[cityId]?.[date]));
}

function getDailyProfile(cityId, date, streetId = "general") {
  const day = DAILY_DATA[cityId]?.[date];
  if (!day) return null;

  const positive = createEmptyVariables();
  const negative = createEmptyVariables();

  const streetIds = streetId === "general"
    ? Object.keys(day)
    : [streetId];

  streetIds.forEach(id => {
    const record = day[id];
    if (!record) return;

    VARIABLE_ORDER.forEach(variable => {
      positive[variable] += Number(record.positive?.[variable] || 0);
      negative[variable] += Number(record.negative?.[variable] || 0);
    });
  });

  const positiveTotal = sumValues(positive);
  const negativeTotal = sumValues(negative);

  return {
    cityId,
    date,
    streetId,
    positive,
    negative,
    positiveTotal,
    negativeTotal,
    total: positiveTotal + negativeTotal
  };
}

function getCity(cityId) {

  return (
    DATA[cityId] ||
    null
  );

}

function getStreet(
  cityId,
  streetId
) {

  const city =
    getCity(cityId);


  if (!city) {

    return null;

  }


  return (
    city.streets[streetId] ||
    null
  );

}

function hasCityData(cityId) {

  const city =
    getCity(cityId);


  if (!city) {

    return false;

  }


  return (
    Object.keys(
      city.streets
    ).length > 0
  );

}

function getStreetIds(cityId) {

  const city =
    getCity(cityId);


  if (!city) {

    return [];

  }


  return Object.keys(
    city.streets
  );

}

function getStreets(cityId) {

  const city =
    getCity(cityId);


  if (!city) {

    return [];

  }


  return Object.values(
    city.streets
  );

}

/* ============================================================
   04. TOTALES DE UNA CALLE
============================================================ */

function getPositiveTotal(street) {

  if (!street) {

    return 0;

  }


  return sumValues(
    street.positive
  );

}



function getNegativeTotal(street) {

  if (!street) {

    return 0;

  }


  return sumValues(
    street.negative
  );

}



function getStreetTotal(street) {

  return (
    getPositiveTotal(street) +
    getNegativeTotal(street)
  );

}



/* Total de una variable: positiva + negativa */

function getVariableTotal(
  street,
  variable
) {

  if (!street) {

    return 0;

  }


  return (
    Number(
      street.positive[
        variable
      ] || 0
    ) +

    Number(
      street.negative[
        variable
      ] || 0
    )
  );

}



/* ============================================================
   05. BALANCES
============================================================ */


/*
  Balance de una variable:

  > 0  predominio positivo
  < 0  predominio negativo
  = 0  equilibrio
*/

function getVariableBalance(
  street,
  variable
) {

  if (!street) {

    return 0;

  }


  return (
    Number(
      street.positive[
        variable
      ] || 0
    ) -

    Number(
      street.negative[
        variable
      ] || 0
    )
  );

}



/* Balance general de una calle */

function getStreetBalance(street) {

  return (
    getPositiveTotal(street) -
    getNegativeTotal(street)
  );

}



/* ============================================================
   06. PROPORCIONES
============================================================ */


/*
  Peso de una variable dentro
  de todas las respuestas de la calle.

  Valor entre 0 y 1.
*/

function getVariableShare(
  street,
  variable
) {

  const total =
    getStreetTotal(street);


  if (total <= 0) {

    return 0;

  }


  return (
    getVariableTotal(
      street,
      variable
    ) /
    total
  );

}



/*
  Proporción positiva dentro de una variable.
*/

function getVariablePositiveRatio(
  street,
  variable
) {

  const positive =
    Number(
      street?.positive?.[
        variable
      ] || 0
    );


  const negative =
    Number(
      street?.negative?.[
        variable
      ] || 0
    );


  const total =
    positive +
    negative;


  if (total <= 0) {

    return 0;

  }


  return (
    positive /
    total
  );

}



/*
  Proporción negativa dentro de una variable.
*/

function getVariableNegativeRatio(
  street,
  variable
) {

  const positive =
    Number(
      street?.positive?.[
        variable
      ] || 0
    );


  const negative =
    Number(
      street?.negative?.[
        variable
      ] || 0
    );


  const total =
    positive +
    negative;


  if (total <= 0) {

    return 0;

  }


  return (
    negative /
    total
  );

}



/* ============================================================
   07. VARIABLE DOMINANTE
============================================================ */

function getDominantVariable(
  street,
  type = "positive"
) {

  if (
    !street ||
    ![
      "positive",
      "negative"
    ].includes(type)
  ) {

    return {
      variable: null,
      value: 0
    };

  }


  let dominantVariable =
    null;


  let highestValue =
    -Infinity;


  VARIABLE_ORDER.forEach(
    variable => {

      const value =
        Number(
          street[type][
            variable
          ] || 0
        );


      if (
        value >
        highestValue
      ) {

        highestValue =
          value;

        dominantVariable =
          variable;

      }

    }
  );


  return {

    variable:
      dominantVariable,

    value:
      highestValue ===
      -Infinity
        ? 0
        : highestValue

  };

}



/* ============================================================
   08. PERFIL COMPLETO DE CALLE
============================================================ */

function getStreetProfile(
  cityId,
  streetId
) {

  const city =
    getCity(cityId);


  const street =
    getStreet(
      cityId,
      streetId
    );


  if (
    !city ||
    !street
  ) {

    return null;

  }


  const variables = {};


  VARIABLE_ORDER.forEach(
    variable => {

      const positive =
        Number(
          street.positive[
            variable
          ] || 0
        );


      const negative =
        Number(
          street.negative[
            variable
          ] || 0
        );


      variables[
        variable
      ] = {

        positive,

        negative,

        total:
          positive +
          negative,

        balance:
          positive -
          negative,

        share:
          getVariableShare(
            street,
            variable
          ),

        positiveRatio:
          getVariablePositiveRatio(
            street,
            variable
          ),

        negativeRatio:
          getVariableNegativeRatio(
            street,
            variable
          )

      };

    }
  );


  return {

    id:
      street.id,

    name:
      street.name,

    cityId:
      city.id,

    city:
      city.name,

    country:
      city.country,

    positive: {
      ...street.positive
    },

    negative: {
      ...street.negative
    },

    positiveTotal:
      getPositiveTotal(
        street
      ),

    negativeTotal:
      getNegativeTotal(
        street
      ),

    total:
      getStreetTotal(
        street
      ),

    balance:
      getStreetBalance(
        street
      ),

    dominantPositive:
      getDominantVariable(
        street,
        "positive"
      ),

    dominantNegative:
      getDominantVariable(
        street,
        "negative"
      ),

    variables

  };

}



/* ============================================================
   09. NORMALIZACIÓN
============================================================ */


/*
  Calcula el valor máximo dentro de una calle.
*/

function getStreetScaleMax(
  street
) {

  if (!street) {

    return 1;

  }


  return Math.max(

    ...Object.values(
      street.positive
    ),

    ...Object.values(
      street.negative
    ),

    1

  );

}



/*
  Máximo compartido entre las calles de una ciudad.

  Sirve para que Serrano, Blanco, Cochrane y Errázuriz
  utilicen la misma escala visual.
*/

function getCityScaleMax(cityId) {

  const streets =
    getStreets(cityId);


  let maximum = 0;


  streets.forEach(
    street => {

      VARIABLE_ORDER.forEach(
        variable => {

          maximum =
            Math.max(

              maximum,

              Number(
                street.positive[
                  variable
                ] || 0
              ),

              Number(
                street.negative[
                  variable
                ] || 0
              )

            );

        }
      );

    }
  );


  return Math.max(
    maximum,
    1
  );

}



/*
  Máximo global.

  Será especialmente útil cuando comparemos
  Valparaíso y Buenos Aires.
*/

function getGlobalScaleMax() {

  let maximum = 0;


  Object.keys(DATA)
    .forEach(
      cityId => {

        if (
          !hasCityData(
            cityId
          )
        ) {

          return;

        }


        maximum =
          Math.max(

            maximum,

            getCityScaleMax(
              cityId
            )

          );

      }
    );


  return Math.max(
    maximum,
    1
  );

}



/*
  Perfil normalizado.

  scaleMode:

  "street"
      cada calle usa su propio máximo

  "city"
      todas las calles de la ciudad comparten escala

  "global"
      todas las ciudades comparten escala
*/

function getNormalizedStreetProfile(
  cityId,
  streetId,
  scaleMode = "city"
) {

  const profile =
    getStreetProfile(
      cityId,
      streetId
    );


  if (!profile) {

    return null;

  }


  const street =
    getStreet(
      cityId,
      streetId
    );


  let maximum;


  switch (
    scaleMode
  ) {

    case "street":

      maximum =
        getStreetScaleMax(
          street
        );

      break;


    case "global":

      maximum =
        getGlobalScaleMax();

      break;


    case "city":
    default:

      maximum =
        getCityScaleMax(
          cityId
        );

      break;

  }


  const normalize =
    values => {

      const normalized =
        {};


      VARIABLE_ORDER.forEach(
        variable => {

          normalized[
            variable
          ] =
            Number(
              values[
                variable
              ] || 0
            ) /
            maximum;

        }
      );


      return normalized;

    };


  return {

    ...profile,

    scaleMode,

    scaleMaximum:
      maximum,

    normalized: {

      positive:
        normalize(
          profile.positive
        ),

      negative:
        normalize(
          profile.negative
        )

    }

  };

}



/* ============================================================
   10. AGREGACIÓN POR CIUDAD
============================================================ */

function aggregateCity(cityId) {

  const city =
    getCity(cityId);


  if (!city) {

    return null;

  }


  const positive =
    createEmptyVariables();


  const negative =
    createEmptyVariables();


  Object.values(
    city.streets
  )
    .forEach(
      street => {

        VARIABLE_ORDER.forEach(
          variable => {

            positive[
              variable
            ] +=
              Number(
                street.positive[
                  variable
                ] || 0
              );


            negative[
              variable
            ] +=
              Number(
                street.negative[
                  variable
                ] || 0
              );

          }
        );

      }
    );


  const positiveTotal =
    sumValues(
      positive
    );


  const negativeTotal =
    sumValues(
      negative
    );


  const total =
    positiveTotal +
    negativeTotal;


  const variables =
    {};


  VARIABLE_ORDER.forEach(
    variable => {

      const variableTotal =
        positive[
          variable
        ] +
        negative[
          variable
        ];


      variables[
        variable
      ] = {

        positive:
          positive[
            variable
          ],

        negative:
          negative[
            variable
          ],

        total:
          variableTotal,

        balance:
          positive[
            variable
          ] -
          negative[
            variable
          ],

        share:
          total > 0
            ? variableTotal /
              total
            : 0,

        positiveRatio:
          variableTotal > 0
            ? positive[
                variable
              ] /
              variableTotal
            : 0,

        negativeRatio:
          variableTotal > 0
            ? negative[
                variable
              ] /
              variableTotal
            : 0

      };

    }
  );


  return {

    id:
      city.id,

    name:
      city.name,

    country:
      city.country,

    studyArea:
      city.studyArea,

    status:
      city.status,

    streetCount:
      Object.keys(
        city.streets
      ).length,

    positive,

    negative,

    positiveTotal,

    negativeTotal,

    total,

    balance:
      positiveTotal -
      negativeTotal,

    variables

  };

}



/* ============================================================
   11. DIRECCIÓN DE UN BALANCE
============================================================ */

function getBalanceDirection(
  balance
) {

  if (
    balance > 0
  ) {

    return "positive";

  }


  if (
    balance < 0
  ) {

    return "negative";

  }


  return "neutral";

}



/* ============================================================
   12. RELACIÓN ENTRE DOS VARIABLES
============================================================ */


/*
  Esta función NO implica causalidad.

  Solo describe cómo se comportan
  dos balances dentro del mismo conjunto.
*/

function describePairDirection(
  balanceA,
  balanceB
) {

  const directionA =
    getBalanceDirection(
      balanceA
    );


  const directionB =
    getBalanceDirection(
      balanceB
    );


  if (
    directionA === "neutral" &&
    directionB === "neutral"
  ) {

    return "neutral";

  }


  if (
    directionA ===
    directionB
  ) {

    return "same";

  }


  if (
    directionA === "neutral" ||
    directionB === "neutral"
  ) {

    return "mixed";

  }


  return "opposite";

}



/* ============================================================
   13. RELACIÓN ENTRE VARIABLES DE UNA CALLE
============================================================ */

function getStreetVariableRelation(
  cityId,
  streetId,
  variableA,
  variableB
) {

  const street =
    getStreet(
      cityId,
      streetId
    );


  if (!street) {

    return null;

  }


  const balanceA =
    getVariableBalance(
      street,
      variableA
    );


  const balanceB =
    getVariableBalance(
      street,
      variableB
    );


  return {

    cityId,

    streetId,

    variableA,

    variableB,

    balanceA,

    balanceB,

    directionA:
      getBalanceDirection(
        balanceA
      ),

    directionB:
      getBalanceDirection(
        balanceB
      ),

    relationship:
      describePairDirection(
        balanceA,
        balanceB
      ),


    /*
      Qué tan diferentes son
      ambos balances.

      Lo usaremos como una medida visual
      de "tensión".
    */

    tension:
      Math.abs(
        balanceA -
        balanceB
      ),


    /*
      Magnitud conjunta.
    */

    combinedIntensity:
      Math.abs(
        balanceA
      ) +
      Math.abs(
        balanceB
      )

  };

}



/* Todas las parejas posibles dentro de una calle */

function getStreetVariableRelations(
  cityId,
  streetId
) {

  const relations =
    [];


  for (
    let i = 0;
    i <
    VARIABLE_ORDER.length;
    i++
  ) {

    for (
      let j =
        i + 1;

      j <
      VARIABLE_ORDER.length;

      j++
    ) {

      relations.push(

        getStreetVariableRelation(

          cityId,

          streetId,

          VARIABLE_ORDER[i],

          VARIABLE_ORDER[j]

        )

      );

    }

  }


  return relations;

}



/* ============================================================
   14. RELACIONES ENTRE VARIABLES DE UNA CIUDAD
============================================================ */

function getCityVariableRelation(
  cityId,
  variableA,
  variableB
) {

  const city =
    aggregateCity(
      cityId
    );


  if (
    !city ||
    city.total <= 0
  ) {

    return null;

  }


  const balanceA =
    city.variables[
      variableA
    ].balance;


  const balanceB =
    city.variables[
      variableB
    ].balance;


  return {

    cityId,

    variableA,

    variableB,

    balanceA,

    balanceB,

    directionA:
      getBalanceDirection(
        balanceA
      ),

    directionB:
      getBalanceDirection(
        balanceB
      ),

    relationship:
      describePairDirection(
        balanceA,
        balanceB
      ),

    tension:
      Math.abs(
        balanceA -
        balanceB
      ),

    combinedIntensity:
      Math.abs(
        balanceA
      ) +
      Math.abs(
        balanceB
      )

  };

}



/* Todas las parejas posibles de una ciudad */

function getCityVariableRelations(
  cityId
) {

  const relations =
    [];


  for (
    let i = 0;
    i <
    VARIABLE_ORDER.length;
    i++
  ) {

    for (
      let j =
        i + 1;

      j <
      VARIABLE_ORDER.length;

      j++
    ) {

      const relation =
        getCityVariableRelation(

          cityId,

          VARIABLE_ORDER[i],

          VARIABLE_ORDER[j]

        );


      if (relation) {

        relations.push(
          relation
        );

      }

    }

  }


  return relations;

}



/* ============================================================
   15. COMPARACIÓN ENTRE CIUDADES POR VARIABLE
============================================================ */

function compareCitiesByVariable(
  cityAId,
  cityBId,
  variable
) {

  const cityA =
    aggregateCity(
      cityAId
    );


  const cityB =
    aggregateCity(
      cityBId
    );


  if (
    !cityA ||
    !cityB ||
    cityA.total <= 0 ||
    cityB.total <= 0
  ) {

    return {

      available:
        false,

      cityAId,

      cityBId,

      variable

    };

  }


  const a =
    cityA.variables[
      variable
    ];


  const b =
    cityB.variables[
      variable
    ];


  return {

    available:
      true,

    variable,

    cityA: {

      id:
        cityAId,

      name:
        cityA.name,

      total:
        a.total,

      share:
        a.share,

      balance:
        a.balance,

      positiveRatio:
        a.positiveRatio

    },


    cityB: {

      id:
        cityBId,

      name:
        cityB.name,

      total:
        b.total,

      share:
        b.share,

      balance:
        b.balance,

      positiveRatio:
        b.positiveRatio

    },


    shareDifference:
      a.share -
      b.share,


    balanceDifference:
      a.balance -
      b.balance,


    positiveRatioDifference:
      a.positiveRatio -
      b.positiveRatio

  };

}



/* ============================================================
   16. COMPARACIÓN COMPLETA ENTRE CIUDADES
============================================================ */

function compareCities(
  cityAId,
  cityBId
) {

  const cityA =
    aggregateCity(
      cityAId
    );


  const cityB =
    aggregateCity(
      cityBId
    );


  const available =
    Boolean(

      cityA &&
      cityB &&

      cityA.total > 0 &&
      cityB.total > 0

    );


  const variables =
    {};


  VARIABLE_ORDER.forEach(
    variable => {

      variables[
        variable
      ] =
        compareCitiesByVariable(

          cityAId,

          cityBId,

          variable

        );

    }
  );


  return {

    available,

    cityA,

    cityB,

    variables

  };

}



/* ============================================================
   17. RESUMEN INTERPRETABLE DE CALLE
============================================================ */

function getStreetSummary(
  cityId,
  streetId
) {

  const profile =
    getStreetProfile(
      cityId,
      streetId
    );


  if (!profile) {

    return null;

  }


  const relations =
    getStreetVariableRelations(
      cityId,
      streetId
    );


  const strongestRelation =
    relations
      .slice()
      .sort(
        (a, b) =>
          b.tension -
          a.tension
      )[0] ||
    null;


  let generalDirection =
    "balanced";


  if (
    profile.balance > 0
  ) {

    generalDirection =
      "positive";

  }


  else if (
    profile.balance < 0
  ) {

    generalDirection =
      "negative";

  }


  return {

    cityId,

    streetId,

    name:
      profile.name,

    generalDirection,

    balance:
      profile.balance,

    positiveTotal:
      profile.positiveTotal,

    negativeTotal:
      profile.negativeTotal,

    dominantPositive:
      profile.dominantPositive,

    dominantNegative:
      profile.dominantNegative,

    strongestRelation

  };

}



/* ============================================================
   18. VALIDACIÓN
============================================================ */

function validateData() {

  const issues =
    [];


  Object.values(DATA)
    .forEach(
      city => {


        Object.values(
          city.streets
        )
          .forEach(
            street => {


              [
                "positive",
                "negative"
              ]
                .forEach(
                  type => {


                    VARIABLE_ORDER
                      .forEach(
                        variable => {


                          const value =
                            street[type][
                              variable
                            ];


                          if (
                            typeof value !==
                              "number" ||

                            value < 0
                          ) {

                            issues.push({

                              city:
                                city.id,

                              street:
                                street.id,

                              type,

                              variable,

                              value

                            });

                          }

                        }
                      );

                  }
                );

            }
          );

      }
    );


  return {

    valid:
      issues.length === 0,

    issues

  };

}



/* ============================================================
   19. DATOS AGREGADOS
============================================================ */


/*
  Se generan automáticamente.

  NO editar manualmente.
*/

const DERIVED = {

  valparaiso:
    aggregateCity(
      "valparaiso"
    ),

  buenosAires:
    aggregateCity(
      "buenosAires"
    )

};



/* ============================================================
   20. API GLOBAL
============================================================ */

window.TramasData = {
  VARIABLES,
  VARIABLE_ORDER,
  OBSERVATION_DATES,
  DAILY_DATA,
  DATA,
  DERIVED,

  helpers: {


    /* --------------------------
       Acceso
    --------------------------- */

    getCity,
    getStreet,
    hasCityData,
    getStreetIds,
    getStreets,
    getObservationDates,
    getDailyProfile,

    /* --------------------------
       Totales
    --------------------------- */

    sumValues,
    getPositiveTotal,
    getNegativeTotal,
    getStreetTotal,
    getVariableTotal,

    /* --------------------------
       Balances
    --------------------------- */

    getVariableBalance,
    getStreetBalance,
    getBalanceDirection,

    /* --------------------------
       Proporciones
    --------------------------- */

    getVariableShare,
    getVariablePositiveRatio,
    getVariableNegativeRatio,

    /* --------------------------
       Perfiles
    --------------------------- */

    getDominantVariable,
    getStreetProfile,
    getStreetSummary,

    /* --------------------------
       Normalización
    --------------------------- */

    getStreetScaleMax,
    getCityScaleMax,
    getGlobalScaleMax,
    getNormalizedStreetProfile,

    /* --------------------------
       Ciudad
    --------------------------- */

    aggregateCity,

    /* --------------------------
       Relaciones
    --------------------------- */

    describePairDirection,
    getStreetVariableRelation,
    getStreetVariableRelations,
    getCityVariableRelation,
    getCityVariableRelations,

    /* --------------------------
       Comparación ciudades
    --------------------------- */

    compareCitiesByVariable,
    compareCities,

    /* --------------------------
       Validación
    --------------------------- */

    validateData

  }

};



/* ============================================================
   21. COMPROBACIÓN EN CONSOLA
============================================================ */

const validation =
  validateData();


if (
  !validation.valid
) {

  console.warn(
    "Problemas detectados en data.js:",
    validation.issues
  );

}


else {

  console.info(
    "TramasData cargado correctamente."
  );


  console.info(
    "Valparaíso:",
    DERIVED.valparaiso
  );


  console.info(
    "Buenos Aires:",
    DERIVED.buenosAires
  );

}