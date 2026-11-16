/* ============================================================
   TRAMAS PERCEPTUALES · app.js

   Controla:
   01. Entrada / salida de la visualización
   02. Territorio y recorrido
   03. Campo / Tiempo / Relaciones
   04. Completa / Positiva / Negativa
   05. Foco por variable
   06. Lectura dinámica
============================================================ */

/* ============================================================
   01. ESTADO
============================================================ */

const APP_STATE = {
  city: "valparaiso",
  street: "general",
  radialView: "field",
  view: "combined",
  variableFocus: null
};

/* ============================================================
   02. INTERFAZ
============================================================ */

const UI = {
  siteViewport: null,
  entryPanel: null,
  visualizationShell: null,

  enterVisualizationButtons: [],
  returnHomeButtons: [],
  resetViewportButtons: [],

  citySelect: null,
  streetSelect: null,

  radialViewButtons: [],
  viewButtons: [],
  legendItems: [],

  currentCity: null,
  currentStreet: null,

  streetDescription: null,
  positiveTotal: null,
  negativeTotal: null
};

/* ============================================================
   03. INICIALIZACIÓN
============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  cacheUI();
  initializeDataInterface();
  bindEvents();
  waitForVisualization();
});

/* ============================================================
   04. CAPTURAR ELEMENTOS
============================================================ */

function cacheUI() {

  UI.siteViewport = document.getElementById("site-viewport");
  UI.entryPanel = document.getElementById("inicio");
  UI.visualizationShell = document.getElementById("exploracion");
  UI.enterVisualizationButtons = Array.from(document.querySelectorAll("[data-enter-visualization]"));
  UI.returnHomeButtons = Array.from(document.querySelectorAll("[data-return-home]"));
  UI.resetViewportButtons = Array.from(document.querySelectorAll("[data-reset-viewport]"));
  UI.citySelect = document.getElementById("city-select");
  UI.streetSelect = document.getElementById("street-select");
  UI.radialViewButtons = Array.from(document.querySelectorAll("[data-radial-view]"));
  UI.viewButtons = Array.from(document.querySelectorAll("[data-view]"));
  UI.legendItems = Array.from(document.querySelectorAll(".viz-legend__item[data-variable]"));
  UI.currentCity = document.getElementById("current-city");
  UI.currentStreet = document.getElementById("current-street");
  UI.streetDescription = document.getElementById("street-description");
  UI.positiveTotal = document.getElementById("positive-total");
  UI.negativeTotal = document.getElementById("negative-total");

}

/* ============================================================
   05. INICIALIZAR DATOS
============================================================ */

function initializeDataInterface() {
  if (!window.TramasData) {
    console.error("TramasData no está disponible.");
    return;
  }

  populateCities();
  populateStreets(APP_STATE.city);

  updateRadialViewButtons();
  updateViewButtons();
  updateLegendButtons();

  updateGeneralReading();
}

/* ============================================================
   06. TERRITORIOS
============================================================ */

function populateCities() {
  if (!UI.citySelect) return;

  UI.citySelect.innerHTML = "";

  Object.values(TramasData.DATA).forEach(city => {
    const option = document.createElement("option");

    option.value = city.id;
    option.textContent = city.name;

    if ( !TramasData.helpers .hasCityData(city.id)) {
      option.textContent += " · próximamente";
    }

    UI.citySelect .appendChild(option);
  });

  UI.citySelect.value = APP_STATE.city;

}

/* ============================================================
   07. RECORRIDOS
============================================================ */

