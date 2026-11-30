/* TRAMAS PERCEPTUALES · visualization.js
   Canvas 2D · Relaciones y Síntesis perceptual.
   Geometría, partículas, navegación y lectura interactiva. */
(() => {
  "use strict";
  /* 01. UTILIDADES */
  function clamp(value, min, max) { return Math.min(Math.max(value, min), max); }

  function lerp(a, b, t) { return a + (b - a) * t; }
  /* ------------------------------------------------------------
     Random estable
  
     Permite que las fichas mantengan la misma posición
     cada vez que volvemos a una calle.
  ------------------------------------------------------------- */
  function hashString(string) {
    let hash = 2166136261;
    for (let i = 0; i < string.length; i++) {
      hash ^= string.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return (hash >>> 0);
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return function () {
      value += 0x6D2B79F5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getVariableList() { return window.TramasData?.VARIABLE_ORDER || Object.keys(window.TramasData?.VARIABLES || {}); }

  function getVariableInfo(variableId) { return window.TramasData?.VARIABLES?.[variableId] || null; }
  // Tonos de mayor luminancia en modo oscuro, sin cambiar la identidad de las variables.
  const DARK_VARIABLE_COLORS = { seguridad: "#67a8ff", luminosidad: "#ffb64f", transitabilidad: "#58d68b", actividad: "#ff8086" };
  let useDarkPalette = false;
  function getVariableColor(variableId) {
    return (useDarkPalette && DARK_VARIABLE_COLORS[variableId]) || getVariableInfo(variableId)?.color || "#999999";
  }

  function prefersReducedMotion() { return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false; }
  const percentFormatter = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });
  /* 02. ESCENA PERCEPTUAL 2D */
  class PerceptualScene {
    constructor(container) {
      this.container = typeof container === "string" ? document.getElementById(container) : container;
      if (!this.container) return;
      this.canvas = this.container.querySelector(".radial-visual__canvas");
      this.tooltip = this.container.querySelector(".radial-tooltip");
      this.insightPanel = this.container.querySelector(".synthesis-insight-panel");
      if (!this.insightPanel) {
        this.insightPanel = document.createElement("aside");
        this.insightPanel.className = "synthesis-insight-panel";
        this.insightPanel.hidden = true;
        this.container.appendChild(this.insightPanel);
      }
      this.contextHeader = this.container.querySelector(".viz-context-header");
      this.contextKey = "";
      this.overlayKey = "";
      this.ctx = this.canvas?.getContext("2d") || null;
      if (!this.ctx) return;
      this.cityId = "all";
      this.streetId = "general";
      this.viewMode = "combined";
      this.radialView = "field";
      this.variableFocus = null;
      this.presentationProgress = 0;
      this.interactionEnabled = false;
      this.relationReveal = 0;
      // Revelado independiente de cada par de trayectorias radiales.
      this.variableReveal = Object.create(null);
      this.variableRevealLastFrame = performance.now();
      this.scaleMode = "relative";
      this.scaleLimitsCache = new Map();
      this.synthesisTarget = 0;
      this.synthesisProgress = 0;
      this.synthesisFrom = 0;
      this.synthesisStarted = 0;
      this.sidebarExtent = 0;
      this.sidebarMobile = false;
      this.lastWheelAt = 0;
      this.presentationWheelAt = 0;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.time = 0;
      this.hoverDay = -1;
      this.viewport = {
        defaultScale: 1,
        scale: 1,
        minScale: 1,
        maxScale: 3.5,
        x: 0,
        y: 0
      };
      this.motionEnabled = !prefersReducedMotion();
      this.highContrast = false;
      this.darkMode = false;
      this.variableShapes = false;
      this.fieldLines = [];
      this.fieldParticles = [];
      this.hoverLineKey = null;
      this.hoverSector = null;
      this.pinnedSelection = null;
      this.pendingSharedPin = null;
      this.tooltipPinned = false;
      this.currentInsightKey = "";
      this.frameCache = null;
      this.paintRevision = 0;
      this.lastPaintKey = null;
      this.pointer = {
        x: -9999,
        y: -9999,
        active: false,
        dragging: false,
        moved: false,
        startX: 0,
        startY: 0,
        startPanX: 0,
        startPanY: 0
      };
      this.bindPointer();
      this.observeResize();
      this.resize();
      this.updateViewportState();
      this.animate();
    }
    /* ========================================================
       DATOS
    ======================================================== */
    get dates() {
      if (this.frameCache?.dates) return this.frameCache.dates;
      const dates = (TramasData.helpers.getObservationDates(this.cityId) || [])
        .filter(date => this.streetId === "general" || this.getDay(date) !== null);
      if (this.frameCache) this.frameCache.dates = dates;
      return dates;
    }

    dateCityKey(date) {
      const cache = this.frameCache?.cityKeys;
      if (cache?.has(date)) return cache.get(date);
      const key = TramasData.helpers.getDateCityIds(date, this.cityId).join("+");
      cache?.set(date, key);
      return key;
    }

    territoryDescriptor(id, detail = false) {
      if (id === "valparaiso") return detail ? "Barrio Puerto (Valparaíso)" : "Valparaíso";
      if (id === "buenosAires") return detail ? "Monserrat (Buenos Aires)" : "Buenos Aires";
      return TramasData.helpers.getCity(id)?.name || id;
    }

    dateTerritory(date, short = false) {
      const ids = TramasData.helpers.getDateCityIds(date, this.cityId);
      return ids.map(id => this.territoryDescriptor(id, !short)).join(" + ");
    }

    getInsightPlaceLabel(date = null) {
      if (this.streetId !== "general") {
        return this.profile?.name || "este tramo";
      }
      if (this.cityId === "all") {
        return date ? this.dateTerritory(date) : "las ciudades portuarias estudiadas";
      }
      return this.profile?.name || (date ? this.dateTerritory(date) : "esta selección");
    }

    getPreviousComparableDayInfo(targetDate) {
      const index = this.dates.indexOf(targetDate);
      if (index < 0) return null;
      const key = this.dateCityKey(targetDate);
      for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
        const date = this.dates[cursor];
        if (this.dateCityKey(date) !== key) continue;
        const day = this.getDay(date);
        if (day) return { date, day };
      }
      return null;
    }
    // Secciones contiguas de una misma procedencia; jamás se cierra el ciclo.
    dateRuns(points) {
      const runs = [];
      for (const point of points) {
        const previous = runs.at(-1);
        if (previous && this.dateCityKey(previous.at(-1).date) === this.dateCityKey(point.date)
          && previous.at(-1).dayIndex + 1 === point.dayIndex)
          previous.push(point);
        else
          runs.push([point]);
      }
      return runs;
    }

    get variables() { return getVariableList(); }
    get profile() {
      if (this.frameCache && "profile" in this.frameCache) return this.frameCache.profile;
      const profile = this.streetId === "general"
        ? TramasData.helpers.aggregateCity(this.cityId)
        : TramasData.helpers.getStreetProfile(this.cityId, this.streetId);
      if (this.frameCache) this.frameCache.profile = profile;
      return profile;
    }

    getDay(date) {
      const cache = this.frameCache?.days;
      if (cache?.has(date)) return cache.get(date);
      const day = TramasData.helpers.getDailyProfile(this.cityId, date, this.streetId);
      cache?.set(date, day);
      return day;
    }

    getCounts(day, variable) {
      if (!day) {
        return {
          positive: 0,
          negative: 0,
          total: 0
        };
      }
      const positive = this.viewMode === "negative" ? 0 : Number(day.positive?.[variable] || 0);
      const negative = this.viewMode === "positive" ? 0 : Number(day.negative?.[variable] || 0);
      return {
        positive,
        negative,
        total: positive + negative
      };
    }

    formatPercent(value) { return percentFormatter.format(value); }

    drawSynthesisParticles(layout, temporalByVariable, morph) {
      if (!layout || morph < 0.04) return;
      const ctx = this.ctx;
      const phaseTime = this.motionEnabled ? this.time : 0;
      const flatPoint = (point, polarity) => {
        const entry = layout.byIndex.get(point.dayIndex);
        const day = layout.days[point.dayIndex];
        if (!entry || !day?.total) return null;
        const value = 100 * point.value / day.total;
        return {
          x: entry.x,
          y: entry.baseline + (polarity === "positive" ? -1 : 1) * value / layout.maxPercent * entry.amplitude
        };
      };
      const sampleSegment = (a, b, t, polarity) => {
        const p0 = flatPoint(a, polarity);
        const p1 = flatPoint(b, polarity);
        if (!p0 || !p1) return null;
        const smooth = t * t * (3 - 2 * t);
        const x = lerp(p0.x, p1.x, smooth);
        const y = lerp(p0.y, p1.y, smooth);
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        return { x, y, nx: -dy / len, ny: dx / len };
      };
      for (const variable of this.variables) {
        const temporal = temporalByVariable.get(variable);
        if (!temporal) continue;
        for (const polarity of ["positive", "negative"]) {
          if (this.viewMode === "positive" && polarity === "negative") continue;
          if (this.viewMode === "negative" && polarity === "positive") continue;
          const runs = this.dateRuns(temporal[polarity]);
          const color = getVariableColor(variable);
          const emphasis = this.focusAlpha(variable);
          runs.forEach((run, runIndex) => {
            if (!run.length) return;
            if (run.length === 1) {
              const single = flatPoint(run[0], polarity);
              if (!single) return;
              const density = Math.min(24, Math.max(6, Math.round(run[0].value / 1.8)));
              const random = seededRandom(hashString(["synthesis-particles-single", this.cityId, this.streetId, variable, polarity, runIndex].join("-")));
              for (let i = 0; i < density; i++) {
                const drift = Math.sin(phaseTime * (0.75 + random() * 0.9) + random() * Math.PI * 2) * (polarity === "positive" ? 3.1 : 2.6);
                const sway = (random() - 0.5) * 6;
                const px = single.x + sway;
                const py = single.y + drift;
                const radius = 0.95 + random() * 1.2;
                ctx.save();
                ctx.globalAlpha = (polarity === "positive" ? 0.62 : 0.45) * emphasis * morph;
                ctx.fillStyle = color;
                ctx.shadowColor = this.colorAlpha(color, 0.18);
                ctx.shadowBlur = 5;
                ctx.beginPath();
                ctx.arc(px, py, radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
              return;
            }
            run.forEach((point, pointIndex) => {
              if (pointIndex >= run.length - 1) return;
              const next = run[pointIndex + 1];
              const average = (point.value + next.value) / 2;
              const delta = next.value - point.value;
              const density = Math.min(34, Math.max(6, Math.round(average / 1.65 + Math.abs(delta) * 1.1)));
              const random = seededRandom(hashString(["synthesis-particles", this.cityId, this.streetId, variable, polarity, runIndex, pointIndex].join("-")));
              for (let i = 0; i < density; i++) {
                let t = (phaseTime * (0.14 + random() * 0.18) + random()) % 1;
                if (delta > 0) {
                  t = 1 - Math.pow(1 - t, 1.55);
                }
                else if (delta < 0) {
                  t = Math.pow(t, 1.35);
                }
                const segment = sampleSegment(point, next, t, polarity);
                if (!segment) continue;
                const drift = Math.sin(phaseTime * (0.8 + random() * 1.25) + random() * Math.PI * 2) * (polarity === "positive" ? 3.2 : 2.55);
                const sway = (random() - 0.5) * (2.8 + Math.abs(delta) * 0.18);
                const px = segment.x + segment.nx * (drift + sway);
                const py = segment.y + segment.ny * (drift + sway);
                const radius = (0.95 + random() * 1.15) * (1 + Math.min(Math.abs(delta), 10) * 0.02);
                ctx.save();
                ctx.globalAlpha = (polarity === "positive" ? 0.7 : 0.5) * emphasis * morph;
                ctx.fillStyle = color;
                ctx.shadowColor = this.colorAlpha(color, polarity === "positive" ? 0.2 : 0.13);
                ctx.shadowBlur = polarity === "positive" ? 5 : 4;
                ctx.beginPath();
                ctx.arc(px, py, radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            });
          });
        }
      }
    }

    getScaleLimits() {
      // La presentación conserva su escala original. El modo elegido se
      // recupera al ingresar a la exploración; no modifica los registros.
      const mode = this.interactionEnabled ? this.scaleMode : "relative";
      const key = mode === "common" ? "common" : `${this.cityId}/${this.streetId}`;
      if (!this.scaleLimitsCache.has(key)) {
        this.scaleLimitsCache.set(key, TramasData.helpers.getVisualizationScaleLimits(this.cityId, this.streetId, mode));
      }
      return this.scaleLimitsCache.get(key);
    }

    getFieldScaleMax() { return this.getScaleLimits().countMax; }

    setScaleMode(mode) {
      if (!["relative", "common"].includes(mode) || mode === this.scaleMode) return;
      this.scaleMode = mode;
      this.clearPinnedTooltip();
    }

    getFieldRadii() {
      const { maxR } = this.geometry();
      return {
        innerR: maxR * 0.20,
        neutralR: maxR * 0.56,
        outerR: maxR * 0.97
      };
    }

    isZoomed() { return this.viewport.scale > this.viewport.defaultScale + 0.001; }

    updateViewportState() { this.container?.classList.toggle("is-zoomed", this.isZoomed()); }

    clampViewportPan() {
      if (!this.isZoomed()) {
        this.viewport.x = 0;
        this.viewport.y = 0;
        return;
      }
      const ratio = this.viewport.scale / this.viewport.defaultScale - 1;
      const maxX = this.width * ratio * 0.46;
      const maxY = this.height * ratio * 0.46;
      this.viewport.x = clamp(this.viewport.x, -maxX, maxX);
      this.viewport.y = clamp(this.viewport.y, -maxY, maxY);
    }

    zoomBy(factor) {
      const { cx, cy } = this.geometry();
      this.zoomAt(cx, cy, factor);
    }

    zoomIn() { this.zoomBy(1.2); }

    zoomOut() { this.zoomBy(1 / 1.2); }

    setMotionEnabled(enabled) { this.motionEnabled = Boolean(enabled) && !prefersReducedMotion(); }

    setHighContrast(enabled) { this.highContrast = Boolean(enabled); }

    setDarkMode(enabled) {
      this.darkMode = Boolean(enabled);
      useDarkPalette = this.darkMode;
      this.contextKey = "";
    }

    setVariableShapes(enabled) { this.variableShapes = Boolean(enabled); }
    // Misma clave geométrica en las dos representaciones. No altera las fichas,
    // las coordenadas, la polaridad ni la información de los puntos interactivos.
    variableNodePath(variable, x, y, radius) {
      const ctx = this.ctx;
      ctx.beginPath();
      if (!this.variableShapes || variable === "seguridad") {
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
      else if (variable === "luminosidad") {
        const r = radius * 1.18;
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.closePath();
      }
      else if (variable === "transitabilidad") {
        const r = radius * .88;
        ctx.rect(x - r, y - r, r * 2, r * 2);
      }
      else if (variable === "actividad") {
        const r = radius * 1.13;
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y + r * .73);
        ctx.lineTo(x - r, y + r * .73);
        ctx.closePath();
      }
      else {
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
    }

    clearPinnedTooltip() {
      const hadPin = this.tooltipPinned || this.pendingSharedPin;
      this.pendingSharedPin = null;
      this.pinnedSelection = null;
      this.tooltipPinned = false;
      this.hoverLineKey = null;
      this.hoverSector = null;
      this.hoverDay = -1;
      if (this.tooltip) {
        this.tooltip.classList.remove("is-pinned", "radial-tooltip--relation");
        this.tooltip.style.maxWidth = "";
        this.tooltip.style.display = "none";
      }
      if (hadPin) document.dispatchEvent(new Event("tramas:pinchange"));
    }

    getFieldSectorAt(x, y) {
      if (this.synthesisProgress > .98) return this.synthesisSectorAt(x, y);
      if (this.synthesisProgress > .02) return null;
      if (this.radialView !== "field" || !this.dates.length) {
        return null;
      }
      const { cx, cy } = this.geometry();
      const { innerR, neutralR, outerR } = this.getFieldRadii();
      const dx = x - cx;
      const dy = y - cy;
      const radius = Math.hypot(dx, dy);
      if (radius < innerR || radius > outerR) {
        return null;
      }
      const dayIndex = this.dayIndexForAngle(Math.atan2(dy, dx));
      const polarity = radius >= neutralR ? "positive" : "negative";
      if (this.viewMode === "positive" && polarity === "negative") {
        return null;
      }
      if (this.viewMode === "negative" && polarity === "positive") {
        return null;
      }
      return {
        dayIndex,
        date: this.dates[dayIndex],
        polarity,
        radius
      };
    }
    /* ========================================================
       ESTADO
    ======================================================== */
    setStreet(cityId, streetId = "general") {
      this.cityId = cityId || "all";
      this.streetId = this.cityId === "all" ? "general" : streetId || "general";
      this.hoverDay = -1;
      this.hoverLineKey = null;
      this.clearPinnedTooltip();
    }

    setViewMode(mode) {
      if (!["combined", "positive", "negative"].includes(mode)) return;
      this.viewMode = mode;
      this.hoverDay = -1;
      this.clearPinnedTooltip();
    }

    setRadialView(view) {
      if (!["field", "pulse"].includes(view)) return;
      this.radialView = view;
      this.hoverDay = -1;
      this.clearPinnedTooltip();
    }

    setVariableFocus(variableId = null) {
      const selected = [...new Set((Array.isArray(variableId) ? variableId : variableId ? [variableId] : []).filter(v => this.variables.includes(v)))];
      if (selected.join("|") !== (this.variableFocus || []).join("|")) this.clearPinnedTooltip();
      this.variableFocus = selected.length ? selected : null;
    }

    trajectoryAlpha(variableId) {
      const radial = this.variableReveal[variableId] || 0;
      return this.relationReveal * lerp(radial, 1, this.synthesisProgress);
    }

    focusAlpha(variableId) { return !this.variableFocus || this.variableFocus.includes(variableId) ? 1 : lerp(1, 0.32, this.relationReveal); }
    /* ========================================================
       VIEWPORT · ZOOM / PAN
    ======================================================== */
    resetViewport() {
      this.viewport.scale = this.viewport.defaultScale;
      this.viewport.x = 0;
      this.viewport.y = 0;
      this.hoverDay = -1;
      this.hoverLineKey = null;
      this.clearPinnedTooltip();
      this.updateViewportState();
    }

    screenToWorld(x, y) {
      const { cx, cy } = this.geometry();
      const scale = this.viewport.scale;
      return {
        x: cx + (x - cx - this.viewport.x) / scale,
        y: cy + (y - cy - this.viewport.y) / scale
      };
    }

    zoomAt(x, y, factor) {
      const oldScale = this.viewport.scale;
      const newScale = clamp(oldScale * factor, this.viewport.defaultScale, this.viewport.maxScale);
      if (Math.abs(newScale - oldScale) < 0.0001) {
        return;
      }
      const world = this.screenToWorld(x, y);
      const { cx, cy } = this.geometry();
      this.viewport.scale = newScale;
      if (newScale <= this.viewport.defaultScale + 0.001) {
        this.viewport.x = 0;
        this.viewport.y = 0;
      }
      else {
        this.viewport.x = x - cx - (world.x - cx) * newScale;
        this.viewport.y = y - cy - (world.y - cy) * newScale;
        this.clampViewportPan();
      }
      this.updateViewportState();
    }

    applyViewportTransform() {
      const ctx = this.ctx;
      const { cx, cy } = this.geometry();
      ctx.translate(cx + this.viewport.x, cy + this.viewport.y);
      ctx.scale(this.viewport.scale, this.viewport.scale);
      ctx.translate(-cx, -cy);
    }
    /* ========================================================
       RESPONSIVE
    ======================================================== */
    observeResize() {
      if (typeof ResizeObserver === "undefined") {
        window.addEventListener("resize", () => this.resize());
        return;
      }
      this.resizeObserver = new ResizeObserver(entries => {
        if (entries.some(entry => entry.target === this.container)) this.resize();
        // La altura del encabezado y de las conclusiones modifica la geometría.
        // También detecta cambios de fuente y reajustes de texto con la escena pausada.
        this.paintRevision++;
      });
      this.resizeObserver.observe(this.container);
      if (this.contextHeader) this.resizeObserver.observe(this.contextHeader);
      if (this.insightPanel) this.resizeObserver.observe(this.insightPanel);
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.container.getBoundingClientRect();
      this.width = Math.max(rect.width, 1);
      this.height = Math.max(rect.height, 1);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.paintRevision++;
    }
    /* ========================================================
       GEOMETRÍA
    ======================================================== */
    geometry() {
      if (this.frameCache?.geometry) return this.frameCache.geometry;
      const w = this.width, h = this.height, p = this.presentationProgress;
      const smooth = (a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
      const expansion = smooth(.02, .67), panel = smooth(.63, .99);
      const mobile = this.sidebarMobile;
      const extent = this.sidebarExtent * panel;
      const availableW = mobile ? w : Math.max(1, w - extent);
      const availableH = mobile ? Math.max(1, h - extent) : h;
      const targetX = mobile ? w / 2 : (w + extent) / 2;
      const headerBottom = this.interactionEnabled && this.contextHeader && !this.contextHeader.hidden ? this.contextHeader.offsetTop + this.contextHeader.offsetHeight + 12 : (mobile ? extent : 0);
      const radialTop = Math.max(mobile ? extent : 0, headerBottom);
      const targetY = (h + radialTop) / 2;
      const initialX = mobile ? w / 2 : w * .73;
      const fullR = Math.min(w, h) * .405;
      const targetR = Math.min(availableW, Math.max(1, h - radialTop)) * .405;
      let initialY = mobile ? h * .70 : h * .49;
      let initialR = mobile ? Math.min(w * .34, h * .18) : Math.min(fullR * .65, w * .20);
      // Reservar en móvil el espacio real entre la presentación y el CTA.
      if (mobile && p < .67) {
        const stage = this.container.closest(".continuous-stage");
        const intro = stage?.querySelector(".presentation");
        const cue = stage?.querySelector(".presentation-scroll");
        if (intro && cue) {
          const start = intro.offsetTop + intro.offsetHeight + 8;
          const end = cue.offsetTop - 8;
          if (end > start + 70) {
            initialY = (start + end) / 2;
            initialR = Math.min(initialR, Math.max(30, (end - start - 48) / 2));
          }
        }
      }
      const enlargedR = lerp(initialR, fullR, expansion);
      const geometry = {
        cx: lerp(lerp(initialX, w / 2, expansion), targetX, panel),
        cy: lerp(lerp(initialY, h / 2, expansion), targetY, panel),
        maxR: lerp(enlargedR, targetR, panel)
      };
      if (this.frameCache) this.frameCache.geometry = geometry;
      return geometry;
    }
    // La primera jornada registrada se centra a las 12.
    // Las siguientes se distribuyen cronológicamente en sentido horario.
    dayAngleOrigin() { return -Math.PI / 2; }

    angleForDay(index) {
      const count = Math.max(this.dates.length, 1);
      return this.dayAngleOrigin() + index * (Math.PI * 2 / count);
    }

    dayIndexForAngle(angle) {
      const count = this.dates.length;
      if (!count) return -1;
      const step = 2 * Math.PI / count;
      const index = Math.round((angle - this.dayAngleOrigin()) / step);
      return ((index % count) + count) % count;
    }

    fieldSectorGeometry(dayIndex, variableIndex) {
      const dateCount = Math.max(this.dates.length, 1);
      const variableCount = Math.max(this.variables.length, 1);
      const step = Math.PI * 2 / dateCount;
      /*
        Cada fecha ocupa casi todo
        su sector de 60°.
      */
      const sectorWidth = step * 0.92;
      /*
        El sector se subdivide
        entre las cuatro variables.
      */
      const variableWidth = sectorWidth / variableCount;
      const dateAngle = this.angleForDay(dayIndex);
      const variableOffset = (variableIndex - (variableCount - 1) / 2) * variableWidth;
      return {
        step,
        sectorWidth,
        variableWidth,
        dateAngle,
        centerAngle: dateAngle + variableOffset
      };
    }

    colorAlpha(hex, alpha) {
      const value = hex.replace("#", "");
      const r = parseInt(value.slice(0, 2), 16);
      const g = parseInt(value.slice(2, 4), 16);
      const b = parseInt(value.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    /* ========================================================
       FONDO CLARO
    ======================================================== */
    themeColor(light, dark) { return this.darkMode ? dark : light; }
    drawBackground() {
      const ctx = this.ctx;
      const { cx, cy, maxR } = this.geometry();
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.highContrast) {
        ctx.fillStyle = this.darkMode ? "#101413" : "#ffffff";
        ctx.fillRect(0, 0, this.width, this.height);
        return;
      }
      const gradient = ctx.createRadialGradient(cx, cy, maxR * 0.12, cx, cy, maxR * 1.7);
      // Mismo campo mineral en toda la escena, sin transición cromática a crema.
      // Los tonos del modo claro derivan del fondo #C9CCC5 de style.css.
      if (this.darkMode) {
        gradient.addColorStop(0, "#252e2b");
        gradient.addColorStop(0.58, "#1e2523");
        gradient.addColorStop(1, "#171d1b");
      }
      else {
        gradient.addColorStop(0, "#e4e6e1");
        gradient.addColorStop(0.58, "#d5d8d1");
        gradient.addColorStop(1, "#c9ccc5");
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    /* ========================================================
       CAMPO PERCEPTUAL · SECTORES TEMPORALES DE RELOJ ("TROZOS DE PIZZA")
    ======================================================== */
    territoryFill(isBA, index, side, hovered, selected) {
      const negative = side === "negative";
      if (this.highContrast) {
        if (this.darkMode) return `rgba(235,245,239,${selected ? .24 : hovered ? .17 : negative ? .06 : .10})`;
        return negative ? `rgba(0,0,0,${selected ? .20 : hovered ? .14 : .08})` : `rgba(255,255,255,${selected ? 1 : hovered ? .96 : .88})`;
      }
      // Azul grisáceo para Valparaíso; verde salvia para Buenos Aires.
      const rgb = this.darkMode ? (isBA ? "89,126,98" : "95,126,155") : (isBA ? "170,196,175" : "160,183,210");
      const muted = this.viewMode === (negative ? "positive" : "negative");
      const alpha = muted ? .09 : selected ? .78 : hovered ? .64 : (negative ? .34 : .45) + (index % 2 ? .055 : 0);
      return `rgba(${rgb},${alpha})`;
    }

    drawFieldDates() {
      const ctx = this.ctx;
      const { cx, cy, maxR } = this.geometry();
      const dateCount = Math.max(this.dates.length, 1);
      const step = Math.PI * 2 / dateCount;
      const { innerR, neutralR, outerR } = this.getFieldRadii();
      this.dates.forEach((date, index) => {
        const centerAngle = this.angleForDay(index);
        const startAngle = centerAngle - step / 2;
        const endAngle = centerAngle + step / 2;
        const hoverPositive = this.hoverSector?.dayIndex === index && this.hoverSector?.polarity === "positive";
        const hoverNegative = this.hoverSector?.dayIndex === index && this.hoverSector?.polarity === "negative";
        const selectedPositive = this.pinnedSelection?.type === "sector" && this.pinnedSelection.dayIndex === index &&
          this.pinnedSelection.polarity === "positive";
        const selectedNegative = this.pinnedSelection?.type === "sector" && this.pinnedSelection.dayIndex === index &&
          this.pinnedSelection.polarity === "negative";
        const dayHovered = index === this.hoverDay;
        ctx.save();
        /* ----------------------------------------------
           ZONA NEGATIVA · hacia el centro
        ---------------------------------------------- */
        const isBA = TramasData.helpers.getDateCityIds(date, this.cityId).includes("buenosAires");
        let negativeFill = this.territoryFill(isBA, index, "negative", hoverNegative, selectedNegative);
        ctx.fillStyle = negativeFill;
        ctx.beginPath();
        ctx.arc(cx, cy, neutralR, startAngle, endAngle, false);
        ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fill();
        /* ----------------------------------------------
           ZONA POSITIVA · hacia afuera
        ---------------------------------------------- */
        let positiveFill = this.territoryFill(isBA, index, "positive", hoverPositive, selectedPositive);
        ctx.fillStyle = positiveFill;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startAngle, endAngle, false);
        ctx.arc(cx, cy, neutralR, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fill();
        /* ----------------------------------------------
           SEPARADORES DE JORNADA
        ---------------------------------------------- */
        ctx.strokeStyle =
          this.highContrast
            ? this.themeColor("rgba(0,0,0,.42)", "rgba(255,255,255,.55)")
            : this.themeColor("rgba(42, 52, 46, 0.14)", "rgba(216,229,221,.23)");
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(startAngle) * innerR, cy + Math.sin(startAngle) * innerR);
        ctx.lineTo(cx + Math.cos(startAngle) * outerR, cy + Math.sin(startAngle) * outerR);
        ctx.stroke();
        /* ----------------------------------------------
           RESALTE DE LA SUBSECCIÓN SELECCIONADA
        ---------------------------------------------- */
        if (selectedPositive || selectedNegative) {
          const selectedOuter = selectedPositive ? outerR : neutralR;
          const selectedInner = selectedPositive ? neutralR : innerR;
          ctx.strokeStyle = this.themeColor("rgba(24,24,22,.72)", "rgba(239,245,241,.85)");
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx, cy, selectedOuter, startAngle, endAngle, false);
          ctx.arc(cx, cy, selectedInner, endAngle, startAngle, true);
          ctx.closePath();
          ctx.stroke();
        }
        /* ----------------------------------------------
           ETIQUETA DE FECHA
        ---------------------------------------------- */
        const labelDistance = maxR * 1.06;
        const lx = cx + Math.cos(centerAngle) * labelDistance;
        const ly = cy + Math.sin(centerAngle) * labelDistance;
        const activeDate = dayHovered || selectedPositive || selectedNegative;
        ctx.fillStyle = activeDate ? this.themeColor("#181816", "#eef1ed") : this.themeColor("#f5f6f3", "#343c3a");
        ctx.strokeStyle =
          activeDate ? this.themeColor("#181816", "#eef1ed") : this.themeColor("rgba(0, 0, 0, 0.16)", "rgba(230,239,232,.28)");
        ctx.lineWidth = 1;
        const compactHero = this.sidebarMobile && !this.interactionEnabled && maxR < 116;
        const badgeWidth = this.cityId === "all" ? (compactHero ? 58 : 82) : (compactHero ? 40 : 50);
        const badgeHeight = compactHero ? 17 : 22;
        const radiusPill = badgeHeight / 2;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(lx - badgeWidth / 2, ly - badgeHeight / 2, badgeWidth, badgeHeight, radiusPill);
        }
        else {
          ctx.rect(lx - badgeWidth / 2, ly - badgeHeight / 2, badgeWidth, badgeHeight);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = activeDate ? this.themeColor("#ffffff", "#18201d") : this.themeColor("#343b35", "#e3e8e4");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font =
          compactHero ? "650 8px Inter, sans-serif" : activeDate ? "700 11px Inter, sans-serif" : "650 10.5px Inter, sans-serif";
        ctx.fillText(date, lx, ly, badgeWidth - 8);
        ctx.restore();
      });
      /* Perímetro exterior */
      ctx.save();
      ctx.strokeStyle =
        this.highContrast
          ? this.themeColor("rgba(0,0,0,.48)", "rgba(255,255,255,.65)")
          : this.themeColor("rgba(42, 52, 46, 0.16)", "rgba(216,229,221,.32)");
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    /* ========================================================
       PUNTOS / PARTÍCULAS (CALIBRADAS PARA FONDO CLARO)
    ======================================================== */
    drawDotCloud(dayIndex, variable, variableIndex, neutralRadius, positiveRadius, negativeRadius, positive, negative, pointScale = 1) {
      const ctx = this.ctx;
      const { cx, cy } = this.geometry();
      const { centerAngle, variableWidth } = this.fieldSectorGeometry(dayIndex, variableIndex);
      const random = seededRandom(hashString(["field-particles", this.cityId, this.streetId, dayIndex, variable].join("-")));
      const drawSet = (count, polarity, targetRadius) => {
        if (!count) return;
        const isPositive = polarity === "positive";
        const color = getVariableColor(variable);
        for (let index = 0; index < count; index++) {
          /*
            Posición longitudinal:
            las partículas ocupan
            el tramo real del dato.
          */
          const progress = 0.12 + random() * 0.88;
          const baseRadius = lerp(neutralRadius, targetRadius, progress);
          /*
            Dispersión angular dentro
            del espacio de la variable.
          */
          const angularPosition = (random() - 0.5) * variableWidth * 0.68;
          /*
            Movimiento individual.
          */
          const motionPhase = random() * Math.PI * 2;
          const motionSpeed = 1.15 + random() * 1.65;
          const radialMotion = 2.8 + random() * 6.4;
          const angularMotion = 0.007 + random() * 0.019;
          const motionTime = this.motionEnabled ? this.time * motionSpeed + motionPhase : motionPhase;
          const localAngle = centerAngle + clamp(angularPosition + Math.sin(motionTime) * angularMotion, -variableWidth * .46, variableWidth * .46);
          let radius = baseRadius + Math.cos(motionTime * 0.9) * radialMotion;
          /*
            Las partículas no pueden
            cruzar la circunferencia neutra.
          */
          if (isPositive) {
            radius = Math.max(neutralRadius + 2, radius);
          }
          else {
            radius = Math.min(neutralRadius - 2, radius);
          }
          const x = cx + Math.cos(localAngle) * radius;
          const y = cy + Math.sin(localAngle) * radius;
          const sizePulse = this.motionEnabled ? 1 + Math.sin(motionTime * 1.35) * 0.12 : 1;
          const particleRadius = (isPositive ? 1.62 : 1.42) * pointScale * (0.86 + random() * 0.95) * sizePulse;
          this.fieldParticles.push({
            x,
            y,
            radius: Math.max(6, particleRadius + 4),
            key: `${this.dates[dayIndex]}-${variable}-${polarity}`
          });
          ctx.save();
          ctx.globalAlpha = (isPositive ? 0.82 : 0.66) * this.focusAlpha(variable) * (1 - this.synthesisProgress);
          ctx.fillStyle = color;
          ctx.shadowColor = this.colorAlpha(color, isPositive ? 0.28 : 0.18);
          ctx.shadowBlur = isPositive ? 3 : 2;
          ctx.beginPath();
          ctx.arc(x, y, particleRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      };
      if (this.viewMode !== "negative") {
        drawSet(positive, "positive", positiveRadius);
      }
      if (this.viewMode !== "positive") {
        drawSet(negative, "negative", negativeRadius);
      }
    }
    /* ========================================================
       01 · CAMPO PERCEPTUAL (CON ONDA TEMPORAL INTEGRADA EN FOCO)
    ======================================================== */
    /* ========================================================
       ENCABEZADOS DE VISTA
    ======================================================== */
    getActiveTerritoryLabel() {
      if (this.cityId === "all") return "Barrio Puerto (Valparaíso) + Monserrat (Buenos Aires)";
      return this.territoryDescriptor(this.cityId, true);
    }

    getActiveRouteLabel() {
      if (this.streetId === "general") return "General · acumulado";
      return this.profile?.name || this.streetId;
    }

    updateContextHeader() {
      const header = this.contextHeader;
      if (!header) return;
      const visible = this.interactionEnabled;
      header.hidden = !visible;
      const left = this.sidebarMobile ? 0 : this.sidebarExtent;
      const top = this.sidebarMobile ? this.sidebarExtent : 0;
      const collapsed = !this.sidebarExtent;
      const overlayKey = [left, top, collapsed, this.sidebarMobile, visible].join("|");
      if (overlayKey !== this.overlayKey) {
        this.overlayKey = overlayKey;
        this.container.style.setProperty("--viz-ui-left", `${left + (collapsed ? 82 : 24)}px`);
        this.container.style.setProperty("--viz-ui-top", `${top + 16}px`);
        this.container.style.setProperty("--viz-area-left", `${left}px`);
        this.container.style.setProperty("--viz-area-top", `${top}px`);
      }
      if (!visible) return;
      const synthesis = this.synthesisTarget === 1;
      const key = [synthesis, this.cityId, this.streetId, this.variableFocus, this.scaleMode].join("|");
      if (key !== this.contextKey) {
        this.contextKey = key;
        header.querySelector(".viz-context-header__title").textContent = synthesis ? "Síntesis perceptual" : "Relaciones";
        const subtitle = header.querySelector(".viz-context-header__subtitle");
        subtitle.textContent = synthesis
          ? "Trayectorias expresadas como proporciones del total de cada jornada: preferencia (+) sobre el eje neutro y evitación (−) bajo él."
          : "Distribución radial de las fichas por jornada: preferencia (+) hacia el exterior del círculo neutro y evitación (−) hacia su centro.";
        const scale = header.querySelector(".viz-context-scale");
        const limits = this.getScaleLimits();
        scale.textContent = `Escala ${this.scaleMode === "common" ? "común" : "relativa"} · ${synthesis ? `±${limits.percentMax} % del total diario` : `±${limits.countMax} fichas`}`;
        const filters = header.querySelector(".viz-context-header__filters");
        filters.replaceChildren();
        const context = (label, value) => {
          const chip = document.createElement("span");
          chip.className = "viz-context-chip viz-context-chip--scope";
          chip.textContent = `${label}: ${value}`;
          filters.append(chip);
        };
        context("Territorio", this.getActiveTerritoryLabel());
        if (this.cityId !== "all") context("Recorrido", this.getActiveRouteLabel());
        const group = document.createElement("div");
        group.className = "viz-context-group viz-context-group--variables";
        const label = document.createElement("span");
        label.className = "viz-context-label";
        label.textContent = "Variables perceptuales";
        group.append(label);
        for (const variable of this.variables) {
          const active = (this.variableFocus || []).includes(variable);
          const chip = document.createElement("span");
          chip.className = `viz-context-chip viz-context-chip--variable${active ? " is-active" : ""}`;
          chip.dataset.variable = variable;
          chip.style.setProperty("--variable-color", getVariableColor(variable));
          chip.setAttribute("aria-label", `${getVariableInfo(variable)?.label || variable}${active ? ", destacada" : ", visible"}`);
          const dot = document.createElement("i");
          dot.setAttribute("aria-hidden", "true");
          chip.append(dot);
          chip.append(document.createTextNode(getVariableInfo(variable)?.label || variable));
          group.append(chip);
        }
        filters.append(group);
      }
      // El panel se ancla al final real del encabezado, no al origen del canvas.
      this.container.style.setProperty("--viz-header-bottom", `${header.offsetTop + header.offsetHeight + 10}px`);
    }
    /* ========================================================
       SÍNTESIS · DESPLIEGUE DE LAS MISMAS TRAYECTORIAS
       Se interpola cada muestra polar hacia su posición cartesiana.
       Los porcentajes usan el total de fichas de la jornada seleccionada.
    ======================================================== */
    setSynthesis(enabled) {
      const target = enabled ? 1 : 0;
      if (target === this.synthesisTarget) return;
      this.synthesisFrom = this.synthesisProgress;
      this.synthesisTarget = target;
      this.synthesisStarted = performance.now();
      this.clearPinnedTooltip();
      this.resetViewport();
      if (!this.motionEnabled) this.synthesisProgress = target;
    }

    synthesisLayout() {
      if (this.frameCache?.layout) return this.frameCache.layout;
      const dates = this.dates;
      const runs = this.dateRuns(dates.map((date, dayIndex) => ({ date, dayIndex })));
      const mobile = this.sidebarMobile;
      const left = mobile ? 0 : this.sidebarExtent;
      const top = mobile ? this.sidebarExtent : 0;
      const width = Math.max(1, this.width - left), height = Math.max(1, this.height - top);
      const compact = width < 680 || height < 620;
      const x0 = left + (compact ? 38 : 62), x1 = Math.max(x0 + 30, this.width - (compact ? 60 : 76));
      const headerBottom = this.contextHeader && !this.contextHeader.hidden ? this.contextHeader.offsetTop + this.contextHeader.offsetHeight : top + 65;
      const panelBottom = this.insightPanel && !this.insightPanel.hidden ? this.insightPanel.offsetTop + this.insightPanel.offsetHeight : headerBottom + 85;
      // La gráfica comienza después de la altura efectiva de la conclusión.
      // No se reserva una altura fija: la tarjeta crece o se contrae con su contenido.
      const reservedBottom = Math.max(headerBottom, panelBottom);
      const y0 = reservedBottom + (compact ? 24 : 32), bottom = Math.max(y0 + 30, this.height - (compact ? 22 : 42));
      const rowH = Math.max(50, (bottom - y0) / Math.max(1, runs.length));
      const days = dates.map(date => this.getDay(date));
      const maxPercent = this.getScaleLimits().percentMax;
      const amplitude = Math.max(10, Math.min(rowH * .34, (rowH - (compact ? 46 : 80)) / 2));
      const byIndex = new Map();
      const rows = runs.map((run, i) => {
        const baseline = y0 + rowH * (i + .50);
        const entries = run.map((p, j) => {
          const x = run.length === 1 ? (x0 + x1) / 2 : lerp(x0, x1, j / (run.length - 1));
          const entry = { ...p, x, baseline, amplitude };
          byIndex.set(p.dayIndex, entry);
          return entry;
        });
        return { entries, baseline, amplitude, territory: this.dateTerritory(run[0].date), total: run.reduce((n, p) => n + (days[p.dayIndex]?.total || 0), 0) };
      });
      const layout = { rows, byIndex, days, maxPercent, x0, x1, compact, left, top, width, height, rowH };
      if (this.frameCache) this.frameCache.layout = layout;
      return layout;
    }

    drawSynthesisGuides(layout, alpha) {
      if (alpha < .001) return;
      const ctx = this.ctx;
      const { x0, x1, compact, maxPercent, rows, left, top, width } = layout;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textBaseline = "middle";
      for (const row of rows) {
        const { baseline: y, amplitude: a, entries } = row;
        ctx.fillStyle = this.themeColor("#292f2a", "#eef1ed");
        ctx.font = `700 ${compact ? 12 : 17}px Inter, sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(row.territory, x0, y - a - (compact ? 12 : 25));
        ctx.font = `500 ${compact ? 10 : 12}px Inter, sans-serif`;
        ctx.textAlign = "right";
        ctx.fillStyle = this.themeColor("#505950", "#bac5bf");
        ctx.fillText(`${row.total} fichas`, x1, y - a - (compact ? 12 : 25));
        for (const tick of [-1, -.5, 0, .5, 1]) {
          if (compact && Math.abs(tick) === .5) continue;
          const yy = y - tick * a;
          ctx.strokeStyle = tick === 0 ? this.themeColor("#747d74", "#9ca8a1") : this.themeColor("rgba(42,52,46,.17)", "rgba(216,229,221,.18)");
          ctx.lineWidth = tick === 0 ? 1.4 : .8;
          ctx.setLineDash(tick === 0 ? [] : [2, 4]);
          ctx.beginPath();
          ctx.moveTo(x0, yy);
          ctx.lineTo(x1, yy);
          ctx.stroke();
          ctx.fillStyle = this.themeColor("#495149", "#c3cbc6");
          ctx.textAlign = "right";
          ctx.font = `${compact ? 9 : 11}px Inter, sans-serif`;
          ctx.fillText(tick === 0 ? "0" : `${tick > 0 ? "+" : "−"}${Math.abs(tick * maxPercent)}%`, x0 - 7, yy);
        }
        ctx.setLineDash([]);
        entries.forEach((entry, entryIndex) => {
          const hovered = this.hoverSector?.dayIndex === entry.dayIndex;
          const selectedPositive = this.pinnedSelection?.type === "sector" && this.pinnedSelection.dayIndex === entry.dayIndex && this.pinnedSelection.polarity === "positive";
          const selectedNegative = this.pinnedSelection?.type === "sector" && this.pinnedSelection.dayIndex === entry.dayIndex && this.pinnedSelection.polarity === "negative";
          const highlightPositive = hovered && this.hoverSector?.polarity === "positive" || selectedPositive;
          const highlightNegative = hovered && this.hoverSector?.polarity === "negative" || selectedNegative;
          const previous = entries[entryIndex - 1] || null;
          const next = entries[entryIndex + 1] || null;
          const leftEdge = previous ? (previous.x + entry.x) / 2 : entry.x - ((next ? next.x - entry.x : 46) / 2);
          const rightEdge = next ? (next.x + entry.x) / 2 : entry.x + ((previous ? entry.x - previous.x : 46) / 2);
          const horizontalPadding = Math.min(12, Math.max(4, (rightEdge - leftEdge) * 0.08));
          const highlightWidth = Math.max(12, (rightEdge - leftEdge) - horizontalPadding * 2);
          if (highlightPositive || highlightNegative) {
            const isPos = highlightPositive;
            ctx.fillStyle = highlightPositive || highlightNegative
              ? (highlightPositive
                ? (selectedPositive ? "rgba(150, 191, 144, 0.18)" : "rgba(150, 191, 144, 0.11)")
                : (selectedNegative ? "rgba(214, 120, 120, 0.16)" : "rgba(214, 120, 120, 0.11)"))
              : this.themeColor("rgba(73,85,77,.12)", "rgba(210,223,217,.16)");
            ctx.fillRect(leftEdge + horizontalPadding, isPos ? y - a : y, highlightWidth, a);
          }
          ctx.strokeStyle = this.themeColor("rgba(42,52,46,.17)", "rgba(216,229,221,.18)");
          ctx.lineWidth = .7;
          ctx.beginPath();
          ctx.moveTo(entry.x, y - a);
          ctx.lineTo(entry.x, y + a);
          ctx.stroke();
          ctx.fillStyle = this.themeColor("#495149", "#c3cbc6");
          ctx.textAlign = "center";
          ctx.font = `${compact ? 9 : 11}px Inter, sans-serif`;
          ctx.fillText(entry.date, entry.x, y + a + (compact ? 10 : 17));
        });
      }
      ctx.restore();
    }

    synthesisSectorAt(x, y) {
      const layout = this.synthesisLayout();
      for (const row of layout.rows) {
        if (x < layout.x0 - 12 || x > layout.x1 + 12 || Math.abs(y - row.baseline) > row.amplitude + 6) continue;
        const entry = row.entries.reduce((a, b) => Math.abs(x - b.x) < Math.abs(x - a.x) ? b : a);
        return { dayIndex: entry.dayIndex, date: entry.date, polarity: y <= row.baseline ? "positive" : "negative" };
      }
      return null;
    }

    drawField() {
      const ctx = this.ctx;
      const morph = this.synthesisProgress;
      const radialAlpha = 1 - morph;
      const layout = morph > 0.001 ? this.synthesisLayout() : null;
      const { cx, cy, maxR } = this.geometry();
      this.fieldLines = [];
      this.fieldParticles = [];
      /* ========================================================
        ESTRUCTURA DEL CAMPO
      ======================================================== */
      /*
        Circunferencia neutra.
  
        Todo lo que sale de aquí
        hacia afuera es positivo.
  
        Todo lo que entra desde aquí
        hacia el centro es negativo.
      */
      const neutralRadius = this.getFieldRadii().neutralR;
      /*
        La extensión máxima exterior
        e interior comparten la misma
        escala numérica.
  
        Sus dimensiones físicas pueden
        variar ligeramente para proteger
        el centro y las fechas.
      */
      const maxPositiveLength = maxR * 0.34;
      const maxNegativeLength = maxPositiveLength;
      const scaleMaximum = this.getFieldScaleMax();
      /* ========================================================
        GUÍAS DE ESCALA
      ======================================================== */
      ctx.save();
      ctx.globalAlpha = radialAlpha;
      [0.25, 0.5, 0.75, 1].forEach(scale => {
        const positiveGuide = neutralRadius + maxPositiveLength * scale;
        const negativeGuide = neutralRadius - maxNegativeLength * scale;
        ctx.save();
        ctx.strokeStyle = this.themeColor("rgba(0,0,0,.035)", "rgba(216,229,221,.085)");
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(cx, cy, positiveGuide, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, negativeGuide, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      /* ========================================================
        CIRCUNFERENCIA NEUTRA
      ======================================================== */
      ctx.save();
      ctx.strokeStyle = this.themeColor("rgba(24,24,22,.42)", "rgba(224,235,229,.6)");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, neutralRadius, 0, Math.PI * 2);
      ctx.stroke();
      /* Frontera */
      ctx.strokeStyle = this.themeColor("rgba(255,255,255,.7)", "rgba(190,215,204,.25)");
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.28 * radialAlpha;
      ctx.beginPath();
      ctx.arc(cx, cy, neutralRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      /* ========================================================
        PUNTOS PARA TRAYECTORIA TEMPORAL
      ======================================================== */
      const temporalByVariable = new Map(this.variables.map(variable => [
        variable, { positive: [], negative: [] }
      ]));
      /* ========================================================
        VARIABLES POR JORNADA
      ======================================================== */
      this.variables.forEach((variable, variableIndex) => {
        this.dates.forEach((date, dayIndex) => {
          const day = this.getDay(date);
          if (!day) return;
          const positive = Number(day.positive?.[variable] || 0);
          const negative = Number(day.negative?.[variable] || 0);
          const total = positive + negative;
          // Los valores cero también son nodos válidos de una trayectoria.
          if (!total && this.relationReveal <= 0.001) return;
          const { centerAngle } = this.fieldSectorGeometry(dayIndex, variableIndex);
          const color = getVariableColor(variable);
          /* ==================================================
            LONGITUDES
          ================================================== */
          const positiveLength = (positive / scaleMaximum) * maxPositiveLength;
          const negativeLength = (negative / scaleMaximum) * maxNegativeLength;
          const positiveRadius = neutralRadius + positiveLength;
          const negativeRadius = neutralRadius - negativeLength;
          /* ==================================================
            PUNTO CERO
          ================================================== */
          const neutralX = cx + Math.cos(centerAngle) * neutralRadius;
          const neutralY = cy + Math.sin(centerAngle) * neutralRadius;
          /* ==================================================
            EXTREMO POSITIVO
          ================================================== */
          const positiveX = cx + Math.cos(centerAngle) * positiveRadius;
          const positiveY = cy + Math.sin(centerAngle) * positiveRadius;
          /* ==================================================
            EXTREMO NEGATIVO
          ================================================== */
          const negativeX = cx + Math.cos(centerAngle) * negativeRadius;
          const negativeY = cy + Math.sin(centerAngle) * negativeRadius;
          /* ==================================================
            TRAYECTORIAS TEMPORALES
          ================================================== */
          if (this.relationReveal > 0.001) {
            const temporal = temporalByVariable.get(variable);
            temporal.positive.push({
              dayIndex,
              date,
              variable,
              value: positive,
              x: positiveX,
              y: positiveY,
              radius: positiveRadius
            });
            temporal.negative.push({
              dayIndex,
              date,
              variable,
              value: negative,
              x: negativeX,
              y: negativeY,
              radius: negativeRadius
            });
          }
          /* ==================================================
            FUNCIÓN PARA DIBUJAR CADA BRAZO
          ================================================== */
          const drawBranch = (polarity, count, endX, endY, endRadius) => {
            if (!count || radialAlpha < .001) return;
            const lineKey = `${date}-${variable}-${polarity}`;
            const selected = this.pinnedSelection?.type === "line" && this.pinnedSelection.key === lineKey;
            const hovered = this.hoverLineKey === lineKey || selected;
            const middleRadius = (neutralRadius + endRadius) / 2;
            const controlX = cx + Math.cos(centerAngle) * middleRadius;
            const controlY = cy + Math.sin(centerAngle) * middleRadius;
            this.fieldLines.push({
              key: lineKey,
              date,
              variable,
              polarity,
              count,
              positive,
              negative,
              total,
              x0: neutralX,
              y0: neutralY,
              cx: controlX,
              cy: controlY,
              x1: endX,
              y1: endY
            });
            /* ----------------------------------------------
              LÍNEA
            ---------------------------------------------- */
            ctx.save();
            ctx.globalAlpha = (hovered ? 1 : 0.72) * this.focusAlpha(variable) * radialAlpha;
            ctx.strokeStyle = color;
            ctx.lineWidth = hovered ? 4.25 : 2.35;
            ctx.shadowColor = this.colorAlpha(color, hovered ? 0.34 : 0.12);
            ctx.shadowBlur = hovered ? 7 : 2;
            ctx.beginPath();
            ctx.moveTo(neutralX, neutralY);
            ctx.quadraticCurveTo(controlX, controlY, endX, endY);
            ctx.stroke();
            ctx.restore();
            /* ----------------------------------------------
              EXTREMO
            ---------------------------------------------- */
            ctx.save();
            ctx.globalAlpha = (hovered ? 1 : 0.82) * this.focusAlpha(variable) * radialAlpha;
            ctx.fillStyle = color;
            this.variableNodePath(variable, endX, endY, this.variableShapes ? (hovered ? 6.2 : 4.6) : (hovered ? 5.4 : 3.25));
            ctx.fill();
            if (this.variableShapes) {
              ctx.strokeStyle = this.themeColor("#242424", "#f0f3ef");
              ctx.lineWidth = 0.85;
              ctx.stroke();
            }
            ctx.restore();
            /* ----------------------------------------------
              RESPLANDOR
            ---------------------------------------------- */
            const glow = ctx.createRadialGradient(endX, endY, 0, endX, endY, 18 + Math.min(count, scaleMaximum) / scaleMaximum * 28);
            glow.addColorStop(0, this.colorAlpha(color, 0.16));
            glow.addColorStop(1, this.colorAlpha(color, 0));
            ctx.save();
            ctx.globalAlpha = this.focusAlpha(variable) * radialAlpha;
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(endX, endY, 45, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          };
          /* ==================================================
            DIBUJAR POSITIVO
          ================================================== */
          if (this.viewMode !== "negative") {
            drawBranch("positive", positive, positiveX, positiveY, positiveRadius);
          }
          /* ==================================================
            DIBUJAR NEGATIVO
          ================================================== */
          if (this.viewMode !== "positive") {
            drawBranch("negative", negative, negativeX, negativeY, negativeRadius);
          }
          /* ==================================================
            PARTÍCULAS
          ================================================== */
          if (radialAlpha > .001)
            this.drawDotCloud(dayIndex, variable, variableIndex, neutralRadius, positiveRadius, negativeRadius, positive, negative, 1);
        });
      });
      /* ========================================================
        TRAYECTORIA TEMPORAL DE UNA VARIABLE
      ======================================================== */
      const drawTemporalPath = (points, polarity, variable) => {
        const reveal = this.trajectoryAlpha(variable);
        if (!points.length || reveal <= .001) return;
        points.sort((a, b) => a.dayIndex - b.dayIndex);
        const color = getVariableColor(variable);
        const emphasized = (this.variableFocus || []).includes(variable);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = emphasized ? 3.4 : 2.5;
        ctx.globalAlpha = 0.92 * reveal * this.focusAlpha(variable);
        ctx.shadowColor = this.colorAlpha(color, 0.18);
        ctx.shadowBlur = emphasized ? 4 : 1.5;
        /*
          Positivo = continuo.
          Negativo = discontinuo.
  
          Aunque ambos tienen el mismo
          color, siguen siendo legibles.
        */
        if (polarity === "negative") {
          ctx.setLineDash([5, 4]);
        }
        // Mismas muestras de la curva: posición polar → posición en el plano.
        const project = (a, b, t) => {
          const smooth = t * t * (3 - 2 * t);
          const start = Math.atan2(a.y - cy, a.x - cx);
          const delta = 2 * Math.PI * (b.dayIndex - a.dayIndex) / this.dates.length;
          const radius = lerp(a.radius, b.radius, smooth);
          const rx = cx + Math.cos(start + delta * t) * radius, ry = cy + Math.sin(start + delta * t) * radius;
          if (!layout) return { x: rx, y: ry };
          const fa = layout.byIndex.get(a.dayIndex), fb = layout.byIndex.get(b.dayIndex);
          const percent = p => { const d = layout.days[p.dayIndex]; return d?.total ? 100 * p.value / d.total : 0; };
          const value = lerp(percent(a), percent(b), smooth);
          const fx = lerp(fa.x, fb.x, t), fy = fa.baseline + (polarity === "positive" ? -1 : 1) * value / layout.maxPercent * fa.amplitude;
          return { x: lerp(rx, fx, morph), y: lerp(ry, fy, morph) };
        };
        for (const run of this.dateRuns(points)) {
          if (run.length < 2) continue;
          ctx.beginPath();
          const first = project(run[0], run[0], 0);
          ctx.moveTo(first.x, first.y);
          for (let i = 1; i < run.length; i++) {
            for (let k = 1; k <= 32; k++) {
              const p = project(run[i - 1], run[i], k / 32);
              ctx.lineTo(p.x, p.y);
            }
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        points.forEach(point => {
          const p = project(point, point, 0);
          ctx.fillStyle = this.themeColor("#f5f6f3", "#343c3a");
          ctx.strokeStyle = color;
          ctx.lineWidth = emphasized ? 2.4 : 1.8;
          this.variableNodePath(variable, p.x, p.y, this.variableShapes ? (emphasized ? 6.1 : 4.8) : (emphasized ? 5.4 : lerp(4.1, 3.4, morph)));
          if (this.variableShapes) {
            ctx.strokeStyle = this.darkMode ? color : ({ seguridad: "#2562ae", luminosidad: "#955900", transitabilidad: "#147844", actividad: "#b63640" })[variable] || color;
            ctx.lineJoin = "round";
          }
          ctx.fill();
          ctx.stroke();
          // Los nodos planos conservan sus datos y el tooltip de la escena.
          if (morph > .98) {
            const day = this.getDay(point.date);
            const positive = Number(day.positive[variable] || 0), negative = Number(day.negative[variable] || 0);
            this.fieldLines.push({ key: `${point.date}-${variable}-${polarity}`, date: point.date, variable, polarity, count: point.value, positive, negative, total: positive + negative, x0: p.x, y0: p.y, cx: p.x, cy: p.y, x1: p.x, y1: p.y });
          }
        });
        ctx.restore();
      };
      if (this.relationReveal > 0.001) {
        // Las cuatro variables se dibujan juntas. La enfocada va al final
        // para que sus líneas y nodos queden encima del resto.
        const selected = this.variableFocus || [];
        const order = [...this.variables.filter(variable => !selected.includes(variable)), ...selected.filter(variable => temporalByVariable.has(variable))];
        for (const variable of order) {
          const temporal = temporalByVariable.get(variable);
          if (this.viewMode !== "negative") drawTemporalPath(temporal.positive, "positive", variable);
          if (this.viewMode !== "positive") drawTemporalPath(temporal.negative, "negative", variable);
        }
      }
      if (morph > 0.001) {
        this.drawSynthesisParticles(layout, temporalByVariable, morph);
      }
    }
    /* ========================================================
       03 · RELACIONES (CALIBRADO PARA FONDO CLARO)
    ======================================================== */
    relationAmplitude(day, variable) {
      const counts = this.getCounts(day, variable);
      if (!counts.total) return 0;
      const balance = (counts.positive - counts.negative) / counts.total;
      const magnitude = Math.min(48, 8 + Math.sqrt(counts.total) * 7);
      return balance * magnitude;
    }

    interpolateCyclic(values, position) {
      const count = values.length;
      if (!count) return 0;
      const base = Math.floor(position);
      const next = (base + 1) % count;
      const local = position - base;
      const smooth = (1 - Math.cos(local * Math.PI)) / 2;
      return lerp(values[base % count], values[next], smooth);
    }

    drawRelations() {
      const ctx = this.ctx;
      const { cx, cy, maxR } = this.geometry();
      const dateCount = this.dates.length;
      if (!dateCount) return;
      const innerRadius = maxR * 0.24;
      /* Anillo guía central */
      ctx.save();
      ctx.strokeStyle = this.themeColor("rgba(0, 0, 0, 0.08)", "rgba(216,229,221,.12)");
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      this.dates.forEach((date, index) => {
        const angle = this.angleForDay(index);
        const x = cx + Math.cos(angle) * innerRadius;
        const y = cy + Math.sin(angle) * innerRadius;
        ctx.save();
        ctx.fillStyle = index === this.hoverDay
          ? this.themeColor("#181816", "#eef1ed")
          : this.themeColor("rgba(0, 0, 0, 0.4)", "rgba(216,229,221,.65)");
        ctx.beginPath();
        ctx.arc(x, y, index === this.hoverDay ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = this.themeColor("rgba(0, 0, 0, 0.05)", "rgba(216,229,221,.1)");
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(cx + Math.cos(angle) * maxR * 0.9, cy + Math.sin(angle) * maxR * 0.9);
        ctx.stroke();
        ctx.fillStyle = this.themeColor("#55554f", "#c3cbc6");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "600 8.5px Inter, sans-serif";
        ctx.fillText(date, cx + Math.cos(angle) * innerRadius * 0.72, cy + Math.sin(angle) * innerRadius * 0.72);
        ctx.restore();
      });
      this.variables.forEach((variable, variableIndex) => {
        const amplitudes = this.dates.map(date => this.relationAmplitude(this.getDay(date), variable));
        const baseRadius = maxR * (0.5 + variableIndex * 0.065);
        const color = getVariableColor(variable);
        const samples = 180;
        ctx.save();
        ctx.globalAlpha = 0.9 * this.focusAlpha(variable);
        ctx.strokeStyle = color;
        ctx.lineWidth = (this.variableFocus || []).includes(variable) ? 2.8 : 1.6;
        ctx.shadowColor = this.colorAlpha(color, 0.25);
        ctx.shadowBlur = (this.variableFocus || []).includes(variable) ? 8 : 2;
        const points = this.dates.map((date, dayIndex) => ({ date, dayIndex }));
        for (const run of this.dateRuns(points)) {
          if (run.length < 2) continue;
          ctx.beginPath();
          for (let i = 0; i < run.length - 1; i++) {
            const a = run[i].dayIndex, b = run[i + 1].dayIndex;
            for (let k = 0; k <= 32; k++) {
              const t = k / 32, smooth = t * t * (3 - 2 * t);
              const angle = this.angleForDay(a) + t * (this.angleForDay(b) - this.angleForDay(a));
              const amplitude = lerp(amplitudes[a], amplitudes[b], smooth);
              const radius = baseRadius + amplitude;
              const x = cx + Math.cos(angle) * radius, y = cy + Math.sin(angle) * radius;
              if (i === 0 && k === 0)
                ctx.moveTo(x, y);
              else
                ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        }
        ctx.restore();
        this.dates.forEach((date, dayIndex) => {
          const day = this.getDay(date);
          const counts = this.getCounts(day, variable);
          if (!counts.total) return;
          const nodeSeed = hashString(["relation-node", date, variable].join("-"));
          const phase = (nodeSeed % 1000) / 1000 * Math.PI * 2;
          const motionTime = this.motionEnabled ? this.time * (0.65 + variableIndex * 0.08) + phase : phase;
          const angle = this.angleForDay(dayIndex);
          const radius = baseRadius + amplitudes[dayIndex];
          ctx.save();
          ctx.globalAlpha = this.focusAlpha(variable);
          ctx.fillStyle = color;
          ctx.shadowColor = this.colorAlpha(color, 0.3);
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, (1.8 + Math.min(Math.sqrt(counts.total) * 0.28, 3.2)) *
            (this.motionEnabled ? 1 + Math.sin(motionTime * 1.7) * 0.12 : 1), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      });
    }

    wrapCenterText(text, x, y, maxWidth, lineHeight) {
      const ctx = this.ctx;
      const words = String(text || "").split(/\s+/).filter(Boolean);
      if (!words.length) {
        return;
      }
      const lines = [];
      let current = words.shift();
      words.forEach(word => {
        const next = `${current} ${word}`;
        if (ctx.measureText(next).width <= maxWidth || !current) {
          current = next;
        }
        else {
          lines.push(current);
          current = word;
        }
      });
      if (current) lines.push(current);
      const clipped = lines.slice(0, 2);
      const offset = clipped.length > 1 ? lineHeight * 0.5 : 0;
      clipped.forEach((line, index) => {
        ctx.fillText(line, x, y + index * lineHeight - offset, maxWidth);
      });
    }
    /* ========================================================
       CENTRO · DISCO BLANCO MINIMALISTA
    ======================================================== */
    drawCenter() {
      const ctx = this.ctx;
      const { cx, cy, maxR } = this.geometry();
      const profile = this.profile;
      const isGeneral = this.streetId === "general";
      /* --------------------------------------------------------
         FONDO CENTRAL: DISCO BLANCO NÍTIDO
      --------------------------------------------------------- */
      const coreRadius = maxR * 0.165;
      const glowRadius = maxR * 0.24;
      const glow = ctx.createRadialGradient(cx, cy, coreRadius * 0.3, cx, cy, glowRadius);
      glow.addColorStop(0, this.themeColor("rgba(255, 255, 255, 0.95)", "rgba(44,53,50,.95)"));
      glow.addColorStop(0.65, this.themeColor("rgba(255, 255, 255, 0.65)", "rgba(44,53,50,.65)"));
      glow.addColorStop(1, this.themeColor("rgba(255, 255, 255, 0)", "rgba(44,53,50,0)"));
      ctx.save();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();
      /* Disco blanco con sombra sutil */
      ctx.shadowColor = this.themeColor("rgba(0, 0, 0, 0.08)", "rgba(216,229,221,.12)");
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = this.themeColor("#ffffff", "#303735");
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fill();
      /* Borde sutil */
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = this.themeColor("rgba(0, 0, 0, 0.12)", "rgba(216,229,221,.28)");
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.stroke();
      /* --------------------------------------------------------
         TEXTOS DEL CENTRO
      --------------------------------------------------------- */
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const centerFocus = this.relationReveal > .48 ? this.variableFocus : null;
      const positiveCount = centerFocus ? centerFocus.reduce((n, id) => n + (Number(profile?.variables?.[id]?.positive) || 0), 0) : Number(profile?.positiveTotal) || 0;
      const negativeCount = centerFocus ? centerFocus.reduce((n, id) => n + (Number(profile?.variables?.[id]?.negative) || 0), 0) : Number(profile?.negativeTotal) || 0;
      const visibleTotal = (this.viewMode === "negative" ? 0 : positiveCount) + (this.viewMode === "positive" ? 0 : negativeCount);
      const centerLabel = centerFocus ? (centerFocus.length === 1 ? getVariableInfo(centerFocus[0])?.label || centerFocus[0] : `${centerFocus.length} variables`) : isGeneral ? "General" : profile?.name || "Sin datos";
      const unitLabel = visibleTotal === 1 ? "ficha" : "fichas";
      ctx.fillStyle = this.themeColor("#181816", "#eef1ed");
      if (!this.interactionEnabled && this.sidebarMobile && maxR < 110) {
        ctx.font = `750 ${Math.max(10, coreRadius * .65)}px Inter, sans-serif`;
        ctx.fillText(String(visibleTotal), cx, cy, coreRadius * 1.6);
        ctx.restore();
        return;
      }
      ctx.font = `700 ${Math.max(7, coreRadius * 0.20)}px Inter, sans-serif`;
      this.wrapCenterText(centerLabel, cx, cy - coreRadius * 0.35, coreRadius * 1.6, coreRadius * 0.22);
      ctx.font = `750 ${Math.max(11, coreRadius * 0.39)}px Inter, sans-serif`;
      ctx.fillText(String(visibleTotal), cx, cy + coreRadius * 0.11, coreRadius * 1.5);
      ctx.fillStyle = this.themeColor("rgba(24, 24, 22, 0.72)", "rgba(224,235,229,.83)");
      ctx.font = `600 ${Math.max(7, coreRadius * 0.18)}px Inter, sans-serif`;
      ctx.fillText(unitLabel, cx, cy + coreRadius * 0.48);
      ctx.restore();
    }
    /* ========================================================
       SIN DATOS
    ======================================================== */
    drawEmptyState() {
      const { cx, cy } = this.geometry();
      this.ctx.save();
      this.ctx.textAlign = "center";
      this.ctx.fillStyle = this.themeColor("#181816", "#eef1ed");
      this.ctx.font = "600 15px Inter, sans-serif";
      this.ctx.fillText("Sin registros", cx, cy - 5);
      this.ctx.fillStyle = this.themeColor("#66665e", "#b7c3bc");
      this.ctx.font = "10px Inter, sans-serif";
      this.ctx.fillText("No hay fichas registradas para esta selección.", cx, cy + 17);
      this.ctx.restore();
    }
    /* ========================================================
       INTERACCIÓN CON LÍNEAS
    ======================================================== */
    quadraticPoint(line, t) {
      const inverse = 1 - t;
      return {
        x: inverse * inverse * line.x0 + 2 * inverse * t * line.cx + t * t * line.x1,
        y: inverse * inverse * line.y0 + 2 * inverse * t * line.cy + t * t * line.y1
      };
    }

    distanceToSegment(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lengthSquared = dx * dx + dy * dy;
      if (!lengthSquared) {
        return Math.hypot(px - ax, py - ay);
      }
      const t = clamp(((px - ax) * dx + (py - ay) * dy) / lengthSquared, 0, 1);
      const x = ax + t * dx;
      const y = ay + t * dy;
      return Math.hypot(px - x, py - y);
    }

    findHoveredFieldLine(x, y) {
      if (this.synthesisProgress > .02 && this.synthesisProgress < .98) return null;
      if (this.radialView !== "field") return null;
      const threshold = 15 / this.viewport.scale;
      let closest = null;
      let closestDistance = Infinity;
      this.fieldLines.forEach(line => {
        let previous = this.quadraticPoint(line, 0);
        for (let index = 1; index <= 24; index++) {
          const current = this.quadraticPoint(line, index / 24);
          const distance = this.distanceToSegment(x, y, previous.x, previous.y, current.x, current.y);
          if (distance < closestDistance) {
            closestDistance = distance;
            closest = line;
          }
          previous = current;
        }
      });
      return closestDistance <= threshold ? closest : null;
    }

    findHoveredFieldParticle(x, y) {
      if (this.synthesisProgress > .02) return null;
      if (this.radialView !== "field") {
        return null;
      }
      let closest = null;
      let closestDistance = Infinity;
      this.fieldParticles
        .forEach(particle => {
          const distance = Math.hypot(x - particle.x, y - particle.y);
          if (distance <= particle.radius / this.viewport.scale && distance < closestDistance) {
            closest = particle;
            closestDistance = distance;
          }
        });
      if (!closest) {
        return null;
      }
      return (this.fieldLines.find(line => line.key === closest.key) || null);
    }
    /* ========================================================
       TOOLTIP MEJORADO Y EXPLICATIVO
    ======================================================== */
    isRadialReading() { return this.synthesisTarget === 0 && this.synthesisProgress < .02; }
    // Formato visual seguro: el motor entrega texto plano y un extracto literal.
    formatInsight(text, emphasis = null) {
      const escape = value => value.replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      })[char]);
      const index = typeof emphasis === "string" && emphasis ? text.indexOf(emphasis) : -1;
      if (index < 0 || text.trim().split(/\s+/).length <= 30) return escape(text);
      return escape(text.slice(0, index)) + '<strong class="insight-emphasis">' + escape(emphasis) + '</strong>' + escape(text.slice(index + emphasis.length));
    }

    resolveInsightText({ mode, date = null, polarity = null, variable = null }) {
      const resolver = window.TramasInsights?.resolve;
      if (typeof resolver !== "function") return null;
      const context = TramasData.helpers.getInsightContext({
        cityId: this.cityId, streetId: this.streetId,
        variables: variable ? [variable] : this.variableFocus,
        date, polarity, viewMode: this.viewMode
      });
      if (!context) return null;
      const result = resolver.call(window.TramasInsights, context, { mode });
      if (typeof result?.text !== "string" || !result.text.trim()) return null;
      return this.formatInsight(result.text, result.emphasis);
    }
    // Lecturas descriptivas: no se infieren causas ni decisiones individuales.
    relationCardReading(date, polarity, variable = null) {
      const interpreted = this.resolveInsightText({ mode: "relations", date, polarity, variable });
      if (interpreted !== null) return interpreted;
      const day = this.getDay(date);
      if (!day) return "No hay registros para esta jornada.";
      const ids = variable ? [variable] : (this.variableFocus || this.variables);
      const opposite = polarity === "positive" ? "negative" : "positive";
      const kind = polarity === "positive" ? "preferencia" : "evitación";
      const otherKind = polarity === "positive" ? "evitación" : "preferencia";
      const label = id => (getVariableInfo(id)?.label || id).toLowerCase();
      const rank = side => ids.map(id => ({ id, n: Number(day[side]?.[id] || 0) })).sort((a, b) => b.n - a.n);
      const ranked = rank(polarity), other = rank(opposite);
      const n = ranked.reduce((sum, r) => sum + r.n, 0);
      const otherN = other.reduce((sum, r) => sum + r.n, 0);
      const lead = ranked[0]?.n || 0;
      const leaders = ranked.filter(r => r.n === lead && lead > 0).map(r => label(r.id));
      const otherLead = other[0]?.n || 0;
      const others = other.filter(r => r.n === otherLead && otherLead > 0).map(r => label(r.id));
      const names = list => this.joinInsightLabels(list.map(name => `la ${name}`));
      const place = this.getInsightPlaceLabel(date);
      let reading;
      if (!n)
        reading = `En ${place}, no hay fichas de ${kind} para esta selección en la jornada.`;
      else if (ids.length === 1) {
        reading = `En ${place}, las fichas de ${label(ids[0])} ${n === otherN ? "muestran un balance entre preferencia y evitación" : `se inclinan hacia la ${n > otherN ? kind : otherKind}`}.`;
      }
      else if (otherLead && leaders.join() !== others.join()) {
        reading = `En ${place}, ${names(leaders)} ${leaders.length > 1 ? "destacan" : "destaca"} en ${kind}, mientras ${names(others)} ${others.length > 1 ? "destacan" : "destaca"} en ${otherKind}. El recorrido reúne percepciones contrapuestas.`;
      }
      else {
        reading = `En ${place}, ${names(leaders)} ${leaders.length > 1 ? "concentran" : "concentra"} más fichas de ${kind}${otherLead ? `; esta dimensión también recibe valoraciones de ${otherKind}` : ""}.`;
      }
      const previous = this.getPreviousComparableDayInfo(date);
      if (!previous?.day?.total || !day.total) return this.formatInsight(reading, window.TramasInsights?.selectEmphasis?.(reading));
      const deltas = ids.map(id => ({ id, delta: 100 * ((Number(day[polarity]?.[id] || 0) / day.total) - (Number(previous.day[polarity]?.[id] || 0) / previous.day.total)) })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
      const change = deltas[0];
      if (change && Math.abs(change.delta) >= .05)
        reading += ` Desde ${previous.date}, la proporción de fichas de ${kind} en ${label(change.id)} ${change.delta > 0 ? "sube" : "baja"} ${this.formatPercent(Math.abs(change.delta))} puntos porcentuales.`;
      return this.formatInsight(reading, window.TramasInsights?.selectEmphasis?.(reading));
    }

    renderRelationCard({ date, polarity, pinned, title, metric, detail, variable = null }) {
      const positive = polarity === "positive";
      const tip = this.tooltip;
      tip.classList.remove("radial-tooltip--sector");
      tip.classList.add("radial-tooltip--relation");
      tip.innerHTML = `<div class="relation-card__meta"><span class="tooltip-badge ${positive ? "tooltip-badge--pos" : "tooltip-badge--neg"}">${positive ? "Positiva" : "Negativa"}</span>${pinned ? '<span class="tooltip-badge tooltip-badge--pin">Fijada</span>' : ""}</div>
      <strong>${title}</strong><div class="relation-card__date">${date} · ${this.dateTerritory(date)}</div>
      <div class="tooltip-metric">${metric}</div>${detail}
      <div class="relation-card__reading"><strong>Hallazgo</strong><p>${this.relationCardReading(date, polarity, variable)}</p></div>
      ${pinned ? '<div class="tooltip-pin-hint">Clic en un espacio vacío para cerrar.</div>' : ""}`;
      this.positionRelationTooltip();
    }

    positionRelationTooltip() {
      const tip = this.tooltip;
      const left = this.sidebarMobile ? 0 : this.sidebarExtent;
      const top = this.sidebarMobile ? this.sidebarExtent : 0;
      const headerBottom = this.contextHeader && !this.contextHeader.hidden ? this.contextHeader.offsetTop + this.contextHeader.offsetHeight : top;
      tip.style.maxWidth = `${Math.min(330, Math.max(100, this.width - left - 20))}px`;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const x = this.pointer.x + 16 + w <= this.width - 12 ? this.pointer.x + 16 : this.pointer.x - w - 16;
      const minY = Math.min(headerBottom + 8, Math.max(top + 8, this.height - h - 8));
      const y = this.pointer.y + 16 + h <= this.height - 8 ? this.pointer.y + 16 : this.pointer.y - h - 16;
      tip.style.left = `${clamp(x, left + 8, Math.max(left + 8, this.width - w - 8))}px`;
      tip.style.top = `${clamp(y, minY, Math.max(minY, this.height - h - 8))}px`;
    }

    showFieldLineTooltip(line, pinned = false) {
      if (!this.tooltip || !line) return;
      const info = getVariableInfo(line.variable);
      const color = getVariableColor(line.variable);
      const positive = line.polarity === "positive";
      const polarityLabel = positive ? "Valoración positiva" : "Valoración negativa";
      const day = this.getDay(line.date);
      const directionText = this.synthesisProgress > .98
        ? `${day?.total ? (100 * line.count / day.total).toLocaleString("es-CL", { maximumFractionDigits: 1 }) : 0} % de las ${day?.total || 0} fichas de esta jornada.`
        : positive
          ? "La longitud hacia afuera de la circunferencia neutra representa la cantidad de fichas positivas."
          : "La longitud hacia el centro de la circunferencia neutra representa la cantidad de fichas negativas.";
      this.tooltip.style.display = "block";
      this.tooltip.classList.toggle("is-pinned", pinned);
      this.tooltip.classList.toggle("radial-tooltip--sector", this.synthesisProgress > .98);
      this.tooltip.style.left =
        `${Math.min(this.pointer.x + 18, Math.max(8, this.width - Math.min(338, this.width - 16)))}px`;
      this.tooltip.style.top =
        `${Math.min(this.pointer.y + 18, Math.max(8, this.height - 220))}px`;
      this.tooltip.classList.remove("radial-tooltip--sector", "radial-tooltip--relation");
      this.tooltip.style.maxWidth = "";
      if (this.isRadialReading()) {
        this.renderRelationCard({
          date: line.date, polarity: line.polarity, pinned,
          title: `<i class="relation-card__dot" style="background:${color}"></i>${info?.label || line.variable}`,
          metric: `${line.count} fichas ${positive ? "positivas" : "negativas"}`,
          detail: `<div class="relation-card__detail">${line.positive} positivas · ${line.negative} negativas de esta variable</div>`, variable: line.variable
        });
        return;
      }
      this.tooltip.innerHTML = `
      <div>
        <span
          class="tooltip-badge ${positive ? "tooltip-badge--pos" : "tooltip-badge--neg"}"
        >
          ${positive ? "Positiva" : "Negativa"}
        </span>

        ${pinned ? '<span class="tooltip-badge tooltip-badge--pin">Fijado</span>' : ""}
      </div>

      <strong>
        <span
          style="
            display:inline-block;
            width:9px;
            height:9px;
            border-radius:50%;
            background:${color};
            margin-right:6px;
          "
        ></span>

        ${info?.label || line.variable}
        · Jornada ${line.date} · ${this.dateTerritory(line.date)}
      </strong>

      <div class="tooltip-metric">
        Cantidad de fichas: ${line.count}
      </div>

      <span>
        ${polarityLabel}
      </span>

      <div class="tooltip-behavior">
        ${directionText}
      </div>

      <div
        class="tooltip-behavior"
        style="color:var(--viz-text-soft);"
      >
        Total de la variable:
        ${line.total}
        · ${line.positive} positivas
        · ${line.negative} negativas
      </div>

      ${pinned ? '<div class="tooltip-pin-hint">Haz clic en un espacio vacío para cerrar esta tarjeta.</div>' : ""}
    `;
    }

    showSectorTooltip(sector, pinned = false) {
      if (!this.tooltip || !sector) return;
      const day = this.getDay(sector.date);
      if (!day) return;
      const positive = sector.polarity === "positive";
      const values = positive ? day.positive : day.negative;
      const total = positive ? day.positiveTotal : day.negativeTotal;
      const name = this.streetId === "general"
        ? this.dateTerritory(sector.date)
        : `${this.profile?.name || ""} · ${this.dateTerritory(sector.date)}`;
      const variableText = this.variables
        .map(variable => {
          const info = getVariableInfo(variable);
          const color = getVariableColor(variable);
          return `
            <span>
              <span class="tooltip-chip" data-variable="${variable}"><i style="background:${color}"></i>${info?.label || variable}</span>
              <strong>${Number(values?.[variable] || 0)}</strong>
            </span>
          `;
        })
        .join("");
      this.tooltip.style.display = "block";
      this.tooltip.classList.toggle("is-pinned", pinned);
      this.tooltip.classList.toggle("radial-tooltip--sector", this.synthesisProgress > .98);
      this.tooltip.style.left =
        `${Math.min(this.pointer.x + 18, Math.max(8, this.width - Math.min(362, this.width - 16)))}px`;
      this.tooltip.style.top =
        `${Math.min(this.pointer.y + 18, Math.max(8, this.height - 250))}px`;
      this.tooltip.classList.remove("radial-tooltip--relation");
      this.tooltip.style.maxWidth = "";
      if (this.isRadialReading()) {
        const ids = this.variableFocus || this.variables;
        const selectedTotal = ids.reduce((sum, id) => sum + Number(values?.[id] || 0), 0);
        const detail = ids.map(id => `<span><i class="relation-card__dot" data-variable="${id}" style="background:${getVariableColor(id)}"></i>${getVariableInfo(id)?.label || id} <b>${Number(values?.[id] || 0)}</b></span>`).join("");
        this.renderRelationCard({
          date: sector.date, polarity: sector.polarity, pinned,
          title: this.streetId === "general" ? "Lectura de la jornada" : this.profile?.name || "Lectura del recorrido",
          metric: `${selectedTotal} fichas ${positive ? "positivas" : "negativas"}${this.variableFocus ? " · selección" : ""}`,
          detail: `<div class="relation-card__grid">${detail}</div>`
        });
        return;
      }
      if (this.synthesisProgress > .98) {
        this.tooltip.innerHTML = `
        <div class="tooltip-sector-header">
          <div>
            <span class="tooltip-badge ${positive ? "tooltip-badge--pos" : "tooltip-badge--neg"}">
              Zona ${positive ? "positiva" : "negativa"}
            </span>
            ${pinned ? '<span class="tooltip-badge tooltip-badge--pin">Fijado</span>' : ""}
          </div>
          <div class="tooltip-sector-header__hint">${pinned ? "Comparando jornada" : "Clic para fijar"}</div>
        </div>

        <strong>
          Jornada ${sector.date}
          · ${name}
        </strong>

        <div class="tooltip-metric">
          ${total} fichas ${positive ? "positivas" : "negativas"}
        </div>

        <div class="tooltip-sector-grid">
          ${variableText}
        </div>

        ${pinned ? '<div class="tooltip-pin-hint">Haz clic en un espacio vacío para cerrar esta tarjeta.</div>' : ""}
      `;
        this.positionSynthesisTooltip();
        return;
      }
      this.tooltip.innerHTML = `
      <div>
        <span
          class="tooltip-badge ${positive ? "tooltip-badge--pos" : "tooltip-badge--neg"}"
        >
          Zona ${positive ? "positiva" : "negativa"}
        </span>

        ${pinned ? '<span class="tooltip-badge tooltip-badge--pin">Fijado</span>' : ""}
      </div>

      <strong>
        Jornada ${sector.date}
        · ${name}
      </strong>

      <div class="tooltip-metric">
        ${total} fichas ${positive ? "positivas" : "negativas"}
      </div>

      <div class="tooltip-sector-grid">
        ${variableText}
      </div>

      <div class="tooltip-behavior">
        ${positive
          ? "Esta subsección reúne únicamente los registros que se extienden hacia afuera de la circunferencia neutra."
          : "Esta subsección reúne únicamente los registros que se proyectan hacia el interior de la circunferencia neutra."}
      </div>

      ${pinned ? '<div class="tooltip-pin-hint">Haz clic en un espacio vacío para cerrar esta tarjeta.</div>' : ""}
    `;
    }

    positionSynthesisTooltip() {
      const tip = this.tooltip;
      const left = this.sidebarMobile ? 0 : this.sidebarExtent;
      const top = this.sidebarMobile ? this.sidebarExtent : 0;
      tip.style.maxWidth = `${Math.min(490, Math.max(120, this.width - left - 24))}px`;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const x = clamp(this.pointer.x + 16, left + 8, Math.max(left + 8, this.width - w - 8));
      const y = clamp(this.pointer.y + 16, top + 8, Math.max(top + 8, this.height - h - 8));
      tip.style.left = `${x}px`;
      tip.style.top = `${y}px`;
    }

    pinVariableSummary(variableId) {
      if (!this.tooltip || !variableId) {
        this.clearPinnedTooltip();
        return;
      }
      const info = getVariableInfo(variableId);
      const profile = this.profile;
      const variable = profile?.variables?.[variableId];
      if (!variable) {
        return;
      }
      const color = getVariableColor(variableId);
      this.pinnedSelection = {
        type: "variable",
        variable: variableId
      };
      this.tooltipPinned = true;
      this.tooltip.classList.add("is-pinned");
      this.tooltip.style.display = "block";
      this.tooltip.style.left = "20px";
      this.tooltip.style.top = "76px";
      this.tooltip.innerHTML = `
      <div>
        <span class="tooltip-badge tooltip-badge--pin">
          Variable fijada
        </span>
      </div>

      <strong>
        <span
          style="
            display:inline-block;
            width:9px;
            height:9px;
            border-radius:50%;
            background:${color};
            margin-right:6px;
          "
        ></span>

        ${info?.label || variableId}
      </strong>

      <div class="tooltip-metric">
        ${variable.total} fichas registradas
      </div>

      <span>
        ${variable.positive} positivas
        · ${variable.negative} negativas
      </span>

      <div class="tooltip-behavior">
        ${this.dateRuns(this.dates.map((date, dayIndex) => ({ date, dayIndex }))).some(run => run.length > 1) ? "Las trayectorias conectan jornadas de un mismo territorio, sin unir campañas distintas." : "Solo existe una jornada por territorio en esta selección; los puntos son registros, no tendencias."}
      </div>

      <div class="tooltip-pin-hint">
        Haz clic en un espacio vacío del lienzo para cerrar esta tarjeta.
      </div>
    `;
    }
    /* ========================================================
       POINTER / HAND TOOL
    ======================================================== */
    bindPointer() {
      this.canvas.addEventListener("pointerdown", event => {
        if (!this.interactionEnabled || event.button !== 0) return;
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = event.clientX - rect.left;
        this.pointer.y = event.clientY - rect.top;
        this.pointer.startX = event.clientX;
        this.pointer.startY = event.clientY;
        this.pointer.startPanX = this.viewport.x;
        this.pointer.startPanY = this.viewport.y;
        this.pointer.moved = false;
        /*
          El pan solo se activa si
          existe zoom por sobre la
          vista base.
        */
        this.pointer.dragging = this.isZoomed();
        if (this.pointer.dragging) {
          event.preventDefault();
          this.canvas.setPointerCapture?.(event.pointerId);
        }
      });
      this.canvas.addEventListener("pointermove", event => {
        if (!this.interactionEnabled) return;
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = event.clientX - rect.left;
        this.pointer.y = event.clientY - rect.top;
        this.pointer.active = true;
        if (this.pointer.dragging) {
          const deltaX = event.clientX - this.pointer.startX;
          const deltaY = event.clientY - this.pointer.startY;
          if (Math.hypot(deltaX, deltaY) > 3) {
            this.pointer.moved = true;
          }
          this.viewport.x = this.pointer.startPanX + deltaX;
          this.viewport.y = this.pointer.startPanY + deltaY;
          this.clampViewportPan();
          this.hoverDay = -1;
          this.hoverLineKey = null;
          this.hoverSector = null;
          if (!this.tooltipPinned) {
            this.hideTooltip();
          }
          return;
        }
        if (!this.tooltipPinned) {
          this.updateHover();
        }
      });
      const stopDragging = event => {
        this.pointer.dragging = false;
        if (event?.pointerId !== undefined) {
          this.canvas.releasePointerCapture?.(event.pointerId);
        }
      };
      this.canvas.addEventListener("pointerup", stopDragging);
      this.canvas.addEventListener("pointercancel", stopDragging);
      this.canvas.addEventListener("pointerleave", () => {
        if (!this.pointer.dragging && !this.tooltipPinned) {
          this.pointer.active = false;
          this.hoverDay = -1;
          this.hoverLineKey = null;
          this.hoverSector = null;
          this.hideTooltip();
        }
      });
      this.canvas.addEventListener("click", event => {
        if (!this.interactionEnabled) return;
        if (this.pointer.moved) {
          this.pointer.moved = false;
          return;
        }
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = event.clientX - rect.left;
        this.pointer.y = event.clientY - rect.top;
        this.pointer.active = true;
        const world = this.screenToWorld(this.pointer.x, this.pointer.y);
        /* ----------------------------------------------
           1. Línea / variable
        ---------------------------------------------- */
        if (this.radialView === "field") {
          const particleLine = this.findHoveredFieldParticle(world.x, world.y);
          const line = particleLine || this.findHoveredFieldLine(world.x, world.y);
          if (line) {
            this.pinnedSelection = {
              type: "line",
              key: line.key,
              line
            };
            this.tooltipPinned = true;
            this.hoverLineKey = line.key;
            this.hoverDay = this.dates.indexOf(line.date);
            this.hoverSector = {
              dayIndex: this.hoverDay,
              date: line.date,
              polarity: line.polarity
            };
            this.pendingSharedPin = null;
            this.showFieldLineTooltip(line, true);
            document.dispatchEvent(new Event("tramas:pinchange"));
            return;
          }
          /* ----------------------------------------------
             2. Subsección positiva / negativa
          ---------------------------------------------- */
          const sector = this.getFieldSectorAt(world.x, world.y);
          if (sector) {
            this.pinnedSelection = {
              type: "sector",
              ...sector
            };
            this.tooltipPinned = true;
            this.hoverLineKey = null;
            this.hoverDay = sector.dayIndex;
            this.hoverSector = sector;
            this.pendingSharedPin = null;
            this.showSectorTooltip(sector, true);
            document.dispatchEvent(new Event("tramas:pinchange"));
            return;
          }
        }
        /* ----------------------------------------------
           3. Espacio vacío = cerrar selección
        ---------------------------------------------- */
        this.clearPinnedTooltip();
        this.hoverDay = -1;
        this.hoverLineKey = null;
        this.hoverSector = null;
        this.updateHover();
      });
      this.canvas.addEventListener("wheel", event => {
        const now = performance.now();
        const gap = now - this.lastWheelAt;
        this.lastWheelAt = now;
        if (!this.interactionEnabled) {
          this.presentationWheelAt = now;
          return;
        }
        // En exploración la rueda pertenece exclusivamente al lienzo.
        // Se consume incluso en la escala mínima o durante la inercia.
        event.preventDefault();
        // Al terminar el desplazamiento, no convertir la inercia en zoom.
        if (now - this.presentationWheelAt < 220 || (this.presentationWheelAt && gap < 140)) {
          this.presentationWheelAt = now;
          return;
        }
        this.presentationWheelAt = 0;
        // El zoom respeta la escala mínima; nunca vuelve a la presentación.
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const factor = Math.exp(-event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.height : 1) * 0.0012);
        this.zoomAt(x, y, factor);
        this.hoverDay = -1;
        this.hoverLineKey = null;
        this.hoverSector = null;
        if (!this.tooltipPinned) {
          this.hideTooltip();
        }
      }, {
        passive: false
      });
      this.canvas.addEventListener("dblclick", event => {
        if (!this.interactionEnabled) return;
        event.preventDefault();
        this.resetViewport();
      });
    }
    /* ========================================================
       TOOLTIP
    ======================================================== */
    joinInsightLabels(labels = []) {
      const items = labels.filter(Boolean);
      if (!items.length) return "";
      if (items.length === 1) return items[0];
      if (items.length === 2) return `${items[0]} y ${items[1]}`;
      return `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;
    }

    updateSynthesisInsightPanel(activeSector = null, pinned = false) {
      if (!this.insightPanel) return;
      // Ambos modos comparten el motor field: el destino del morph define la lectura.
      const isSynthesis = this.synthesisTarget === 1;
      const visible = this.interactionEnabled && isSynthesis;
      this.insightPanel.hidden = !visible;
      this.insightPanel.classList.toggle("is-visible", visible);
      this.insightPanel.classList.remove("is-relations");
      this.insightPanel.classList.toggle("is-synthesis", visible);
      if (!visible) {
        this.currentInsightKey = "";
        return;
      }
      const ids = this.variableFocus || this.variables;
      const place = this.getInsightPlaceLabel(activeSector?.date);
      const key = ["synthesis", activeSector?.date || "general", activeSector?.polarity || "all", this.cityId, this.streetId, ids.join(","), pinned].join("|");
      if (this.currentInsightKey === key) return;
      this.currentInsightKey = key;
      const fmt = n => this.formatPercent(n);
      const counts = (day, polarity) => ids.reduce((n, id) => n + Number(day?.[polarity]?.[id] || 0), 0);
      // Indicadores descriptivos: las cuotas de presencia usan el total de la
      // selección; las variaciones usan el total diario, como las trayectorias.
      const evidence = (pos, neg, records, shifts, scopeTotal) => {
        const total = pos + neg;
        const percent = n => total ? `${fmt(100 * n / total)} %` : "—";
        const metric = (label, value, related, detail = "") => {
          const color = related.length === 1 ? ` data-variable="${related[0].id}"` : "";
          const names = related.map(r => `<span data-variable="${r.id}">${r.label}</span>`).join(" · ");
          return `<div class="synthesis-stat"${color}><span class="synthesis-stat__label">${label}</span><strong class="synthesis-stat__value"${label === "Mayor variación" ? ' title="Puntos porcentuales del total de fichas de cada jornada"' : ""}>${value}</strong><span class="synthesis-stat__detail">${names}${detail ? `<small>${detail}</small>` : ""}</span></div>`;
        };
        const stats = [];
        const ranked = records.map(r => ({ ...r, total: r.positive + r.negative })).sort((a, b) => b.total - a.total);
        if (total && ranked.length > 1) {
          const max = ranked[0].total, min = ranked.at(-1).total;
          if (max === min) {
            stats.push(metric("Presencia equivalente", percent(max), ranked, "Cada variable · del total seleccionado"));
          }
          else {
            stats.push(metric("Mayor presencia", percent(max), ranked.filter(r => r.total === max), `${max} fichas · de la selección`));
            stats.push(metric("Menor presencia", percent(min), ranked.filter(r => r.total === min), `${min} fichas · de la selección`));
          }
        }
        else if (total && ranked.length === 1 && scopeTotal > 0) {
          stats.push(metric("Peso en el conjunto", `${fmt(100 * total / scopeTotal)} %`, ranked, `De ${scopeTotal} fichas sin filtro de variable`));
        }
        if (total && shifts.length) {
          const maxDelta = Math.max(...shifts.map(d => Math.abs(d.delta)));
          if (maxDelta >= 0.05) {
            const tied = shifts.filter(d => Math.abs(Math.abs(d.delta) - maxDelta) < 1e-9);
            const first = tied[0];
            const related = [...new Set(tied.map(d => d.id))].map(id => ({ id, label: getVariableInfo(id)?.label || id }));
            const sign = tied.every(d => d.delta > 0) ? "+" : tied.every(d => d.delta < 0) ? "−" : "±";
            const detail = tied.length === 1 ? `${first.from}–${first.to} · ${first.side === "positive" ? "positiva" : "negativa"}${this.cityId === "all" ? " · " + first.territory : ""}` : `${tied.length} tramos o polaridades empatados`;
            stats.push(metric("Mayor variación", `${sign}${fmt(maxDelta)} pp`, related, detail));
          }
        }
        return `<div class="synthesis-insight-panel__metrics" aria-label="Distribución de las fichas de la selección">
        <div class="synthesis-insight-panel__metric"><strong>${percent(pos)}</strong><span>${pos} positivas</span></div>
        <div class="synthesis-insight-panel__metric"><strong>${percent(neg)}</strong><span>${neg} negativas</span></div>
        <div class="synthesis-insight-panel__sample"><strong>${total}</strong><span>fichas${this.variableFocus ? " seleccionadas" : ""}${activeSector ? " de la jornada" : ""}</span></div>
      </div>${stats.length ? `<div class="synthesis-stats" aria-label="Indicadores por variable">${stats.join("")}</div>` : ""}`;
      };
      const describe = (records, prefix) => {
        const pos = [...records].sort((a, b) => b.positive - a.positive)[0];
        const neg = [...records].sort((a, b) => b.negative - a.negative)[0];
        if (!pos || !neg || !(pos.positive + neg.negative)) return `${prefix}, no hay registros suficientes para interpretar esta selección.`;
        if (ids.length === 1)
          return `${prefix}, las fichas de ${pos.label.toLowerCase()} ${pos.positive === pos.negative ? "presentan un equilibrio entre preferencia y evitación" : `se inclinan hacia ${pos.positive > pos.negative ? "la preferencia" : "la evitación"}`}.`;
        const positives = records.filter(r => r.positive === pos.positive && r.positive > 0).map(r => r.label.toLowerCase()).join(" y ");
        const negatives = records.filter(r => r.negative === neg.negative && r.negative > 0).map(r => r.label.toLowerCase()).join(" y ");
        if (positives && negatives)
          return `${prefix}, ${positives} concentra${positives.includes(" y ") ? "n" : ""} más registros favorables, mientras ${negatives} reúne${negatives.includes(" y ") ? "n" : ""} más valoraciones de evitación. El contraste muestra que las valoraciones favorables no excluyen las desfavorables en el conjunto estudiado.`;
        return `${prefix}, las fichas seleccionadas se concentran en valoraciones ${positives ? "favorables" : "de evitación"}.`;
      };
      const changesBetween = (from, to, polarity = null) => {
        const a = this.getDay(from), b = this.getDay(to);
        if (!a?.total || !b?.total || this.dateCityKey(from) !== this.dateCityKey(to)) return [];
        return ids.flatMap(id => (polarity ? [polarity] : ["positive", "negative"]).map(side => ({ id, side, from, to, territory: this.dateTerritory(to), delta: 100 * ((b[side]?.[id] || 0) / b.total - (a[side]?.[id] || 0) / a.total) })));
      };
      let headline, evidenceMarkup, title = "Conclusiones generales", meta = "";
      if (!activeSector) {
        const records = ids.map(id => ({ id, label: getVariableInfo(id)?.label || id, positive: Number(this.profile?.variables?.[id]?.positive || 0), negative: Number(this.profile?.variables?.[id]?.negative || 0) }));
        headline = describe(records, `En ${place}`);
        const runs = this.dateRuns(this.dates.map((date, dayIndex) => ({ date, dayIndex })));
        const shifts = runs.flatMap(run => run.slice(1).flatMap((point, i) => changesBetween(run[i].date, point.date)));
        evidenceMarkup = evidence(records.reduce((n, r) => n + r.positive, 0), records.reduce((n, r) => n + r.negative, 0), records, shifts, Number(this.profile?.total || 0));
      }
      else {
        const day = this.getDay(activeSector.date);
        if (!day) return;
        const positive = activeSector.polarity === "positive";
        const pos = counts(day, "positive"), neg = counts(day, "negative");
        const records = ids.map(id => ({ id, label: getVariableInfo(id)?.label || id, positive: Number(day.positive?.[id] || 0), negative: Number(day.negative?.[id] || 0) }));
        const ranked = [...records].sort((a, b) => b[activeSector.polarity] - a[activeSector.polarity]);
        const lead = ranked[0]?.[activeSector.polarity] || 0;
        const leaders = ranked.filter(r => r[activeSector.polarity] === lead && lead > 0).map(r => r.label.toLowerCase()).join(" y ");
        const other = positive ? "negative" : "positive";
        const opposite = [...records].sort((a, b) => b[other] - a[other])[0];
        headline = lead ? `En ${place}, ${leaders} destaca${leaders.includes(" y ") ? "n" : ""} en las valoraciones de ${positive ? "preferencia" : "evitación"}${opposite?.[other] > 0 ? `, mientras ${opposite.label.toLowerCase()} concentra más registros de ${positive ? "evitación" : "preferencia"}` : ""}. Esto revela ${opposite?.[other] > 0 ? "una convivencia de apreciaciones favorables y desfavorables" : "el peso de esta dimensión en las fichas de la jornada"}.` : `En ${place}, no se registraron fichas de esta polaridad para la selección.`;
        const prev = this.getPreviousComparableDayInfo(activeSector.date);
        const shifts = prev ? changesBetween(prev.date, activeSector.date, activeSector.polarity) : [];
        evidenceMarkup = evidence(pos, neg, records, shifts, Number(day.total || 0));
        title = "Conclusiones de la jornada";
        meta = `<div class="synthesis-insight-panel__meta-row"><span class="synthesis-insight-panel__badge ${positive ? "is-positive" : "is-negative"}">Zona ${positive ? "positiva" : "negativa"}</span><span class="synthesis-insight-panel__date">${activeSector.date} · ${pinned ? "Fijada" : "En exploración"}</span></div>`;
      }
      // Los indicadores conservan su cálculo y diseño actual; el conocimiento
      // sustituirá únicamente el texto interpretativo cuando esté disponible.
      headline = this.resolveInsightText({
        mode: "synthesis", date: activeSector?.date ?? null,
        polarity: activeSector?.polarity ?? null
      }) ?? this.formatInsight(headline, window.TramasInsights?.selectEmphasis?.(headline));
      this.insightPanel.innerHTML = `<div class="synthesis-insight-panel__columns">
      <div class="synthesis-insight-panel__main synthesis-insight-panel__data">${evidenceMarkup}</div>
      <div class="synthesis-insight-panel__secondary synthesis-insight-panel__conclusion">${meta}<h3>${title}</h3><p class="synthesis-insight-panel__headline">${headline}</p></div>
    </div>`;
    }

    hideTooltip(force = false) {
      if (!this.tooltip) return;
      if (this.tooltipPinned && !force) {
        return;
      }
      this.tooltip.style.display = "none";
      this.tooltip.classList.remove("is-pinned");
      this.tooltip.classList.remove("radial-tooltip--sector", "radial-tooltip--relation");
      this.tooltip.style.maxWidth = "";
      this.updateSynthesisInsightPanel(this.tooltipPinned && this.pinnedSelection?.type === "sector" ? this.pinnedSelection : null, this.tooltipPinned && this.pinnedSelection?.type === "sector");
    }

    updateHover() {
      if (this.tooltipPinned) {
        return;
      }
      if (!this.pointer.active || !this.tooltip || !this.dates.length) {
        this.hoverDay = -1;
        this.hoverLineKey = null;
        this.hoverSector = null;
        this.hideTooltip();
        return;
      }
      const world = this.screenToWorld(this.pointer.x, this.pointer.y);
      const { cx, cy, maxR } = this.geometry();
      /* ========================================================
         CAMPO · LÍNEAS Y SUBSECTORES
      ======================================================== */
      if (this.radialView === "field") {
        const particleLine = this.findHoveredFieldParticle(world.x, world.y);
        const hoveredLine = particleLine || this.findHoveredFieldLine(world.x, world.y);
        if (hoveredLine) {
          this.hoverLineKey = hoveredLine.key;
          this.hoverDay = this.dates.indexOf(hoveredLine.date);
          this.hoverSector = {
            dayIndex: this.hoverDay,
            date: hoveredLine.date,
            polarity: hoveredLine.polarity
          };
          this.showFieldLineTooltip(hoveredLine, false);
          return;
        }
        this.hoverLineKey = null;
        const sector = this.getFieldSectorAt(world.x, world.y);
        if (sector) {
          this.hoverDay = sector.dayIndex;
          this.hoverSector = sector;
          this.showSectorTooltip(sector, false);
          return;
        }
        this.hoverDay = -1;
        this.hoverSector = null;
        this.hideTooltip();
        return;
      }
      /* ========================================================
         RELACIONES · JORNADA
      ======================================================== */
      this.hoverLineKey = null;
      this.hoverSector = null;
      const dx = world.x - cx;
      const dy = world.y - cy;
      const radius = Math.hypot(dx, dy);
      if (radius < maxR * 0.15 || radius > maxR * 1.12) {
        this.hoverDay = -1;
        this.hideTooltip();
        return;
      }
      const dayIndex = this.dayIndexForAngle(Math.atan2(dy, dx));
      this.hoverDay = dayIndex;
      const date = this.dates[dayIndex];
      const day = this.getDay(date);
      if (!day) {
        this.hideTooltip();
        return;
      }
      const name = this.streetId === "general"
        ? this.dateTerritory(date)
        : `${this.profile?.name || ""} · ${this.dateTerritory(date)}`;
      const variableText = this.variables
        .map(variable => {
          const info = getVariableInfo(variable);
          const counts = this.getCounts(day, variable);
          return (`${info?.label || variable}: ${counts.total}`);
        })
        .join(" · ");
      this.tooltip.style.display = "block";
      this.tooltip.classList.remove("is-pinned");
      this.tooltip.style.left =
        `${Math.min(this.pointer.x + 18, Math.max(8, this.width - Math.min(338, this.width - 16)))}px`;
      this.tooltip.style.top =
        `${Math.min(this.pointer.y + 18, this.height - 180)}px`;
      this.tooltip.innerHTML = `
      <strong>
        Jornada ${date}
        · ${name}
      </strong>

      <div class="tooltip-metric">
        ${day.total} fichas registradas
      </div>

      <span>
        ${day.positiveTotal} positivas
        · ${day.negativeTotal} negativas
      </span>

      <div class="tooltip-behavior">
        ${variableText}
      </div>
    `;
    }
    /* Recupera una selección fijada mediante sus identificadores, no píxeles.
       Se espera la geometría final para que funcione en cualquier pantalla. */
    restoreSharedPin(pin) { this.pendingSharedPin = pin || null; }

    applySharedPin() {
      const pin = this.pendingSharedPin;
      if (!pin || !this.interactionEnabled || this.synthesisProgress !== this.synthesisTarget) return;
      this.pendingSharedPin = null;
      const dayIndex = this.dates.indexOf(pin.date);
      if (dayIndex < 0) {
        document.dispatchEvent(new Event("tramas:pinchange"));
        return;
      }
      const positive = pin.polarity === "positive";
      const line = pin.variable && this.fieldLines.find(item => item.date === pin.date && item.polarity === pin.polarity && item.variable === pin.variable);
      const sector = { date: pin.date, dayIndex, polarity: pin.polarity };
      let x, y;
      if (line) {
        x = line.x1;
        y = line.y1;
      }
      else if (this.synthesisTarget === 1) {
        const row = this.synthesisLayout().rows.find(r => r.entries.some(e => e.date === pin.date));
        const entry = row?.entries.find(e => e.date === pin.date);
        if (entry) {
          x = entry.x;
          y = row.baseline + (positive ? -1 : 1) * row.amplitude * .5;
        }
      }
      else {
        const { cx, cy } = this.geometry();
        const { innerR, neutralR, outerR } = this.getFieldRadii();
        const r = positive ? (neutralR + outerR) / 2 : (innerR + neutralR) / 2;
        const a = this.angleForDay(dayIndex);
        x = cx + Math.cos(a) * r;
        y = cy + Math.sin(a) * r;
        sector.radius = r;
      }
      const { cx, cy } = this.geometry();
      this.pointer.x = cx + ((x ?? cx) - cx) * this.viewport.scale + this.viewport.x;
      this.pointer.y = cy + ((y ?? cy) - cy) * this.viewport.scale + this.viewport.y;
      this.hoverDay = dayIndex;
      this.hoverSector = sector;
      this.hoverLineKey = line?.key || null;
      this.pinnedSelection = line ? { type: "line", key: line.key, line } : { type: "sector", ...sector };
      this.tooltipPinned = true;
      if (line)
        this.showFieldLineTooltip(line, true);
      else
        this.showSectorTooltip(sector, true);
      document.dispatchEvent(new Event("tramas:pinchange"));
    }
    /* ========================================================
       RENDER
    ======================================================== */
    render() {
      // Los perfiles y las geometrías se reutilizan durante este fotograma.
      // No se retienen entre interacciones ni se modifica TramasData.
      this.frameCache = { days: new Map(), cityKeys: new Map() };
      try {
        this.renderFrame();
      }
      finally {
        this.frameCache = null;
      }
    }

    renderFrame() {
      this.updateContextHeader();
      this.updateSynthesisInsightPanel(this.tooltipPinned && this.pinnedSelection?.type === "sector" ? this.pinnedSelection : this.hoverSector, this.tooltipPinned && this.pinnedSelection?.type === "sector");
      this.drawBackground();
      this.ctx.save();
      this.applyViewportTransform();
      if (!this.dates.length || !this.profile) {
        this.drawEmptyState();
        this.ctx.restore();
        return;
      }
      if (this.radialView === "field") {
        if (this.synthesisProgress < .999) {
          this.ctx.save();
          this.ctx.globalAlpha = 1 - this.synthesisProgress;
          this.drawFieldDates();
          this.ctx.restore();
        }
        if (this.synthesisProgress > .001) this.drawSynthesisGuides(this.synthesisLayout(), this.synthesisProgress);
        this.drawField();
      }
      if (this.radialView === "pulse") {
        this.drawRelations();
      }
      if (this.synthesisProgress < .999) {
        this.ctx.save();
        this.ctx.globalAlpha = 1 - this.synthesisProgress;
        this.drawCenter();
        this.ctx.restore();
      }
      this.ctx.restore();
    }
    // El controlador modifica algunas propiedades directamente durante el scroll.
    // Esta clave detecta todos los cambios de representación sin dibujar un
    // fotograma estático idéntico. ResizeObserver invalida las medidas del DOM.
    paintKey() {
      const pin = this.pinnedSelection;
      const hover = this.hoverSector;
      const viewport = this.viewport;
      return JSON.stringify([
        this.paintRevision, this.width, this.height, this.dpr,
        this.cityId, this.streetId, this.viewMode, this.radialView,
        this.variableFocus, this.scaleMode, this.variableShapes, this.highContrast, this.darkMode,
        this.motionEnabled, this.presentationProgress, this.interactionEnabled,
        this.relationReveal, this.synthesisProgress, this.synthesisTarget,
        this.sidebarExtent, this.sidebarMobile,
        // La posición puede variar sin que ResizeObserver detecte un cambio de tamaño.
        this.contextHeader?.offsetTop, this.contextHeader?.offsetHeight,
        this.insightPanel?.offsetTop, this.insightPanel?.offsetHeight,
        viewport.scale, viewport.x, viewport.y,
        this.hoverDay, this.hoverLineKey, hover?.dayIndex, hover?.date, hover?.polarity,
        this.tooltipPinned, pin?.type, pin?.key, pin?.dayIndex, pin?.date, pin?.polarity, pin?.variable,
        this.pendingSharedPin, this.variables.map(id => this.variableReveal[id])
      ]);
    }

    animate() {
      this.animationFrame = requestAnimationFrame(() => this.animate());
      if (this.motionEnabled) {
        this.time += 0.01;
      }
      // Interpolación independiente, reversible y sin regenerar los datos.
      const now = performance.now();
      const elapsed = Math.max(0, Math.min(100, now - this.variableRevealLastFrame));
      this.variableRevealLastFrame = now;
      const step = this.motionEnabled ? 1 - Math.exp(-elapsed / 105) : 1;
      for (const variable of this.variables) {
        const target = (this.variableFocus || []).includes(variable) ? 1 : 0;
        const value = lerp(this.variableReveal[variable] || 0, target, step);
        this.variableReveal[variable] = Math.abs(value - target) < .005 ? target : value;
      }
      if (this.synthesisProgress !== this.synthesisTarget) {
        const t = this.motionEnabled ? clamp((performance.now() - this.synthesisStarted) / 1150, 0, 1) : 1;
        this.synthesisProgress = lerp(this.synthesisFrom, this.synthesisTarget, t * t * (3 - 2 * t));
        if (t === 1) this.synthesisProgress = this.synthesisTarget;
      }
      if (this.motionEnabled) {
        this.render();
        this.lastPaintKey = null;
      }
      else {
        const key = this.paintKey();
        if (key !== this.lastPaintKey) {
          this.lastPaintKey = key;
          this.render();
        }
      }
      this.applySharedPin();
    }
  }
  /* ============================================================
     03. CONTROL GENERAL
  ============================================================ */
  const TramasVisualization = {
    hero: null,
    perceptual: null,
    initialize() {
      if (!window.TramasData) {
        console.error("TramasData no está disponible.");
        return;
      }
      const perceptual = document.getElementById("perceptual-scene");
      if (perceptual) {
        this.perceptual = new PerceptualScene(perceptual);
        this.perceptual.setStreet("all", "general");
        this.perceptual.setRadialView("field");
        this.perceptual.setViewMode("combined");
        this.perceptual.setVariableFocus(null);
      }
    },
    /* ========================================================
       API
    ======================================================== */
    setStreet(cityId, streetId) { this.perceptual?.setStreet(cityId, streetId); },
    setScaleMode(mode) { this.perceptual?.setScaleMode(mode); },
    setView(mode) { this.perceptual?.setViewMode(mode); },
    setRadialView(view) { this.perceptual?.setRadialView(view); },
    setVariableFocus(variableId = null) { this.perceptual?.setVariableFocus(variableId); },
    pinVariableSummary(variableId) { this.perceptual?.pinVariableSummary(variableId); },
    clearPinnedTooltip() { this.perceptual?.clearPinnedTooltip(); },
    zoomIn() { this.perceptual?.zoomIn(); },
    zoomOut() { this.perceptual?.zoomOut(); },
    resetViewport() { this.perceptual?.resetViewport(); },
    setMotionEnabled(enabled) { this.perceptual?.setMotionEnabled(enabled); },
    setHighContrast(enabled) { this.perceptual?.setHighContrast(enabled); },
    setDarkMode(enabled) { this.perceptual?.setDarkMode(enabled); },
    setVariableShapes(enabled) { this.perceptual?.setVariableShapes(enabled); }
  };
  /* ============================================================
     04. EXPONER GLOBALMENTE
  ============================================================ */
  window.TramasVisualization = TramasVisualization;
  /* ============================================================
     05. AUTO-INICIALIZACIÓN
  ============================================================ */
  document.addEventListener("DOMContentLoaded", () => {
    TramasVisualization.initialize();
  });
})();
