/* TRAMAS PERCEPTUALES · app.js
   Control de navegación, filtros, accesibilidad y enlaces compartibles. */
(() => {
  "use strict";

  /* 01. ESTADO */
  const APP_STATE = {
    city: "all",
    street: "general",
    radialView: "pulse",
    view: "combined",
    variableFocus: null,
    sidebarCollapsed: false,
    scaleMode: "relative"
  };

  /* 02. INTERFAZ */
  const UI = {
    siteViewport: null,
    visualizationShell: null,
    visualizationEcosystem: null,
    presentation: null,
    presentationCue: null,
    floatingControls: null,
    canvas: null,
    shapesNote: null,
    softHint: null,
    sidebar: null,
    sidebarToggleButtons: [],
    sidebarRevealButton: null,
    enterVisualizationButtons: [],
    returnHomeButtons: [],
    resetViewportButtons: [],
    zoomInButtons: [],
    zoomOutButtons: [],
    scaleButtons: [],
    shareButton: null,
    shareStatus: null,
    cityButtons: null,
    streetButtons: null,
    streetControl: null,
    radialViewButtons: [],
    legendItems: [],
    a11yToggleButton: null,
    a11yPanel: null,
    a11yCloseButton: null,
    a11yContrast: null,
    a11yDark: null,
    a11yMotion: null,
    a11yFilter: null
  };

  /* 03. INICIALIZACIÓN */
  document.addEventListener("DOMContentLoaded", () => {
    cacheUI();
    initialSharedState = readExplorationURL();
    if (initialSharedState) Object.assign(APP_STATE, initialSharedState.state);
    initializeDataInterface();
    updateScaleButtons();
    bindEvents();
    setSidebarCollapsed(APP_STATE.sidebarCollapsed);
    initializeContinuousScene();
    waitForVisualization();
  });

  /* 04. CAPTURAR ELEMENTOS */
  function cacheUI() {
    UI.siteViewport = document.getElementById("site-viewport");
    UI.visualizationShell = document.getElementById("exploracion");
    UI.visualizationEcosystem = document.querySelector(".visualization-ecosystem");
    UI.sidebar = document.getElementById("viz-sidebar");
    UI.presentation = document.querySelector(".presentation");
    UI.presentationCue = document.querySelector(".presentation-scroll");
    UI.floatingControls = document.querySelector(".viz-floating-controls");
    UI.canvas = document.querySelector(".radial-visual__canvas");
    UI.shapesNote = document.getElementById("a11y-shapes-note");
    UI.softHint = document.getElementById("viz-soft-hint");
    UI.sidebarToggleButtons = Array.from(document.querySelectorAll("[data-sidebar-toggle]"));
    UI.sidebarRevealButton = document.querySelector("[data-sidebar-toggle-show]");
    UI.enterVisualizationButtons = Array.from(document.querySelectorAll("[data-enter-visualization]"));
    UI.returnHomeButtons = Array.from(document.querySelectorAll("[data-return-home]"));
    UI.resetViewportButtons = Array.from(document.querySelectorAll("[data-reset-viewport]"));
    UI.zoomInButtons = Array.from(document.querySelectorAll("[data-zoom-in]"));
    UI.zoomOutButtons = Array.from(document.querySelectorAll("[data-zoom-out]"));
    UI.scaleButtons = Array.from(document.querySelectorAll("[data-scale-mode]"));
    UI.shareButton = document.querySelector("[data-share-exploration]");
    UI.shareStatus = document.querySelector(".viz-share-status");
    UI.cityButtons = document.getElementById("city-buttons");
    UI.streetButtons = document.getElementById("street-buttons");
    UI.streetControl = document.getElementById("street-control");
    UI.radialViewButtons = Array.from(document.querySelectorAll("[data-radial-view]"));
    UI.legendItems = Array.from(document.querySelectorAll(".viz-legend__item[data-variable]"));
    UI.a11yToggleButton = document.getElementById("a11y-toggle-btn");
    UI.a11yPanel = document.getElementById("a11y-panel");
    UI.a11yCloseButton = document.getElementById("a11y-panel-close");
    UI.a11yContrast = document.getElementById("a11y-contrast");
    UI.a11yDark = document.getElementById("a11y-dark");
    UI.a11yMotion = document.getElementById("a11y-motion");
    UI.a11yFilter = document.getElementById("a11y-filter");
  }

  /* 05. INICIALIZAR INTERFAZ */
  function initializeDataInterface() {
    if (!window.TramasData) {
      console.error("TramasData no está disponible.");
      return;
    }
    const streetCount = document.getElementById("intro-street-count");
    const overview = TramasData.helpers.aggregateAllCities();
    if (streetCount) streetCount.textContent = overview.streetCount;
    const introTotal = document.getElementById("intro-fiche-count");
    if (introTotal) introTotal.textContent = overview.total;
    populateCities();
    populateStreets(APP_STATE.city);
    updateRadialViewButtons();
    updateLegendButtons();
    scheduleExplorationURL();
    if (UI.a11yMotion && prefersReducedMotion()) UI.a11yMotion.checked = true;
    document.body.classList.toggle("is-motion-paused", Boolean(UI.a11yMotion?.checked));
  }

  /* 06. TERRITORIOS */
  function createChoiceButton(key, id, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset[key] = id;
    button.textContent = label;
    if (key === "city") {
      button.classList.add("viz-city-btn");
      if (id === "all") button.classList.add("viz-city-btn--all");
      if (id === "valparaiso") button.classList.add("viz-city-btn--valparaiso");
      if (id === "buenosAires") button.classList.add("viz-city-btn--buenosAires");
    }
    return button;
  }
  function populateCities() {
    if (!UI.cityButtons) return;
    UI.cityButtons.replaceChildren();
    const choices = [{ id: "all", name: "Valparaíso + Buenos Aires" }, ...Object.values(TramasData.DATA)];
    choices.forEach(city => {
      const label = city.id !== "all" && !TramasData.helpers.hasCityData(city.id)
        ? `${city.name} · sin registros` : city.name;
      UI.cityButtons.append(createChoiceButton("city", city.id, label));
    });
    updateChoiceButtons();
  }
  function updateChoiceButtons() {
    for (const [group, key, selected] of [
      [UI.cityButtons, "city", APP_STATE.city],
      [UI.streetButtons, "street", APP_STATE.street]
    ]) {
      group?.querySelectorAll("button").forEach(button => {
        const active = button.dataset[key] === selected;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
  }

  /* 07. RECORRIDOS */
  function populateStreets(cityId) {
    if (!UI.streetButtons || !UI.streetControl) return;
    UI.streetButtons.replaceChildren();
    UI.streetControl.hidden = cityId === "all";
    if (cityId === "all") {
      APP_STATE.street = "general";
      updateChoiceButtons();
      return;
    }
    const streets = TramasData.helpers.getStreets(cityId);
    if (!streets.length) {
      APP_STATE.street = null;
      UI.streetButtons.textContent = "Sin registros";
      updateChoiceButtons();
      return;
    }
    if (
      APP_STATE.street !== "general" &&
      !streets.some(street => street.id === APP_STATE.street)
    ) APP_STATE.street = "general";
    [{ id: "general", name: "General · acumulado" }, ...streets].forEach(street => {
      UI.streetButtons.append(createChoiceButton("street", street.id, street.name));
    });
    updateChoiceButtons();
  }

  /* 08. EVENTOS */
  function bindEvents() {
    /* Hero / Bajada → Visualización */
    UI.enterVisualizationButtons.forEach(button => {
      button.addEventListener("click", event => {
        event.preventDefault();
        enterVisualization();
      });
    });
    /* Visualización → Hero */
    UI.returnHomeButtons.forEach(button => {
      button.addEventListener("click", event => {
        event.preventDefault();
        returnHome();
      });
    });
    /* Barra lateral plegable */
    UI.sidebarToggleButtons.forEach(button => {
      button.addEventListener("click", () => {
        toggleSidebar();
      });
    });
    UI.sidebarRevealButton?.addEventListener("click", () => {
      setSidebarCollapsed(false);
    });
    /* Territorio */
    UI.cityButtons?.addEventListener("click", event => {
      const button = event.target.closest("button[data-city]");
      if (button && button.dataset.city !== APP_STATE.city) setCity(button.dataset.city);
    });
    /* Recorrido */
    UI.streetButtons?.addEventListener("click", event => {
      const button = event.target.closest("button[data-street]");
      if (button && button.dataset.street !== APP_STATE.street) setStreet(button.dataset.street);
    });
    /* Relaciones / Síntesis perceptual */
    UI.radialViewButtons.forEach(button => {
      button.addEventListener("click", () => {
        setRadialView(button.dataset.radialView);
      });
    });
    /* Variables */
    UI.legendItems.forEach(item => {
      item.addEventListener("click", () => {
        toggleVariableFocus(item.dataset.variable);
      });
    });
    /* Zoom accesible */
    UI.zoomInButtons.forEach(button => {
      button.addEventListener("click", () => {
        window.TramasVisualization?.zoomIn?.();
      });
    });
    UI.zoomOutButtons.forEach(button => {
      button.addEventListener("click", () => {
        window.TramasVisualization?.zoomOut?.();
      });
    });
    /* Escala de los datos, independiente de los filtros y del zoom */
    UI.scaleButtons.forEach(button => {
      button.addEventListener("click", () => setScaleMode(button.dataset.scaleMode));
    });
    UI.shareButton?.addEventListener("click", copyExplorationLink);
    document.addEventListener("tramas:pinchange", scheduleExplorationURL);
    /* Restablecer vista */
    UI.resetViewportButtons.forEach(button => {
      button.addEventListener("click", () => {
        resetVisualizationViewport();
      });
    });
    /* Accesibilidad */
    UI.a11yToggleButton?.addEventListener("click", () => {
      toggleAccessibilityPanel();
    });
    UI.a11yCloseButton?.addEventListener("click", () => {
      closeAccessibilityPanel();
    });
    UI.a11yContrast?.addEventListener("change", event => {
      const enabled = Boolean(event.target.checked);
      document.body.classList.toggle(
        "theme-high-contrast",
        enabled
      );
      window.TramasVisualization
        ?.setHighContrast?.(enabled);
    });
    UI.a11yDark?.addEventListener("change", event => {
      const enabled = Boolean(event.target.checked);
      document.body.classList.toggle("theme-dark", enabled);
      window.TramasVisualization?.setDarkMode(enabled);
    });
    UI.a11yMotion?.addEventListener("change", event => {
      const paused = Boolean(event.target.checked);
      document.body.classList.toggle("is-motion-paused", paused);
      window.TramasVisualization
        ?.setMotionEnabled?.(!paused);
    });
    UI.a11yFilter?.addEventListener("change", event => {
      applyAccessibilityFilter(event.target.value);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeAccessibilityPanel();
      }
    });
    window.addEventListener("resize", resizeVisualizations);
  }

  /* 09. BARRA LATERAL PLEGABLE */
  function toggleSidebar() {
    setSidebarCollapsed(!APP_STATE.sidebarCollapsed);
  }
  function setSidebarCollapsed(collapsed) {
    APP_STATE.sidebarCollapsed = Boolean(collapsed);
    const expanded = !APP_STATE.sidebarCollapsed;
    const label = expanded ? "Ocultar barra lateral" : "Mostrar barra lateral";
    UI.visualizationEcosystem?.classList.toggle("is-sidebar-collapsed", !expanded);
    UI.sidebarToggleButtons.forEach(button => {
      button.setAttribute("aria-expanded", String(expanded));
      button.setAttribute("aria-label", label);
      button.title = label;
    });
    if (UI.sidebarRevealButton) {
      UI.sidebarRevealButton.hidden = expanded;
      UI.sidebarRevealButton.setAttribute("aria-expanded", String(!expanded));
    }
    scheduleContinuousScene();
    requestAnimationFrame(resizeVisualizations);
  }

  /* 10. ENTRAR A LA VISUALIZACIÓN */
  // La página tiene una sola escena persistente, conducida por el scroll vertical.
  let sceneProgress = 0;
  let continuousFrame = 0;
  let explorationReady = false;
  // Una vez completada la transición, solo Inicio puede liberar el bloqueo.
  let explorationLocked = false;
  let returningHome = false;
  const smoothRange = (value, start, end) => {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  function initializeContinuousScene() {
    UI.siteViewport?.addEventListener("scroll", scheduleContinuousScene, { passive: true });
    window.addEventListener("resize", scheduleContinuousScene);
    scheduleContinuousScene();
  }
  function scheduleContinuousScene() {
    if (continuousFrame) return;
    continuousFrame = requestAnimationFrame(() => {
      continuousFrame = 0;
      updateContinuousScene();
    });
  }
  function updateContinuousScene() {
    const scroll = UI.siteViewport, stage = UI.visualizationShell;
    if (!scroll || !stage) return;
    const maxScroll = Math.max(1, scroll.scrollHeight - scroll.clientHeight);
    // Conserva el punto final también ante cambios de tamaño o desplazamientos
    // programáticos provocados por foco, teclado o navegador.
    if (explorationLocked && Math.abs(scroll.scrollTop - maxScroll) > 0.5) {
      scroll.scrollTop = maxScroll;
    }
    sceneProgress = Math.max(0, Math.min(1, scroll.scrollTop / maxScroll));
    const arrivedHome = returningHome && scroll.scrollTop <= 0.5;
    if (arrivedHome) {
      returningHome = false;
      scroll.classList.remove("is-exploration-locked");
    }
    if (!returningHome && !explorationLocked && sceneProgress >= .995) {
      explorationLocked = true;
      scroll.classList.add("is-exploration-locked");
      scroll.scrollTop = maxScroll;
    }
    if (explorationLocked) sceneProgress = 1;
    const p = prefersReducedMotion() ? (sceneProgress < .5 ? 0 : 1) : sceneProgress;
    const ready = explorationLocked;
    const title = smoothRange(p, .04, .52);
    const sidebar = smoothRange(p, .63, .99);
    const mobile = window.innerWidth <= 960;
    const s = stage.style;
    s.setProperty("--intro-opacity", 1 - title);
    s.setProperty("--intro-shift", `${-title * Math.min(stage.clientHeight * .52, 420)}px`);
    s.setProperty("--cue-opacity", 1 - smoothRange(p, .10, .35));
    s.setProperty("--caption-opacity", smoothRange(p, .28, .48) * (1 - smoothRange(p, .65, .85)));
    s.setProperty("--sidebar-progress", sidebar);
    s.setProperty("--sidebar-x", mobile ? "0%" : `${(sidebar - 1) * 100}%`);
    s.setProperty("--sidebar-y", mobile ? `${(sidebar - 1) * 100}%` : "0%");
    s.setProperty("--controls-opacity", smoothRange(p, .82, .995));
    stage.classList.toggle("is-exploring", ready);
    const intro = UI.presentation;
    const cue = UI.presentationCue;
    if (intro) intro.inert = p >= .52;
    if (cue) {
      cue.inert = p >= .35 || returningHome;
      if (arrivedHome) cue.focus({ preventScroll: true });
    }
    if (UI.sidebar) UI.sidebar.inert = !ready || APP_STATE.sidebarCollapsed;
    const controls = UI.floatingControls;
    if (controls) controls.inert = !ready;
    if (UI.sidebarRevealButton) UI.sidebarRevealButton.hidden = !ready || !APP_STATE.sidebarCollapsed;
    const scene = window.TramasVisualization?.perceptual;
    if (scene) {
      if (explorationReady && !ready) {
        closeAccessibilityPanel();
        scene.resetViewport();
        scene.setStreet("all", "general");
        scene.setViewMode("combined");
      }
      scene.presentationProgress = p;
      scene.interactionEnabled = ready;
      scene.sidebarExtent = APP_STATE.sidebarCollapsed
        ? 0
        : (mobile ? UI.sidebar?.offsetHeight || 0 : UI.sidebar?.offsetWidth || 0);
      scene.sidebarMobile = mobile;
      scene.relationReveal = smoothRange(p, .52, .96);
      scene.setSynthesis(ready && APP_STATE.radialView === "field");
      // No se altera el perfil de exploración al volver a la portada.
      if (ready && !explorationReady) syncVisualization();
      else if (!ready) {
        scene.cityId = "all";
        scene.streetId = "general";
        scene.viewMode = "combined";
        scene.setVariableFocus(null);
      }
    }
    const justEntered = ready && !explorationReady;
    explorationReady = ready;
    if (justEntered) scheduleExplorationURL();
  }
  function enterVisualization() {
    if (!UI.siteViewport || explorationLocked || returningHome) return;
    UI.siteViewport.scrollTo({
      top: UI.siteViewport.scrollHeight,
      behavior: prefersReducedMotion() ? "auto" : "smooth"
    });
  }
  function returnHome() {
    if (!UI.siteViewport || returningHome) return;
    explorationLocked = false;
    returningHome = true;
    clearExplorationURL();
    // overflow:hidden mantiene bloqueado el scroll del usuario durante el
    // regreso, pero admite el desplazamiento programático del botón Inicio.
    UI.siteViewport.classList.add("is-exploration-locked");
    UI.siteViewport.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    scheduleContinuousScene();
  }

  /* 11. CAMBIAR TERRITORIO */
  function setCity(cityId) {
    if (cityId !== "all" && !Object.hasOwn(TramasData.DATA, cityId)) return;
    APP_STATE.city = cityId;
    APP_STATE.street = "general";
    // El cambio de territorio conserva el foco elegido (o la comparación completa).
    populateStreets(cityId);
    updateLegendButtons();
    commitExplorationState();
  }

  /* 12. CAMBIAR RECORRIDO */
  function setStreet(streetId) {
    /*
      El acumulado de todos los territorios
      no posee calles individuales.
    */
    if (APP_STATE.city === "all") {
      APP_STATE.street = "general";
      updateChoiceButtons();
      commitExplorationState();
      return;
    }
    if (!streetId) {
      APP_STATE.street = null;
      commitExplorationState();
      return;
    }
    if (
      streetId !== "general" &&
      !TramasData.helpers.getStreetIds(APP_STATE.city).includes(streetId)
    ) {
      return;
    }
    APP_STATE.street = streetId;
    updateChoiceButtons();
    commitExplorationState();
  }

  /* 13. CAMBIAR MODO DE LECTURA */
  function setRadialView(view) {
    if (!["field", "pulse"].includes(view)) return;
    APP_STATE.radialView = view;
    // Se conserva el foco: las mismas series continúan en la otra geometría.
    updateRadialViewButtons();
    updateLegendButtons();
    commitExplorationState();
  }

  /* 14. CAMBIAR VALORACIÓN */
  function setView(view) {
    if (!["combined", "positive", "negative"].includes(view)) return;
    APP_STATE.view = view;
    scheduleExplorationURL();
    window.TramasVisualization?.setView?.(view);
  }

  /* 15. FILTRO DE VARIABLE */
  function toggleVariableFocus(variable) {
    if (!getVariableIds().includes(variable)) return;
    const selected = APP_STATE.variableFocus || [];
    setVariableFocus(
      selected.includes(variable)
        ? selected.filter(v => v !== variable)
        : [...selected, variable]
    );
  }

  // El foco enfatiza una trayectoria; las otras permanecen visibles.
  function setVariableFocus(variable) {
    const selected = [
      ...new Set(
        (Array.isArray(variable) ? variable : variable ? [variable] : [])
          .filter(v => getVariableIds().includes(v))
      )
    ];
    APP_STATE.variableFocus = selected.length ? selected : null;
    updateRadialViewButtons();
    updateLegendButtons();
    commitExplorationState();
  }

  /* 16. ESTADO DE MODOS */
  function updateRadialViewButtons() {
    UI.radialViewButtons.forEach(button => {
      const active = button.dataset.radialView === APP_STATE.radialView;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  /* 17. ESTADO DE VARIABLES */
  function updateLegendButtons() {
    if (UI.softHint) {
      const synthesis = APP_STATE.radialView === "field";
      UI.softHint.textContent = synthesis
        ? "Selecciona variables para destacar sus trayectorias."
        : "Activa una o más variables para conectar sus trayectorias.";
      const shouldInvite = !APP_STATE.variableFocus?.length;
      UI.softHint.classList.toggle("is-visible", shouldInvite);
    }
    UI.legendItems.forEach(item => {
      const variable = item.dataset.variable;
      const active = (APP_STATE.variableFocus || []).includes(variable);
      const muted = APP_STATE.variableFocus && !active;
      item.classList.toggle("is-active", active);
      item.classList.toggle("is-muted", Boolean(muted));
      item.setAttribute("aria-pressed", String(active));
      item.title = APP_STATE.radialView === "pulse"
        ? (active
          ? "Ocultar trayectoria de esta variable"
          : `Mostrar trayectoria de ${getVariableLabel(variable)}`)
        : (active ? "Quitar énfasis de esta variable" : `Resaltar ${getVariableLabel(variable)}`);
    });
  }

  /* 18. ESPERAR VISUALIZATION.JS */
  function waitForVisualization(attempt = 0) {
    if (window.TramasVisualization?.perceptual) {
      if (initialSharedState && UI.siteViewport) {
        // Un enlace documental entra directamente al estado seleccionado.
        const shared = initialSharedState;
        initialSharedState = null;
        explorationLocked = true;
        UI.siteViewport.classList.add("is-exploration-locked");
        UI.siteViewport.scrollTop = UI.siteViewport.scrollHeight;
        updateContinuousScene();
        window.TramasVisualization.perceptual.restoreSharedPin(shared.pin);
      } else {
        updateContinuousScene();
        if (explorationReady) syncVisualization();
      }
      scheduleExplorationURL();
      applyAccessibilityFilter(UI.a11yFilter?.value || "none");
      document.body.classList.toggle("theme-dark", Boolean(UI.a11yDark?.checked));
      window.TramasVisualization.setDarkMode(Boolean(UI.a11yDark?.checked));
      resizeVisualizations();
      return;
    }
    if (attempt > 180) {
      console.warn("No fue posible conectar app.js con visualization.js.");
      return;
    }
    requestAnimationFrame(() => {
      waitForVisualization(attempt + 1);
    });
  }

  /* 19. SINCRONIZAR VISUALIZACIÓN */
  function setScaleMode(mode) {
    if (!["relative", "common"].includes(mode)) return;
    APP_STATE.scaleMode = mode;
    updateScaleButtons();
    window.TramasVisualization?.setScaleMode?.(mode);
    scheduleExplorationURL();
  }
  function updateScaleButtons() {
    UI.scaleButtons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.scaleMode === APP_STATE.scaleMode));
    });
  }

  // Cada cambio de filtro sincroniza primero la escena y luego el enlace.
  function commitExplorationState() {
    syncVisualization();
    scheduleExplorationURL();
  }
  function syncVisualization() {
    const visualization = window.TramasVisualization;
    if (!visualization) return;
    visualization.setStreet?.(
      APP_STATE.city,
      APP_STATE.street || "__sin_datos__"
    );
    visualization.setRadialView?.("field");
    visualization.setScaleMode?.(APP_STATE.scaleMode);
    visualization.setView?.(APP_STATE.view);
    visualization.setVariableFocus?.(APP_STATE.variableFocus);
    if (visualization.perceptual) {
      visualization.perceptual.relationReveal = 1;
      visualization.perceptual.setSynthesis(APP_STATE.radialView === "field");
    }
  }

  /* 20. ACCESIBILIDAD */
  function setAccessibilityPanel(open) {
    if (!UI.a11yPanel || !UI.a11yToggleButton) return;
    UI.a11yPanel.hidden = !open;
    UI.a11yToggleButton.setAttribute("aria-expanded", String(open));
    if (open) UI.a11yPanel.querySelector("input, select, button")?.focus();
  }
  function toggleAccessibilityPanel() {
    setAccessibilityPanel(Boolean(UI.a11yPanel?.hidden));
  }
  function closeAccessibilityPanel() {
    setAccessibilityPanel(false);
  }
  function applyAccessibilityFilter(filterName = "none") {
    const target = UI.canvas;
    if (!target) return;
    const shapeFilters = ["deuteranomaly", "protanomaly", "tritanomaly", "grayscale"];
    const validFilters = shapeFilters;
    const active = validFilters.includes(filterName) ? filterName : "none";
    target.classList.remove(...validFilters.map(name => `filter-${name}`));
    if (active !== "none") target.classList.add(`filter-${active}`);
    // La geometría refuerza el color solo en los filtros que lo reducen.
    const useShapes = shapeFilters.includes(active);
    UI.visualizationShell.classList.toggle("has-variable-shapes", useShapes);
    const note = UI.shapesNote;
    if (note) note.hidden = !useShapes;
    window.TramasVisualization?.setVariableShapes?.(useShapes);
  }

  /* 21. RESTABLECER VISTA */
  function resetVisualizationViewport() {
    const visualization = window.TramasVisualization;
    visualization?.resetViewport?.();
  }

  /* 22. RESIZE */
  function resizeVisualizations() {
    const visualization = window.TramasVisualization;
    if (!visualization) return;
    visualization.perceptual?.resize?.();
  }

  /* 23. UTILIDADES */
  function getVariableIds() {
    return TramasData.VARIABLE_ORDER || Object.keys(TramasData.VARIABLES);
  }
  function getVariableLabel(variable) {
    if (!variable) return "";
    return TramasData.VARIABLES[variable]?.label || variable;
  }
  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* 24. ESTADOS DE EXPLORACIÓN COMPARTIBLES
     Parámetros legibles, sin dependencias ni almacenamiento externo. */
  const SHARE_KEYS = [
    "modo", "territorio", "recorrido", "variables", "escala",
    "valoracion", "jornada", "polaridad", "detalle"
  ];
  let initialSharedState = null;
  let shareURLScheduled = false;
  let shareFeedbackTimer = 0;
  function readExplorationURL() {
    const params = new URL(window.location.href).searchParams;
    if (!SHARE_KEYS.some(key => params.has(key))) return null;
    const requestedCity = params.get("territorio");
    const city = requestedCity && Object.keys(TramasData.DATA).includes(requestedCity) ? requestedCity : "all";
    const requestedStreet = params.get("recorrido");
    const street = city !== "all" && TramasData.helpers.getStreetIds(city).includes(requestedStreet)
      ? requestedStreet
      : "general";
    const requestedVars = new Set((params.get("variables") || "").split(","));
    const selected = getVariableIds().filter(id => requestedVars.has(id));
    const radialView = params.get("modo") === "sintesis" ? "field" : "pulse";
    const scaleMode = params.get("escala") === "comun" ? "common" : "relative";
    const view = params.get("valoracion") === "positiva"
      ? "positive"
      : params.get("valoracion") === "negativa" ? "negative" : "combined";
    const state = { city, street, radialView, scaleMode, view, variableFocus: selected.length ? selected : null };
    const date = params.get("jornada");
    const polarity = params.get("polaridad") === "positiva"
      ? "positive"
      : params.get("polaridad") === "negativa" ? "negative" : null;
    const variable = params.get("detalle");
    const day = date && TramasData.helpers.getObservationDates(city).includes(date)
      && TramasData.helpers.getDailyProfile(city, date, street);
    const pin = day && polarity && (view === "combined" || view === polarity)
      ? { date, polarity, variable: getVariableIds().includes(variable) ? variable : null } : null;
    return { state, pin };
  }
  function getExplorationPin() {
    const scene = window.TramasVisualization?.perceptual;
    if (!scene) return null;
    if (scene.pendingSharedPin) return scene.pendingSharedPin;
    if (!scene.tooltipPinned) return null;
    const pin = scene.pinnedSelection;
    if (pin?.type === "sector") return { date: pin.date, polarity: pin.polarity };
    if (pin?.type === "line") return {
      date: pin.line.date,
      polarity: pin.line.polarity,
      variable: pin.line.variable
    };
    return null;
  }
  function getExplorationURL() {
    const url = new URL(window.location.href);
    SHARE_KEYS.forEach(key => url.searchParams.delete(key));
    url.hash = "";
    const p = url.searchParams;
    p.set("modo", APP_STATE.radialView === "field" ? "sintesis" : "relaciones");
    p.set("territorio", APP_STATE.city);
    p.set("recorrido", APP_STATE.street || "general");
    const ids = getVariableIds().filter(id => (APP_STATE.variableFocus || []).includes(id));
    if (ids.length) p.set("variables", ids.join(","));
    p.set("escala", APP_STATE.scaleMode === "common" ? "comun" : "relativa");
    if (APP_STATE.view !== "combined") p.set("valoracion", APP_STATE.view === "positive" ? "positiva" : "negativa");
    const pin = getExplorationPin();
    if (pin?.date && pin.polarity) {
      p.set("jornada", pin.date);
      p.set("polaridad", pin.polarity === "positive" ? "positiva" : "negativa");
      if (pin.variable) p.set("detalle", pin.variable);
    }
    return url.href;
  }
  function replaceExplorationURL(url) {
    if (url === window.location.href) return;
    // replaceState evita crear una entrada de historial por cada filtro.
    try { window.history.replaceState(window.history.state, "", url); }
    catch (_) { /* La copia sigue disponible si el navegador restringe el historial. */ }
  }
  function scheduleExplorationURL() {
    if (shareURLScheduled) return;
    shareURLScheduled = true;
    queueMicrotask(() => {
      shareURLScheduled = false;
      if (explorationReady && !returningHome) replaceExplorationURL(getExplorationURL());
    });
  }
  function clearExplorationURL() {
    const url = new URL(window.location.href);
    SHARE_KEYS.forEach(key => url.searchParams.delete(key));
    url.hash = "";
    replaceExplorationURL(url.href);
  }
  function showShareFeedback(message, copied = false) {
    clearTimeout(shareFeedbackTimer);
    if (UI.shareStatus) UI.shareStatus.textContent = message;
    UI.shareButton?.classList.toggle("is-copied", copied);
    shareFeedbackTimer = setTimeout(() => {
      if (UI.shareStatus) UI.shareStatus.textContent = "";
      UI.shareButton?.classList.remove("is-copied");
    }, 2400);
  }
  async function copyExplorationLink() {
    const url = getExplorationURL();
    replaceExplorationURL(url);
    try {
      await navigator.clipboard.writeText(url);
      showShareFeedback("Enlace copiado", true);
    } catch (_) {
      // También permite copiar en entornos sin permisos de portapapeles.
      window.prompt("Copia el enlace de esta exploración:", url);
      showShareFeedback("Enlace para copiar manualmente");
    }
  }

  /* 25. API PÚBLICA */
  window.TramasApp = {
    state: APP_STATE,
    getExplorationURL,
    copyExplorationLink,
    enterVisualization,
    returnHome,
    setCity,
    setStreet,
    setRadialView,
    setView,
    setVariableFocus,
    setScaleMode,
    resetViewport: resetVisualizationViewport,
    refresh() {
      populateCities();
      populateStreets(APP_STATE.city);
      syncVisualization();
      updateRadialViewButtons();
      updateLegendButtons();
      scheduleExplorationURL();
      resizeVisualizations();
    }
  };
})();