function populateStreets(cityId) {
  if (!UI.streetSelect) return;

  const streets = TramasData.helpers .getStreets(cityId);

  UI.streetSelect.innerHTML = "";

  if (!streets.length) {
    const option = document.createElement("option");

    option.value = "";
    option.textContent = "Datos pendientes";

    UI.streetSelect .appendChild(option);
    UI.streetSelect.disabled = true;

    APP_STATE.street = null;

    return;
  }

  UI.streetSelect.disabled = false;

  const general = document.createElement("option");

  general.value = "general";

  general.textContent = "General · acumulado";

  UI.streetSelect .appendChild(general);

  streets.forEach(street => {
    const option = document.createElement("option");

    option.value = street.id;
    option.textContent = street.name;

    UI.streetSelect .appendChild(option);
  });

  const exists = APP_STATE.street === "general" || streets.some(
    street => street.id === APP_STATE.street
  );

  if (!exists) {APP_STATE.street = "general";}

  UI.streetSelect.value = APP_STATE.street;
}

/* ============================================================
   08. EVENTOS
============================================================ */

function bindEvents() {

  /* Hero / Bajada → Visualización */
  UI.enterVisualizationButtons .forEach(button => {
    button.addEventListener(
      "click", event => {
        event.preventDefault();
        enterVisualization();
      }
    );
  });

  /* Visualización → Hero */
  UI.returnHomeButtons .forEach(button => {
    button.addEventListener(
      "click", event => {
        event.preventDefault();
        returnHome();
      }
    );
  });

  /* Territorio */
  UI.citySelect ?.addEventListener(
    "change", event => {setCity(event.target.value);}
  );

  /* Recorrido */
  UI.streetSelect ?.addEventListener(
    "change", event => {setStreet(event.target.value || null);}
  );

  /* Campo / Tiempo / Relaciones */
  UI.radialViewButtons .forEach(button => {
    button.addEventListener("click", () => {setRadialView(button.dataset.radialView);});
  });

  /* Completa / Positiva / Negativa */
  UI.viewButtons .forEach(button => {
    button.addEventListener("click", () => {setView(button.dataset.view);});
  });

  /* Variables */
  UI.legendItems .forEach(item => {
    item.addEventListener("click", () => {toggleVariableFocus(item.dataset.variable);});
  });

  /* Restablecer navegación del campo */
  UI.resetViewportButtons .forEach(button => {
    button.addEventListener("click", () => {resetVisualizationViewport();});
  });

  /* Resize */
  window.addEventListener("resize", resizeVisualizations);
}

/* ============================================================
   09. ENTRAR A LA VISUALIZACIÓN
============================================================ */

function enterVisualization() {
  if (!UI.siteViewport || !UI.visualizationShell) {
    return;
  }

  UI.siteViewport.scrollTo({
    left: UI.visualizationShell .offsetLeft,

    behavior:
      prefersReducedMotion()
        ? "auto"
        : "smooth"
  });

  requestAnimationFrame(resizeVisualizations);
}

/* ============================================================
   10. VOLVER AL HERO
============================================================ */

function returnHome() {
  if (!UI.siteViewport) return;

  if (UI.entryPanel) {
    UI.entryPanel.scrollTo({
      top: 0,
      behavior: "auto"
    });
  }

  UI.siteViewport.scrollTo({
    left: 0,

    behavior:
      prefersReducedMotion()
        ? "auto"
        : "smooth"
  });

  requestAnimationFrame(
    resizeVisualizations
  );
}

/* ============================================================
   11. CAMBIAR TERRITORIO
============================================================ */

function setCity(cityId) {
  if (!TramasData.DATA[cityId]) {
    return;
  }

  APP_STATE.city = cityId;
  APP_STATE.street = "general";
  APP_STATE.variableFocus = null;


  if (UI.citySelect) {
    UI.citySelect.value = cityId;
  }


  populateStreets(cityId);

  updateLegendButtons();
  syncVisualization();
  updateGeneralReading();
}

/* ============================================================
   12. CAMBIAR RECORRIDO
============================================================ */

function setStreet(streetId) {
  if (!streetId) {
    APP_STATE.street = null;

    syncVisualization();
    updateGeneralReading();

    return;
  }

  if (
    streetId !== "general" && !TramasData.helpers.getStreet(
      APP_STATE.city,
      streetId
    )) {
    return;
  }

  APP_STATE.street = streetId;

  if (UI.streetSelect) {
    UI.streetSelect.value = streetId;
  }

  syncVisualization();
  updateGeneralReading();
}

