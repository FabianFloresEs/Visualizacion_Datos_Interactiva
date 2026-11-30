/* ============================================================
   TRAMAS PERCEPTUALES · data.js
   Registros definitivos de 2026 y consultas estadísticas.
   Sin dependencias del DOM ni del motor gráfico.
============================================================ */
(() => {
  "use strict";

  /* 01. Variables perceptuales */
  const VARIABLES = {
    seguridad: {
      id: "seguridad",
      label: "Seguridad",
      description: "Sensación de seguridad, protección o exposición durante el recorrido.",
      color: "#2F80ED",
      angle: 180
    },

    luminosidad: {
      id: "luminosidad",
      label: "Luminosidad",
      description: "Luz, visibilidad y sensación de apertura del espacio.",
      color: "#D4820A",
      angle: 0
    },

    transitabilidad: {
      id: "transitabilidad",
      label: "Transitabilidad",
      description: "Facilidad para caminar, continuidad y condiciones del tránsito peatonal.",
      color: "#27AE60",
      angle: 270
    },

    actividad: {
      id: "actividad",
      label: "Actividad urbana",
      description: "Presencia de personas, comercio, vehículos y movimiento en la calle.",
      color: "#EB5757",
      angle: 90
    }
  };

  /* Orden fijo para mantener consistencia visual */

  const VARIABLE_ORDER = ["seguridad", "luminosidad", "transitabilidad", "actividad"];

  /* 02. Registros originales (sin modificaciones) */
  const DAILY_DATA = {
    valparaiso: {
      "27/10": {
        serrano: {
          positive: { luminosidad: 5, transitabilidad: 5, seguridad: 10, actividad: 6 },
          negative: { luminosidad: 2, transitabilidad: 2, seguridad: 2, actividad: 0 }
        },
        cochrane: {
          positive: { luminosidad: 0, transitabilidad: 0, seguridad: 0, actividad: 5 },
          negative: { luminosidad: 4, transitabilidad: 7, seguridad: 10, actividad: 2 }
        },
        blanco: {
          positive: { luminosidad: 0, transitabilidad: 3, seguridad: 0, actividad: 0 },
          negative: { luminosidad: 2, transitabilidad: 3, seguridad: 5, actividad: 3 }
        },
        errazuriz: {
          positive: { luminosidad: 6, transitabilidad: 5, seguridad: 0, actividad: 0 },
          negative: { luminosidad: 0, transitabilidad: 0, seguridad: 10, actividad: 2 }
        }
      },
      "05/11": {
        serrano: {
          positive: { luminosidad: 5, transitabilidad: 9, seguridad: 1, actividad: 17 },
          negative: { luminosidad: 0, transitabilidad: 1, seguridad: 6, actividad: 0 }
        },
        cochrane: {
          positive: { luminosidad: 1, transitabilidad: 1, seguridad: 1, actividad: 1 },
          negative: { luminosidad: 3, transitabilidad: 6, seguridad: 6, actividad: 0 }
        },
        blanco: {
          positive: { luminosidad: 0, transitabilidad: 3, seguridad: 0, actividad: 0 },
          negative: { luminosidad: 0, transitabilidad: 5, seguridad: 10, actividad: 1 }
        },
        errazuriz: {
          positive: { luminosidad: 2, transitabilidad: 6, seguridad: 3, actividad: 2 },
          negative: { luminosidad: 2, transitabilidad: 2, seguridad: 4, actividad: 4 }
        }
      },
      "06/11": {
        serrano: {
          positive: { luminosidad: 3, transitabilidad: 9, seguridad: 2, actividad: 20 },
          negative: { luminosidad: 0, transitabilidad: 1, seguridad: 6, actividad: 1 }
        },
        cochrane: {
          positive: { luminosidad: 0, transitabilidad: 2, seguridad: 1, actividad: 1 },
          negative: { luminosidad: 3, transitabilidad: 5, seguridad: 6, actividad: 0 }
        },
        blanco: {
          positive: { luminosidad: 1, transitabilidad: 3, seguridad: 0, actividad: 0 },
          negative: { luminosidad: 0, transitabilidad: 5, seguridad: 11, actividad: 1 }
        },
        errazuriz: {
          positive: { luminosidad: 3, transitabilidad: 7, seguridad: 4, actividad: 1 },
          negative: { luminosidad: 2, transitabilidad: 1, seguridad: 4, actividad: 5 }
        }
      },
      "08/11": {
        serrano: {
          positive: { luminosidad: 3, transitabilidad: 6, seguridad: 1, actividad: 11 },
          negative: { luminosidad: 3, transitabilidad: 1, seguridad: 9, actividad: 0 }
        },
        cochrane: {
          positive: { luminosidad: 0, transitabilidad: 2, seguridad: 1, actividad: 0 },
          negative: { luminosidad: 5, transitabilidad: 5, seguridad: 9, actividad: 0 }
        },
        blanco: {
          positive: { luminosidad: 0, transitabilidad: 1, seguridad: 1, actividad: 0 },
          negative: { luminosidad: 4, transitabilidad: 3, seguridad: 13, actividad: 0 }
        },
        errazuriz: {
          positive: { luminosidad: 1, transitabilidad: 4, seguridad: 3, actividad: 0 },
          negative: { luminosidad: 4, transitabilidad: 0, seguridad: 7, actividad: 4 }
        }
      },
      "13/11": {
        serrano: {
          positive: { luminosidad: 4, transitabilidad: 8, seguridad: 1, actividad: 17 },
          negative: { luminosidad: 0, transitabilidad: 1, seguridad: 5, actividad: 0 }
        },
        cochrane: {
          positive: { luminosidad: 1, transitabilidad: 2, seguridad: 0, actividad: 2 },
          negative: { luminosidad: 3, transitabilidad: 6, seguridad: 7, actividad: 0 }
        },
        blanco: {
          positive: { luminosidad: 0, transitabilidad: 2, seguridad: 0, actividad: 0 },
          negative: { luminosidad: 1, transitabilidad: 4, seguridad: 9, actividad: 1 }
        },
        errazuriz: {
          positive: { luminosidad: 2, transitabilidad: 6, seguridad: 3, actividad: 1 },
          negative: { luminosidad: 1, transitabilidad: 2, seguridad: 4, actividad: 4 }
        }
      },
      "15/11": {
        serrano: {
          positive: { luminosidad: 5, transitabilidad: 10, seguridad: 2, actividad: 25 },
          negative: { luminosidad: 0, transitabilidad: 1, seguridad: 3, actividad: 0 }
        },
        cochrane: {
          positive: { luminosidad: 1, transitabilidad: 3, seguridad: 0, actividad: 4 },
          negative: { luminosidad: 2, transitabilidad: 5, seguridad: 5, actividad: 0 }
        },
        blanco: {
          positive: { luminosidad: 0, transitabilidad: 3, seguridad: 0, actividad: 2 },
          negative: { luminosidad: 0, transitabilidad: 4, seguridad: 8, actividad: 1 }
        },
        errazuriz: {
          positive: { luminosidad: 4, transitabilidad: 8, seguridad: 2, actividad: 2 },
          negative: { luminosidad: 0, transitabilidad: 3, seguridad: 4, actividad: 3 }
        }
      }
    },

    // Buenos Aires · Campaña finalizada: 19, 20 y 21/11/2026. Conteos definitivos del tablero de resultados.
    // Orden de columnas del tablero: Paseo Colón, Azopardo, Ingeniero Huergo, Alicia Moreau de Justo.
    buenosAires: {
      "19/11": {
        paseoColon: {
          positive: { seguridad: 0, luminosidad: 1, transitabilidad: 4, actividad: 4 },
          negative: { seguridad: 2, luminosidad: 0, transitabilidad: 2, actividad: 3 }
        },
        azopardo: {
          positive: { seguridad: 1, luminosidad: 0, transitabilidad: 0, actividad: 6 },
          negative: { seguridad: 6, luminosidad: 2, transitabilidad: 2, actividad: 1 }
        },
        ingenieroHuergo: {
          positive: { seguridad: 2, luminosidad: 1, transitabilidad: 3, actividad: 0 },
          negative: { seguridad: 5, luminosidad: 0, transitabilidad: 1, actividad: 1 }
        },
        aliciaMoreau: {
          positive: { seguridad: 0, luminosidad: 2, transitabilidad: 4, actividad: 0 },
          negative: { seguridad: 3, luminosidad: 2, transitabilidad: 1, actividad: 4 }
        }
      },
      "20/11": {
        paseoColon: {
          positive: { seguridad: 0, luminosidad: 2, transitabilidad: 4, actividad: 0 },
          negative: { seguridad: 3, luminosidad: 2, transitabilidad: 1, actividad: 4 }
        },
        azopardo: {
          positive: { seguridad: 0, luminosidad: 0, transitabilidad: 2, actividad: 0 },
          negative: { seguridad: 3, luminosidad: 1, transitabilidad: 1, actividad: 0 }
        },
        ingenieroHuergo: {
          positive: { seguridad: 0, luminosidad: 1, transitabilidad: 2, actividad: 0 },
          negative: { seguridad: 1, luminosidad: 0, transitabilidad: 0, actividad: 2 }
        },
        aliciaMoreau: {
          positive: { seguridad: 0, luminosidad: 2, transitabilidad: 2, actividad: 1 },
          negative: { seguridad: 1, luminosidad: 2, transitabilidad: 0, actividad: 3 }
        }
      },
      "21/11": {
        paseoColon: {
          positive: { seguridad: 1, luminosidad: 2, transitabilidad: 1, actividad: 3 },
          negative: { seguridad: 1, luminosidad: 0, transitabilidad: 2, actividad: 2 }
        },
        azopardo: {
          positive: { seguridad: 0, luminosidad: 2, transitabilidad: 3, actividad: 0 },
          negative: { seguridad: 2, luminosidad: 0, transitabilidad: 1, actividad: 0 }
        },
        ingenieroHuergo: {
          positive: { seguridad: 0, luminosidad: 1, transitabilidad: 2, actividad: 0 },
          negative: { seguridad: 1, luminosidad: 0, transitabilidad: 6, actividad: 3 }
        },
        aliciaMoreau: {
          positive: { seguridad: 3, luminosidad: 4, transitabilidad: 0, actividad: 2 },
          negative: { seguridad: 1, luminosidad: 1, transitabilidad: 1, actividad: 0 }
        }
      }
    }
  };

  // Calendario definitivo del levantamiento 2026: seis jornadas de Valparaíso y tres de Buenos Aires.
  // Se deriva de los registros reales; no se crean jornadas sin observación.
  const OBSERVATION_DATES = [...new Set(Object.values(DAILY_DATA).flatMap(Object.keys))]
    .sort((a, b) => {
      const [da, ma] = a.split("/").map(Number);
      const [db, mb] = b.split("/").map(Number);
      return ma - mb || da - db;
    });

  /* 03. Operaciones compartidas de agregación */
  function sumValues(values = {}) { return Object.values(values).reduce((total, value) => total + Number(value || 0), 0); }

  function createEmptyVariables() { return Object.fromEntries(VARIABLE_ORDER.map(id => [id, 0])); }

  function aggregateRecords(records) {
    const positive = createEmptyVariables();
    const negative = createEmptyVariables();
    for (const record of records) {
      if (!record) continue;
      for (const variable of VARIABLE_ORDER) {
        positive[variable] += Number(record.positive?.[variable] || 0);
        negative[variable] += Number(record.negative?.[variable] || 0);
      }
    }
    return { positive, negative };
  }

  function aggregateRecordedStreet(cityId, streetId) {
    return aggregateRecords(Object.values(DAILY_DATA[cityId] || {}).map(day => day[streetId]));
  }

  /* 04. Territorios y recorridos */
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
        serrano: { id: "serrano", name: "Serrano", ...aggregateRecordedStreet("valparaiso", "serrano") },

        cochrane: { id: "cochrane", name: "Cochrane", ...aggregateRecordedStreet("valparaiso", "cochrane") },

        blanco: { id: "blanco", name: "Blanco", ...aggregateRecordedStreet("valparaiso", "blanco") },

        errazuriz: { id: "errazuriz", name: "Errázuriz", ...aggregateRecordedStreet("valparaiso", "errazuriz") }
      }
    },

    buenosAires: {
      id: "buenosAires",
      name: "Buenos Aires",
      country: "Argentina",
      studyArea: "Sector portuario",
      origin: null,
      destination: null,
      status: "complete", // Levantamiento finalizado: tres jornadas registradas.
      streets: {
        paseoColon: { id: "paseoColon", name: "Avenida Paseo Colón", ...aggregateRecordedStreet("buenosAires", "paseoColon") },
        azopardo: { id: "azopardo", name: "Azopardo", ...aggregateRecordedStreet("buenosAires", "azopardo") },
        ingenieroHuergo: { id: "ingenieroHuergo", name: "Av. Ingeniero Huergo", ...aggregateRecordedStreet("buenosAires", "ingenieroHuergo") },
        aliciaMoreau: { id: "aliciaMoreau", name: "Av. Alicia Moreau de Justo", ...aggregateRecordedStreet("buenosAires", "aliciaMoreau") }
      }
    }
  };

  function getCity(cityId) {
    if (cityId === "all") return {
      id: "all", name: "Valparaíso + Buenos Aires", country: "Chile + Argentina",
      studyArea: "Acumulado territorial", origin: null, destination: null,
      status: Object.values(DATA).every(city => city.status === "complete") ? "complete" : "partial",
      streets: {}
    };
    return DATA[cityId] || null;
  }

  function getStreet(cityId, streetId) { return getCity(cityId)?.streets[streetId] || null; }

  function hasCityData(cityId) {
    if (cityId === "all") return getAvailableCityIds().length > 0;
    return Boolean(DATA[cityId] && Object.keys(DATA[cityId].streets).length);
  }

  function getAvailableCityIds() { return Object.keys(DATA).filter(id => hasCityData(id)); }

  function getStreetIds(cityId) { return Object.keys(getCity(cityId)?.streets || {}); }
  function getStreets(cityId) { return Object.values(getCity(cityId)?.streets || {}); }

  /* 05. Jornadas y escalas de comparación */
  function getDateCityIds(date, cityId = "all") {
    return Object.keys(DAILY_DATA).filter(id => (cityId === "all" || id === cityId) && Boolean(DAILY_DATA[id]?.[date]));
  }

  function getObservationDates(cityId) {
    return OBSERVATION_DATES.filter(date => cityId === "all"
      ? Object.keys(DATA).some(id => Boolean(DAILY_DATA[id]?.[date]))
      : Boolean(DAILY_DATA[cityId]?.[date]));
  }

  function getDailyProfile(cityId, date, streetId = "general") {
    let records, cityIds;
    if (cityId === "all") {
      if (streetId !== "general") return null;
      cityIds = Object.keys(DATA).filter(id => Boolean(DAILY_DATA[id]?.[date]));
      if (!cityIds.length) return null;
      records = cityIds.flatMap(id => Object.values(DAILY_DATA[id][date]));
    } else {
      const day = DAILY_DATA[cityId]?.[date];
      if (!day || (streetId !== "general" && !day[streetId])) return null;
      records = streetId === "general" ? Object.values(day) : [day[streetId]];
    }
    const { positive, negative } = aggregateRecords(records);
    const positiveTotal = sumValues(positive), negativeTotal = sumValues(negative);
    return {
      cityId, ...(cityId === "all" ? { cityIds: getDateCityIds(date) } : {}), date, streetId,
      positive, negative, positiveTotal, negativeTotal, total: positiveTotal + negativeTotal
    };
  }

  /* Escalas de la escena: máximos por variable y polaridad en una jornada.
     La escala común abarca todos los territorios, sus acumulados y calles.
     Los porcentajes usan el total diario sin excluir variables no destacadas. */
  function getVisualizationScaleLimits(cityId = "all", streetId = "general", mode = "relative") {
    const scopes = mode === "common"
      ? [
          ["all", "general"],
          ...Object.keys(DATA).flatMap(id => [
            [id, "general"],
            ...getStreetIds(id).map(street => [id, street])
          ])
        ]
      : [[cityId, streetId]];
    let countMax = 1, peakPercent = 0;
    for (const [city, street] of scopes) {
      for (const date of getObservationDates(city)) {
        const day = getDailyProfile(city, date, street);
        if (!day?.total) continue;
        for (const variable of VARIABLE_ORDER) {
          for (const side of ["positive", "negative"]) {
            const value = Number(day[side]?.[variable] || 0);
            countMax = Math.max(countMax, value);
            peakPercent = Math.max(peakPercent, 100 * value / day.total);
          }
        }
      }
    }
    return { countMax, percentMax: Math.max(20, Math.ceil(peakPercent / 10) * 10) };
  }

  /* 06. Totales, balances y perfiles */
  function getPositiveTotal(street) { return street ? sumValues(street.positive) : 0; }
  function getNegativeTotal(street) { return street ? sumValues(street.negative) : 0; }
  function getStreetTotal(street) { return getPositiveTotal(street) + getNegativeTotal(street); }
  function getVariableTotal(street, variable) {
    return street ? Number(street.positive[variable] || 0) + Number(street.negative[variable] || 0) : 0;
  }
  function getVariableBalance(street, variable) {
    return street ? Number(street.positive[variable] || 0) - Number(street.negative[variable] || 0) : 0;
  }
  function getStreetBalance(street) { return getPositiveTotal(street) - getNegativeTotal(street); }
  function getVariableShare(street, variable) {
    const total = getStreetTotal(street);
    return total > 0 ? getVariableTotal(street, variable) / total : 0;
  }
  function getVariablePositiveRatio(street, variable) {
    const p = Number(street?.positive?.[variable] || 0), n = Number(street?.negative?.[variable] || 0);
    return p + n > 0 ? p / (p + n) : 0;
  }
  function getVariableNegativeRatio(street, variable) {
    const p = Number(street?.positive?.[variable] || 0), n = Number(street?.negative?.[variable] || 0);
    return p + n > 0 ? n / (p + n) : 0;
  }
  function getDominantVariable(street, type = "positive") {
    if (!street || !["positive", "negative"].includes(type)) return { variable: null, value: 0 };
    let variable = null, value = -Infinity;
    for (const id of VARIABLE_ORDER) {
      const count = Number(street[type][id] || 0);
      if (count > value) { variable = id; value = count; }
    }
    return { variable, value: value === -Infinity ? 0 : value };
  }

  // Una sola implementación de los perfiles para calles y territorios.
  function buildProfile(positive, negative) {
    const positiveTotal = sumValues(positive), negativeTotal = sumValues(negative);
    const total = positiveTotal + negativeTotal;
    const variables = Object.fromEntries(VARIABLE_ORDER.map(id => {
      const p = Number(positive[id] || 0), n = Number(negative[id] || 0), count = p + n;
      return [id, {
        positive: p, negative: n, total: count, balance: p - n,
        share: total > 0 ? count / total : 0,
        positiveRatio: count > 0 ? p / count : 0,
        negativeRatio: count > 0 ? n / count : 0
      }];
    }));
    return {
      positive,
      negative,
      positiveTotal,
      negativeTotal,
      total,
      balance: positiveTotal - negativeTotal,
      variables
    };
  }

  function getStreetProfile(cityId, streetId) {
    const city = getCity(cityId), street = getStreet(cityId, streetId);
    if (!city || !street) return null;
    return {
      id: street.id, name: street.name, cityId: city.id, city: city.name, country: city.country,
      ...buildProfile({ ...street.positive }, { ...street.negative }),
      dominantPositive: getDominantVariable(street, "positive"),
      dominantNegative: getDominantVariable(street, "negative")
    };
  }

  function aggregateCity(cityId) {
    if (cityId === "all") return aggregateAllCities();
    const city = getCity(cityId);
    if (!city) return null;
    const streets = Object.values(city.streets);
    const { positive, negative } = aggregateRecords(streets);
    return {
      id: city.id, name: city.name, country: city.country, studyArea: city.studyArea,
      status: city.status, streetCount: streets.length, ...buildProfile(positive, negative)
    };
  }

  function aggregateAllCities() {
    const availableCities = getAvailableCityIds();
    const streets = availableCities.flatMap(id => getStreets(id));
    const { positive, negative } = aggregateRecords(streets);
    const { id, name, country, studyArea, status } = getCity("all");
    return {
      id, name, country, studyArea, status, cityCount: availableCities.length,
      availableCities, streetCount: streets.length, ...buildProfile(positive, negative)
    };
  }

  /* 07. Validación de registros originales y acumulados */
  function validateData() {
    const issues = [];
    const check = (city, street, record, date) => {
      for (const type of ["positive", "negative"]) {
        for (const variable of VARIABLE_ORDER) {
          const value = record?.[type]?.[variable];
          if (!Number.isSafeInteger(value) || value < 0) {
            issues.push({ city, street, ...(date ? { date } : {}), type, variable, value });
          }
        }
      }
    };
    for (const [city, days] of Object.entries(DAILY_DATA)) {
      for (const [date, streets] of Object.entries(days)) {
        for (const [street, record] of Object.entries(streets)) check(city, street, record, date);
      }
    }
    for (const city of Object.values(DATA)) {
      for (const street of Object.values(city.streets)) check(city.id, street.id, street);
    }
    return { valid: issues.length === 0, issues };
  }

  /* 08. Evidencia cuantitativa para insights.js.
     Las campañas se mantienen separadas, incluso en el acumulado. */
  function getInsightContext({ cityId = "all", streetId = "general", variables = null,
    date = null, polarity = null, viewMode = "combined" } = {}) {
    if (cityId !== "all" && !DATA[cityId]) return null;
    if (cityId === "all" && streetId !== "general") return null;
    if (streetId !== "general" && !getStreet(cityId, streetId)) return null;
    if (polarity !== null && !["positive", "negative"].includes(polarity)) return null;
    if (!["combined", "positive", "negative"].includes(viewMode)) return null;

    const requested = Array.isArray(variables) ? variables : variables ? [variables] : [];
    if (requested.some(id => !VARIABLE_ORDER.includes(id))) return null;
    const ids = VARIABLE_ORDER.filter(id => !requested.length || requested.includes(id));
    const explicitFocus = requested.length > 0;
    const ratio = (n, d) => d > 0 ? n / d : null;
    const snapshot = (profile) => {
      const fullTotal = profile.total;
      const records = ids.map(id => {
        const positive = Number(profile.positive[id] || 0);
        const negative = Number(profile.negative[id] || 0);
        const total = positive + negative;
        return {
          id, label: VARIABLES[id].label, positive, negative, total,
          positiveRatio: ratio(positive, total), negativeRatio: ratio(negative, total),
          positiveShare: ratio(positive, fullTotal), negativeShare: ratio(negative, fullTotal)
        };
      });
      const positive = records.reduce((n, r) => n + r.positive, 0);
      const negative = records.reduce((n, r) => n + r.negative, 0);
      const total = positive + negative;
      return {
        fullTotal, positive, negative, total,
        positiveRatio: ratio(positive, total), negativeRatio: ratio(negative, total),
        records: records.map(r => ({ ...r, selectedShare: ratio(r.total, total) }))
      };
    };
    const cityIds = cityId === "all" ? getAvailableCityIds() : [cityId];
    const campaigns = cityIds.map(id => {
      const days = getObservationDates(id).flatMap(dayDate => {
        const profile = getDailyProfile(id, dayDate, streetId);
        return profile ? [{ date: dayDate, ...snapshot(profile) }] : [];
      });
      const changes = days.slice(1).flatMap((day, i) => {
        const prev = days[i];
        if (!prev.fullTotal || !day.fullTotal) return [];
        return day.records.flatMap((r, j) => ["positive", "negative"].map(side => ({
          cityId: id, from: prev.date, to: day.date, variable: r.id, polarity: side,
          countDelta: r[side] - prev.records[j][side],
          percentagePointDelta: 100 * (r[side + "Share"] - prev.records[j][side + "Share"])
        })));
      });
      const profile = streetId === "general" ? aggregateCity(id) : getStreetProfile(id, streetId);
      return {
        cityId: id, name: DATA[id].name, status: DATA[id].status,
        accumulated: profile ? snapshot(profile) : null, days, changes
      };
    });
    const profile = date !== null ? getDailyProfile(cityId, date, streetId)
      : streetId === "general" ? aggregateCity(cityId) : getStreetProfile(cityId, streetId);
    if (!profile) return null;
    const current = snapshot(profile);
    const currentCampaigns = date === null ? campaigns : campaigns.filter(c => c.days.some(d => d.date === date));
    const previous = date === null ? [] : currentCampaigns.flatMap(c => {
      const i = c.days.findIndex(d => d.date === date);
      return i > 0 ? [{ cityId: c.cityId, ...c.days[i - 1] }] : [];
    });
    return {
      cityId, streetId, date, polarity, viewMode, variableIds: ids, explicitFocus,
      territoryIds: currentCampaigns.map(c => c.cityId),
      place: streetId !== "general" ? getStreet(cityId, streetId).name
        : date !== null ? currentCampaigns.map(c => c.name).join(" + ") : getCity(cityId).name,
      current, campaigns, previous,
      changes: currentCampaigns.flatMap(c => c.changes.filter(ch => (date === null || ch.to === date) && (polarity === null || ch.polarity === polarity))),
      zoneTotal: polarity === null ? current.total : current[polarity],
      // La polaridad selecciona una zona; no modifica el denominador del balance.
      zoneShare: polarity === null
        ? ratio(current.total, current.fullTotal)
        : ratio(current[polarity], current.fullTotal)
    };
  }

  /* 09. API de datos: consultas activas y utilidades estadísticas para About */
  const DERIVED = {
    all: aggregateAllCities(),
    valparaiso: aggregateCity("valparaiso"),
    buenosAires: aggregateCity("buenosAires")
  };

  window.TramasData = {
    VARIABLES, VARIABLE_ORDER, OBSERVATION_DATES, DAILY_DATA, DATA, DERIVED,
    helpers: {
      getCity, getStreet, hasCityData, getAvailableCityIds, getStreetIds, getStreets,
      getObservationDates, getDateCityIds, getDailyProfile, getVisualizationScaleLimits,
      sumValues, getPositiveTotal, getNegativeTotal, getStreetTotal, getVariableTotal,
      getVariableBalance, getStreetBalance, getVariableShare, getVariablePositiveRatio,
      getVariableNegativeRatio, getDominantVariable, getStreetProfile, aggregateCity,
      aggregateAllCities, getInsightContext, validateData
    }
  };

  const validation = validateData();
  if (!validation.valid) console.warn("Problemas detectados en data.js:", validation.issues);
})();