/* ============================================================
   13. CAMBIAR MODO DE LECTURA
============================================================ */

function setRadialView(view) {
  if (
    ![
      "field",
      "rings",
      "pulse"
    ].includes(view)
  ) {return;}

  APP_STATE.radialView = view;

  updateRadialViewButtons();

  window.TramasVisualization
    ?.setRadialView?.(view);
}

/* ============================================================
   14. CAMBIAR VALORACIÓN
============================================================ */

function setView(view) {
  if (
    ![
      "combined",
      "positive",
      "negative"
    ].includes(view)
  ) {return;}

  APP_STATE.view = view;

  updateViewButtons();

  window.TramasVisualization
    ?.setView?.(view);
}

/* ============================================================
   15. FILTRO DE VARIABLE
============================================================ */

function toggleVariableFocus(variable) {
  if (
    !getVariableIds()
      .includes(variable)
  ) {return;}

  APP_STATE.variableFocus = APP_STATE.variableFocus === variable ? null : variable;

  updateLegendButtons();

  window.TramasVisualization
    ?.setVariableFocus?.(APP_STATE.variableFocus);
}

/* ============================================================
   16. ESTADO DE MODOS
============================================================ */

function updateRadialViewButtons() {
  UI.radialViewButtons .forEach(button => {
    const active = button.dataset.radialView === APP_STATE.radialView;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

/* ============================================================
   17. ESTADO DE VALORACIÓN
============================================================ */

function updateViewButtons() {
  UI.viewButtons .forEach(button => {
    const active = button.dataset.view === APP_STATE.view;

    button.classList.toggle(
      "is-active", active
    );

    button.setAttribute(
      "aria-pressed", String(active)
    );
  });
}

/* ============================================================
   18. ESTADO DE VARIABLES
============================================================ */

function updateLegendButtons() {
  UI.legendItems .forEach(item => {
    const variable = item.dataset.variable;
    const active = APP_STATE.variableFocus === variable;
    const muted = APP_STATE.variableFocus && !active;

    item.classList.toggle( "is-active", active);
    item.classList.toggle("is-muted", Boolean(muted));
    item.setAttribute("aria-pressed", String(active));
  });
}

/* ============================================================
   19. ESPERAR VISUALIZATION.JS
============================================================ */

function waitForVisualization(attempt = 0) {
  if (window.TramasVisualization ?.perceptual) {
    syncVisualization();
    updateGeneralReading();
    resizeVisualizations();

    return;
  }

  if (attempt > 180) {
    console.warn("No fue posible conectar app.js con visualization.js.");

    return;
  }

  requestAnimationFrame(() => {waitForVisualization(attempt + 1);});
}

/* ============================================================
   20. SINCRONIZAR VISUALIZACIÓN
============================================================ */

function syncVisualization() {
  const visualization = window.TramasVisualization;

  if (!visualization) return;

  visualization.setStreet?.(APP_STATE.city, APP_STATE.street || "__sin_datos__");
  visualization.setRadialView?.(APP_STATE.radialView);
  visualization.setView?.(APP_STATE.view);
  visualization.setVariableFocus?.(APP_STATE.variableFocus);
}

/* ============================================================
   21. LECTURA DINÁMICA
============================================================ */

function updateGeneralReading() {
  if (!window.TramasData) return;

  const city = TramasData.helpers .getCity(APP_STATE.city);

  if (UI.currentCity) {UI.currentCity.textContent = city?.name || APP_STATE.city;}

  if (!APP_STATE.street) {
    if (UI.currentStreet) {
      UI.currentStreet.textContent ="Datos pendientes";
    }

    if (UI.positiveTotal) {
      UI.positiveTotal.textContent = "—";
    }

    if (UI.negativeTotal) {
      UI.negativeTotal.textContent = "—";
    }

    if (UI.streetDescription) {
      UI.streetDescription.textContent = `${city?.name || "Este territorio"} aún no posee datos disponibles.`;
    }

    return;
  }

  const general = APP_STATE.street === "general";

  const profile = general
    ? TramasData.helpers .aggregateCity(APP_STATE.city)
    : TramasData.helpers .getStreetProfile(APP_STATE.city, APP_STATE.street);

  if (!profile) return;

  if (UI.currentStreet) {
    UI.currentStreet.textContent = general
      ? "General · acumulado"
      : profile.name;
  }

  if (UI.positiveTotal) {UI.positiveTotal.textContent = profile.positiveTotal;}
  if (UI.negativeTotal) {UI.negativeTotal.textContent = profile.negativeTotal;}
  if (!UI.streetDescription) {return;}

  const dominantPositive = TramasData.helpers .getDominantVariable(profile, "positive");
  const dominantNegative = TramasData.helpers .getDominantVariable(profile, "negative");

  const positiveVariable = getVariableLabel(dominantPositive?.variable);
  const negativeVariable = getVariableLabel(dominantNegative?.variable);


  let text =
    general
      ? `El acumulado reúne ${profile.total} fichas registradas en ${city?.name || "el territorio"}.`
      : `${profile.name} reúne ${profile.total} fichas registradas.`;

  if (!general) {
    if (profile.positiveTotal > profile.negativeTotal) {text += " Predominan las valoraciones positivas.";}

    else if (profile.negativeTotal > profile.positiveTotal) {text += " Predominan las valoraciones negativas.";}

    else {text += " Las valoraciones se encuentran equilibradas.";}
  }

  if (dominantPositive?.value > 0) {text += ` ${positiveVariable} concentra la mayor presencia positiva.`;}

  if (dominantNegative?.value > 0) {text += ` ${negativeVariable} concentra la mayor presencia negativa.`;}

  UI.streetDescription.textContent = text;
}

/* ============================================================
   22. RESTABLECER VISTA
============================================================ */

function resetVisualizationViewport() {
  const visualization = window.TramasVisualization;
  visualization ?.resetViewport?.();
  visualization ?.perceptual ?.resetViewport?.();
}

/* ============================================================
   23. RESIZE
============================================================ */

function resizeVisualizations() {
  const visualization = window.TramasVisualization;

  if (!visualization) return;

  visualization.hero ?.resize?.();

  visualization.perceptual ?.resize?.();
}

/* ============================================================
   24. UTILIDADES
============================================================ */

function getVariableIds() {
  return (
    TramasData.VARIABLE_ORDER ||
    Object.keys(TramasData.VARIABLES)
  );
}

function getVariableLabel(variable) {
  if (!variable) return "";

  return (
    TramasData.VARIABLES[variable] ?.label || variable
  );
}

function prefersReducedMotion() {
  return window
    .matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
}

/* ============================================================
   25. API PÚBLICA
============================================================ */

window.TramasApp = {

  state: APP_STATE,

  enterVisualization() {enterVisualization();},
  returnHome() {returnHome();},
  setCity(cityId) {setCity(cityId);},
  setStreet(streetId) {setStreet(streetId);},
  setRadialView(view) {setRadialView(view);},
  setView(view) {setView(view);},

  setVariableFocus(variable) {
    if (variable === null) {
      APP_STATE.variableFocus = null;
      updateLegendButtons();
      window.TramasVisualization ?.setVariableFocus?.(null);

      return;
    }

    APP_STATE.variableFocus = variable;

    updateLegendButtons();

    window.TramasVisualization ?.setVariableFocus?.(variable);
  },

  resetViewport() {resetVisualizationViewport();},

  refresh() {
    syncVisualization();
    updateGeneralReading();
    resizeVisualizations();
  }

};