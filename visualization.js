/* ============================================================
   TRAMAS PERCEPTUALES · visualization.js

   01. Hero generativo
   02. Ecosistema perceptual radial 2D

   Modos:
   - Campo perceptual
   - Secuencia temporal
   - Relaciones

   Interacción:
   - Zoom con scroll
   - Pan / Hand Tool
   - Foco por variable
   - Tooltip temporal

   REQUIERE:
   - Three.js para el Hero
   - data.js
============================================================ */

/* ============================================================
   01. CONFIGURACIÓN
============================================================ */

const VISUAL_CONFIG = {

  background: "#ffffff",

  neutral: "#b9b9b2",
  neutralDark: "#5f5f59",
  guide: "#deded7",

  axisRadius: 3.7,
  labelRadius: 4.35,

  positiveZ: 1.35,
  negativeZ: -1.35,

  tokenRadius: 0.18,
  tokenThickness: 0.07,
  tokenSpread: 0.34,
  tokenSpacing: 0.28,

  maxTokensPerVariable: 40,

  relationNodeRadius: 2.75,
  relationMinThickness: 0.018,
  relationMaxThickness: 0.12,

  autoRotateSpeed: 0.0011,
  heroRotateSpeed: 0.0016,
  damping: 0.92,

  cameras: {

    main: {
      fov: 42,
      near: 0.1,
      far: 100,
      position: [
        7.2,
        6.4,
        7.8
      ]
    },

    hero: {
      fov: 48,
      near: 0.1,
      far: 100,
      position: [
        6.4,
        5.4,
        7.6
      ]
    },

    relations: {
      fov: 43,
      near: 0.1,
      far: 100,
      position: [
        7.6,
        6.2,
        8.4
      ]
    },

    city: {
      fov: 45,
      near: 0.1,
      far: 100,
      position: [
        6.5,
        5.8,
        7.4
      ]
    }

  }

};

/* ============================================================
   02. UTILIDADES
============================================================ */

function clamp(
  value,
  min,
  max
) {

  return Math.min(
    Math.max(
      value,
      min
    ),
    max
  );

}

function lerp(
  a,
  b,
  t
) {

  return (
    a +
    (
      b -
      a
    ) *
    t
  );

}

function mapRange(
  value,
  inputMin,
  inputMax,
  outputMin,
  outputMax
) {

  if (
    inputMax ===
    inputMin
  ) {

    return outputMin;

  }


  const t =
    clamp(

      (
        value -
        inputMin
      ) /
      (
        inputMax -
        inputMin
      ),

      0,
      1

    );


  return lerp(
    outputMin,
    outputMax,
    t
  );

}

/* ------------------------------------------------------------
   Random estable

   Permite que las fichas mantengan la misma posición
   cada vez que volvemos a una calle.
------------------------------------------------------------- */

function hashString(
  string
) {

  let hash =
    2166136261;


  for (
    let i = 0;
    i < string.length;
    i++
  ) {

    hash ^=
      string.charCodeAt(
        i
      );


    hash +=
      (
        hash << 1
      ) +
      (
        hash << 4
      ) +
      (
        hash << 7
      ) +
      (
        hash << 8
      ) +
      (
        hash << 24
      );

  }


  return (
    hash >>>
    0
  );

}

function seededRandom(
  seed
) {

  let value =
    seed >>> 0;


  return function () {

    value +=
      0x6D2B79F5;


    let t =
      value;


    t =
      Math.imul(

        t ^
        (
          t >>> 15
        ),

        t |
        1

      );


    t ^=
      t +
      Math.imul(

        t ^
        (
          t >>> 7
        ),

        t |
        61

      );


    return (

      (
        t ^
        (
          t >>> 14
        )
      ) >>>

      0

    ) /
    4294967296;

  };

}

function getVariableList() {

  if (
    !window.TramasData
  ) {

    return [];

  }


  return (

    window
      .TramasData
      .VARIABLE_ORDER ||

    Object.keys(
      window
        .TramasData
        .VARIABLES ||
      {}
    )

  );

}

function getVariableInfo(
  variableId
) {

  return (

    window
      .TramasData
      ?.VARIABLES
      ?.[variableId] ||

    null

  );

}

function getVariableColor(
  variableId
) {

  return (

    getVariableInfo(
      variableId
    )?.color ||

    "#999999"

  );

}

function getVariableAngle(
  variableId
) {

  return (

    getVariableInfo(
      variableId
    )?.angle ??

    0

  );

}

function prefersReducedMotion() {

  return (

    window
      .matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      )
      .matches ||

    false

  );

}

/* ============================================================
   03. ESCENA BASE
============================================================ */

class BaseScene {

  constructor(
    container,
    cameraConfig,
    options = {}
  ) {

    this.container =

      typeof container ===
      "string"

        ? document.getElementById(
            container
          )

        : container;


    this.options = {

      interactive:
        true,

      autoRotate:
        true,

      transparent:
        false,

      ...options

    };


    this.scene =
      null;

    this.camera =
      null;

    this.renderer =
      null;

    this.root =
      null;


    this.isDragging =
      false;


    this.previousPointer = {
      x: 0,
      y: 0
    };


    this.velocity = {
      x: 0,
      y: 0
    };


    this.resizeObserver =
      null;


    this.animationFrame =
      null;


    this.cameraConfig =
      cameraConfig;


    if (
      this.container
    ) {

      this.initialize();

    }

  }



  /* ========================================================
     INICIALIZAR
  ======================================================== */

  initialize() {

    this.scene =
      new THREE.Scene();


    if (
      !this.options.transparent
    ) {

      this.scene.background =
        new THREE.Color(
          VISUAL_CONFIG.background
        );

    }



    this.root =
      new THREE.Group();


    this.scene.add(
      this.root
    );



    const width =
      Math.max(
        this.container.clientWidth,
        1
      );


    const height =
      Math.max(
        this.container.clientHeight,
        1
      );



    this.camera =
      new THREE.PerspectiveCamera(

        this.cameraConfig.fov,

        width /
        height,

        this.cameraConfig.near,

        this.cameraConfig.far

      );


    this.camera.position.set(
      ...this.cameraConfig.position
    );


    this.camera.lookAt(
      0,
      0,
      0
    );



    this.renderer =
      new THREE.WebGLRenderer({

        antialias:
          true,

        alpha:
          this.options.transparent

      });



    this.renderer.setPixelRatio(

      Math.min(

        window.devicePixelRatio ||
        1,

        2

      )

    );



    this.renderer.setSize(
      width,
      height
    );



    this.renderer.outputColorSpace =
      THREE.SRGBColorSpace;



    if (
      this.options.transparent
    ) {

      this.renderer.setClearColor(
        0x000000,
        0
      );

    }



    this.container.innerHTML =
      "";


    this.container.appendChild(
      this.renderer.domElement
    );



    if (
      this.options.interactive
    ) {

      this.addPointerInteraction();

    }



    this.observeResize();

    this.animate();

  }



  /* ========================================================
     INTERACCIÓN 3D
  ======================================================== */

  addPointerInteraction() {

    const canvas =
      this.renderer.domElement;



    canvas.addEventListener(
      "pointerdown",
      event => {

        this.isDragging =
          true;


        this.previousPointer.x =
          event.clientX;


        this.previousPointer.y =
          event.clientY;


        this.velocity.x =
          0;


        this.velocity.y =
          0;


        try {

          canvas.setPointerCapture(
            event.pointerId
          );

        }

        catch (_) {

          /* sin acción */

        }

      }
    );



    canvas.addEventListener(
      "pointermove",
      event => {

        if (
          !this.isDragging
        ) {

          return;

        }


        const deltaX =
          event.clientX -
          this.previousPointer.x;


        const deltaY =
          event.clientY -
          this.previousPointer.y;



        this.velocity.x =
          deltaX *
          0.006;


        this.velocity.y =
          deltaY *
          0.006;



        this.root.rotation.y +=
          this.velocity.x;


        this.root.rotation.x +=
          this.velocity.y;



        this.root.rotation.x =
          clamp(

            this.root.rotation.x,

            -1.15,

            1.15

          );


        this.previousPointer.x =
          event.clientX;


        this.previousPointer.y =
          event.clientY;

      }
    );



    const stop =
      () => {

        this.isDragging =
          false;

      };



    canvas.addEventListener(
      "pointerup",
      stop
    );


    canvas.addEventListener(
      "pointercancel",
      stop
    );


    canvas.addEventListener(
      "pointerleave",
      stop
    );

  }



  /* ========================================================
     RESPONSIVE
  ======================================================== */

  observeResize() {

    if (
      typeof ResizeObserver ===
      "undefined"
    ) {

      window.addEventListener(
        "resize",
        () =>
          this.resize()
      );

      return;

    }


    this.resizeObserver =
      new ResizeObserver(
        () =>
          this.resize()
      );


    this.resizeObserver.observe(
      this.container
    );

  }



  resize() {

    if (
      !this.renderer ||
      !this.camera ||
      !this.container
    ) {

      return;

    }


    const width =
      this.container.clientWidth;


    const height =
      this.container.clientHeight;


    if (
      width <= 0 ||
      height <= 0
    ) {

      return;

    }


    this.camera.aspect =
      width /
      height;


    this.camera
      .updateProjectionMatrix();


    this.renderer.setSize(
      width,
      height,
      false
    );

  }



  /* ========================================================
     LOOP
  ======================================================== */

  animate() {

    this.animationFrame =
      requestAnimationFrame(
        () =>
          this.animate()
      );


    if (
      !this.isDragging
    ) {

      this.root.rotation.y +=
        this.velocity.x;


      this.root.rotation.x +=
        this.velocity.y;


      this.velocity.x *=
        VISUAL_CONFIG.damping;


      this.velocity.y *=
        VISUAL_CONFIG.damping;



      if (
        this.options.autoRotate &&
        !prefersReducedMotion()
      ) {

        this.root.rotation.z +=
          VISUAL_CONFIG.autoRotateSpeed;

      }

    }



    if (
      typeof this.onBeforeRender ===
      "function"
    ) {

      this.onBeforeRender();

    }



    this.renderer.render(
      this.scene,
      this.camera
    );

  }



  /* ========================================================
     LIMPIAR GRUPOS
  ======================================================== */

  clearGroup(
    group
  ) {

    if (!group) {

      return;

    }


    while (
      group.children.length
    ) {

      const child =
        group.children[0];


      group.remove(
        child
      );


      this.disposeObject(
        child
      );

    }

  }



  disposeObject(
    object
  ) {

    object.traverse(
      child => {

        if (
          child.geometry
        ) {

          child.geometry.dispose();

        }


        if (
          child.material
        ) {

          const materials =

            Array.isArray(
              child.material
            )

              ? child.material

              : [
                  child.material
                ];


          materials.forEach(
            material => {

              if (
                material.map
              ) {

                material.map.dispose();

              }


              material.dispose();

            }
          );

        }

      }
    );

  }

}

/* ============================================================
   04. FICHAS PENTAGONALES
============================================================ */

function createPentagonGeometry(
  radius =
    VISUAL_CONFIG.tokenRadius
) {

  const shape =
    new THREE.Shape();



  for (
    let i = 0;
    i < 5;
    i++
  ) {

    const angle =

      Math.PI /
      2 +

      i *
      Math.PI *
      2 /
      5;


    const x =
      Math.cos(
        angle
      ) *
      radius;


    const y =
      Math.sin(
        angle
      ) *
      radius;



    if (
      i === 0
    ) {

      shape.moveTo(
        x,
        y
      );

    }

    else {

      shape.lineTo(
        x,
        y
      );

    }

  }



  shape.closePath();



  return new THREE.ExtrudeGeometry(

    shape,

    {

      depth:
        VISUAL_CONFIG.tokenThickness,

      bevelEnabled:
        false

    }

  );

}

function createTokenMesh(
  variableId,
  opacity =
    0.92
) {

  const geometry =
    createPentagonGeometry();



  const material =
    new THREE.MeshBasicMaterial({

      color:
        new THREE.Color(
          getVariableColor(
            variableId
          )
        ),

      transparent:
        true,

      opacity,

      side:
        THREE.DoubleSide

    });



  const token =
    new THREE.Mesh(
      geometry,
      material
    );


  token.userData.variable =
    variableId;


  return token;

}

/* ============================================================
   05. ETIQUETAS
============================================================ */

function createTextSprite(
  text,
  color =
    "#151515",
  options = {}
) {

  const {

    fontSize = 32,

    width = 720,

    height = 130,

    scaleX = 3.1,

    scaleY = 0.56,

    weight = 600

  } = options;



  const canvas =
    document.createElement(
      "canvas"
    );


  canvas.width =
    width;


  canvas.height =
    height;



  const context =
    canvas.getContext(
      "2d"
    );



  context.clearRect(
    0,
    0,
    width,
    height
  );


  context.font =
    `${weight} ${fontSize}px Arial`;


  context.fillStyle =
    color;


  context.textAlign =
    "center";


  context.textBaseline =
    "middle";


  context.fillText(
    text,
    width / 2,
    height / 2
  );



  const texture =
    new THREE.CanvasTexture(
      canvas
    );


  texture.colorSpace =
    THREE.SRGBColorSpace;


  texture.minFilter =
    THREE.LinearFilter;



  const material =
    new THREE.SpriteMaterial({

      map:
        texture,

      transparent:
        true,

      depthTest:
        false

    });



  const sprite =
    new THREE.Sprite(
      material
    );


  sprite.scale.set(
    scaleX,
    scaleY,
    1
  );


  return sprite;

}

/* ============================================================
   06. PLANO PERCEPTUAL
============================================================ */

function createPerceptualGuide() {

  const group =
    new THREE.Group();



  /* --------------------------------------------------------
     Círculos guía
  --------------------------------------------------------- */

  [
    0.25,
    0.5,
    0.75,
    1
  ]
    .forEach(
      scale => {

        const radius =
          VISUAL_CONFIG.axisRadius *
          scale;


        const curve =
          new THREE.EllipseCurve(

            0,
            0,

            radius,
            radius,

            0,

            Math.PI *
            2

          );


        const points =
          curve
            .getPoints(
              96
            )
            .map(
              point =>
                new THREE.Vector3(

                  point.x,

                  point.y,

                  0

                )
            );


        const geometry =
          new THREE.BufferGeometry()
            .setFromPoints(
              points
            );


        const material =
          new THREE.LineBasicMaterial({

            color:
              new THREE.Color(
                VISUAL_CONFIG.guide
              ),

            transparent:
              true,

            opacity:
              0.55

          });


        group.add(

          new THREE.LineLoop(
            geometry,
            material
          )

        );

      }
    );



  /* --------------------------------------------------------
     Ejes de variables
  --------------------------------------------------------- */

  getVariableList()
    .forEach(
      variableId => {

        const angle =
          THREE.MathUtils
            .degToRad(
              getVariableAngle(
                variableId
              )
            );


        const end =
          new THREE.Vector3(

            Math.cos(
              angle
            ) *
            VISUAL_CONFIG.axisRadius,

            Math.sin(
              angle
            ) *
            VISUAL_CONFIG.axisRadius,

            0

          );


        const geometry =
          new THREE.BufferGeometry()
            .setFromPoints([

              new THREE.Vector3(
                0,
                0,
                0
              ),

              end

            ]);


        const material =
          new THREE.LineBasicMaterial({

            color:
              new THREE.Color(
                getVariableColor(
                  variableId
                )
              ),

            transparent:
              true,

            opacity:
              0.26

          });


        group.add(

          new THREE.Line(
            geometry,
            material
          )

        );

      }
    );


  return group;

}

/* ============================================================
   07. ECOSISTEMA PERCEPTUAL RADIAL 2D
============================================================ */

class PerceptualScene {
  constructor(container) {
    this.container = typeof container === "string"
      ? document.getElementById(container)
      : container;

    if (!this.container) return;

    this.canvas = this.container.querySelector(".radial-visual__canvas");
    this.tooltip = this.container.querySelector(".radial-tooltip");
    this.ctx = this.canvas?.getContext("2d") || null;

    if (!this.ctx) return;

    this.cityId = "valparaiso";
    this.streetId = "general";
    this.viewMode = "combined";
    this.radialView = "field";
    this.variableFocus = null;

    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.time = 0;
    this.hoverDay = -1;

    this.viewport = {
      defaultScale: 1.15,
      scale: 1.15,
      minScale: 0.7,
      maxScale: 4,
      x: 0,
      y: 0
    };

    this.motionEnabled =
      !prefersReducedMotion();

    this.fieldLines = [];
    this.hoverLineKey = null;

    this.pointer = {
      x: -9999,
      y: -9999,
      active: false,
      dragging: false,
      startX: 0,
      startY: 0,
      startPanX: 0,
      startPanY: 0
    };

    this.bindPointer();
    this.observeResize();
    this.resize();
    this.animate();
  }


  /* ========================================================
     DATOS
  ======================================================== */

  get dates() {return TramasData.helpers.getObservationDates(this.cityId) || [];}

  get variables() {return getVariableList();}

  get profile() {
    if (this.streetId === "general") {
      return TramasData.helpers.aggregateCity(this.cityId);
    }

    return TramasData.helpers.getStreetProfile(
      this.cityId,
      this.streetId
    );
  }

  getDay(date) {
    return TramasData.helpers.getDailyProfile(
      this.cityId,
      date,
      this.streetId
    );
  }

  getCounts(day, variable) {
    if (!day) {
      return {
        positive: 0,
        negative: 0,
        total: 0
      };
    }

    const positive = this.viewMode === "negative"
      ? 0
      : Number(day.positive?.[variable] || 0);

    const negative = this.viewMode === "positive"
      ? 0
      : Number(day.negative?.[variable] || 0);

    return {
      positive,
      negative,
      total: positive + negative
    };
  }

  /* ========================================================
     ESTADO
  ======================================================== */

  setStreet(cityId, streetId = "general") {
    this.cityId = cityId;
    this.streetId = streetId || "general";
    this.hoverDay = -1;
    this.hideTooltip();
  }

  setViewMode(mode) {
    if (!["combined", "positive", "negative"].includes(mode)) return;

    this.viewMode = mode;
    this.hoverDay = -1;
    this.hideTooltip();
  }

  setRadialView(view) {
    if (!["field", "rings", "pulse"].includes(view)) return;

    this.radialView = view;
    this.hoverDay = -1;
    this.hideTooltip();
  }

  setVariableFocus(variableId = null) {this.variableFocus = variableId;}

  focusAlpha(variableId) {
    return !this.variableFocus || this.variableFocus === variableId
      ? 1
      : 0.1;
  }

  /* ========================================================
     VIEWPORT · ZOOM / PAN
  ======================================================== */

  resetViewport() {
    this.viewport.scale =
      this.viewport.defaultScale;

    this.viewport.x = 0;
    this.viewport.y = 0;

    this.hoverDay = -1;
    this.hoverLineKey = null;

    this.hideTooltip();
  }

  screenToWorld(x, y) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const scale = this.viewport.scale;

    return {
      x: cx + (x - cx - this.viewport.x) / scale,
      y: cy + (y - cy - this.viewport.y) / scale
    };
  }

  zoomAt(x, y, factor) {
    const oldScale = this.viewport.scale;

    const newScale = clamp(
      oldScale * factor,
      this.viewport.minScale,
      this.viewport.maxScale
    );

    if (newScale === oldScale) return;

    const world = this.screenToWorld(x, y);

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;

    this.viewport.scale = newScale;
    this.viewport.x = x - cx - (world.x - cx) * newScale;
    this.viewport.y = y -cy - (world.y - cy) * newScale;
  }

  applyViewportTransform() {
    const ctx = this.ctx;

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;

    ctx.translate(cx + this.viewport.x, cy + this.viewport.y);
    ctx.scale(this.viewport.scale, this.viewport.scale);
    ctx.translate(-cx,-cy);
  }

  /* ========================================================
     RESPONSIVE
  ======================================================== */

  observeResize() {
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", () => this.resize());
      return;
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
  }

  resize() {
    if (!this.canvas || !this.ctx) return;

    const rect = this.container.getBoundingClientRect();

    this.width = Math.max(rect.width, 1);
    this.height = Math.max(rect.height, 1);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0,  this.dpr, 0, 0);
  }

  /* ========================================================
     GEOMETRÍA
  ======================================================== */

  geometry() {
    return {
      cx: this.width * 0.5,
      cy: this.height * 0.53,
      maxR: Math.min(this.width, this.height) * 0.37
    };
  }

  angleForDay(index) {
    const count = Math.max(this.dates.length, 1);
    return (-Math.PI / 2 + index * (Math.PI * 2 / count));
  }

  fieldSectorGeometry(
    dayIndex,
    variableIndex
  ) {
    const dateCount =
      Math.max(
        this.dates.length,
        1
      );

    const variableCount =
      Math.max(
        this.variables.length,
        1
      );

    const step =
      Math.PI * 2 /
      dateCount;

    /*
      Cada fecha ocupa casi todo
      su sector de 60°.
    */

    const sectorWidth =
      step * 0.92;

    /*
      El sector se subdivide
      entre las cuatro variables.
    */

    const variableWidth =
      sectorWidth /
      variableCount;

    const dateAngle =
      this.angleForDay(
        dayIndex
      );

    const variableOffset =
      (
        variableIndex -
        (
          variableCount -
          1
        ) /
        2
      ) *
      variableWidth;

    return {
      step,
      sectorWidth,
      variableWidth,

      dateAngle,

      centerAngle:
        dateAngle +
        variableOffset
    };
  }

  colorAlpha(hex, alpha) {
    const value = hex.replace("#", "");
    const r = parseInt(value.slice(0, 2),  16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);

    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /* ========================================================
     FONDO
  ======================================================== */

  drawBackground() {
    const ctx = this.ctx;
    const {cx, cy, maxR} = this.geometry();

    ctx.clearRect(0, 0, this.width, this.height);

    const gradient = ctx.createRadialGradient(cx, cy, 20, cx, cy, maxR * 1.65);

    gradient.addColorStop(0, "rgba(70,95,140,.08)");
    gradient.addColorStop(0.55, "rgba(35,46,68,.025)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  /* ========================================================
     CAMPO PERCEPTUAL · FECHAS
  ======================================================== */

  drawFieldDates() {
    const ctx = this.ctx;
    const { cx, cy, maxR } = this.geometry();

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    this.dates.forEach((date, index) => {
      const angle = this.angleForDay(index);

      ctx.save();
      ctx.strokeStyle = index === this.hoverDay
        ? "rgba(255,255,255,.26)"
        : "rgba(255,255,255,.065)";
      ctx.lineWidth = index === this.hoverDay ? 1 : 0.65;

      ctx.beginPath();
      ctx.moveTo(
        cx + Math.cos(angle) * maxR * 0.2,
        cy + Math.sin(angle) * maxR * 0.2
      );
      ctx.lineTo(
        cx + Math.cos(angle) * maxR * 0.94,
        cy + Math.sin(angle) * maxR * 0.94
      );
      ctx.stroke();

      ctx.fillStyle = index === this.hoverDay
        ? "rgba(255,255,255,.82)"
        : "rgba(255,255,255,.38)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 9px Inter, sans-serif";
      ctx.fillText(
        date,
        cx + Math.cos(angle) * maxR * 1.05,
        cy + Math.sin(angle) * maxR * 1.05
      );

      ctx.restore();
    });
  }

  /* ========================================================
     PUNTOS
  ======================================================== */

  drawDotCloud(dayIndex, variable, variableIndex, baseRadius, positive, negative, spread, pointScale = 1) {
    const ctx = this.ctx;
    const { cx, cy } = this.geometry();
    const { centerAngle, variableWidth } = this.fieldSectorGeometry(dayIndex, variableIndex);

    const random = seededRandom(
      hashString([
        "field-particles",
        this.cityId,
        this.streetId,
        this.viewMode,
        dayIndex,
        variable
      ].join("-"))
    );

    const drawSet = (count, polarity) => {
      for (let index = 0; index < count; index++) {
        const isPositive = polarity === "positive";

        /* Posición estable */
        const angularPosition = (random() - 0.5) * variableWidth * 0.92;
        const radialShift = (isPositive ? 1 : -1) * spread * (0.14 + random() * 0.86);
        const radialJitter = (random() - 0.5) * spread * 0.24;

        /* Movimiento individual */
        const motionPhase = random() * Math.PI * 2;
        const motionSpeed = 0.8 + random() * 1.3;
        const radialMotion = 2.4 + random() * 4.8;
        const angularMotion = 0.006 + random() * 0.012;

        const motionTime = this.motionEnabled
          ? this.time * motionSpeed + motionPhase
          : motionPhase;

        const localAngle = centerAngle + angularPosition +
          Math.sin(motionTime) * angularMotion;

        const radius = baseRadius + radialShift + radialJitter +
          Math.cos(motionTime * 0.85) * radialMotion;

        const x = cx + Math.cos(localAngle) * radius;
        const y = cy + Math.sin(localAngle) * radius;
        const color = getVariableColor(variable);

        ctx.save();
        ctx.globalAlpha = (
          isPositive
            ? 0.68 + random() * 0.28
            : 0.3 + random() * 0.34
        ) * this.focusAlpha(variable);

        ctx.fillStyle = color;
        ctx.shadowColor = this.colorAlpha(color, isPositive ? 0.45 : 0.16);
        ctx.shadowBlur = isPositive ? 5 : 2;

        const sizePulse = this.motionEnabled
          ? 1 + Math.sin(motionTime * 1.35) * 0.12
          : 1;

        ctx.beginPath();
        ctx.arc(
          x,
          y,
          (isPositive ? 1.15 : 1) * pointScale * (0.75 + random() * 1.05) * sizePulse,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }
    };

    if (this.viewMode !== "negative") {
      drawSet(positive, "positive");
    }

    if (this.viewMode !== "positive") {
      drawSet(negative, "negative");
    }
  }

  /* ========================================================
     01 · CAMPO PERCEPTUAL
  ======================================================== */

  drawField() {
    const ctx = this.ctx;
    const { cx, cy, maxR } = this.geometry();
    this.fieldLines = [];

    /* ========================================================
      ANILLOS GUÍA
    ======================================================== */

    for (let index = 1; index <= 7; index++) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,.045)";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * (0.2 + index * 0.105), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    /* ========================================================
      VARIABLES POR FECHA
    ======================================================== */

    this.variables.forEach((variable, variableIndex) => {
      this.dates.forEach((date, dayIndex) => {
        const day = this.getDay(date);
        if (!day) return;

        const counts = this.getCounts(day, variable);
        if (!counts.total) return;

        const { centerAngle } = this.fieldSectorGeometry(dayIndex, variableIndex);
        const balance = counts.positive - counts.negative;
        const strength = Math.min(1, counts.total / 40);

        /* Cada variable conserva un estrato radial */
        const base = maxR * (0.285 + variableIndex * 0.12);
        const radius = base + balance * 1.35;
        const x = cx + Math.cos(centerAngle) * radius;
        const y = cy + Math.sin(centerAngle) * radius;
        const color = getVariableColor(variable);

        /* ==================================================
          NÚCLEO / RESPLANDOR
        ================================================== */

        const gradient = ctx.createRadialGradient(
          x, y, 0,
          x, y, 22 + strength * 46
        );

        gradient.addColorStop(0, this.colorAlpha(color, 0.18 + strength * 0.15));
        gradient.addColorStop(1, this.colorAlpha(color, 0));

        ctx.save();
        ctx.globalAlpha = this.focusAlpha(variable);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, 22 + strength * 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        /* ==================================================
          LÍNEA / TRAYECTORIA
        ================================================== */

        const controlRadius = radius * 0.53;
        const curveDirection = variableIndex < (this.variables.length / 2) ? -1 : 1;
        const controlAngle = centerAngle + curveDirection * 0.12;
        const controlX = cx + Math.cos(controlAngle) * controlRadius;
        const controlY = cy + Math.sin(controlAngle) * controlRadius;
        const lineKey = `${date}-${variable}`;
        const hovered = this.hoverLineKey === lineKey;

        this.fieldLines.push({
          key: lineKey,
          date,
          variable,
          positive: counts.positive,
          negative: counts.negative,
          total: counts.total,
          balance,
          strength,
          x0: cx,
          y0: cy,
          cx: controlX,
          cy: controlY,
          x1: x,
          y1: y
        });

        ctx.save();
        ctx.globalAlpha = (
          hovered ? 0.95 : 0.24 + strength * 0.22
        ) * this.focusAlpha(variable);

        ctx.strokeStyle = color;
        ctx.lineWidth = hovered ? 3.1 : 1.15 + strength * 1.35;
        ctx.shadowColor = this.colorAlpha(color, hovered ? 0.72 : 0.32);
        ctx.shadowBlur = hovered ? 14 : 5;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(controlX, controlY, x, y);
        ctx.stroke();
        ctx.restore();

        /* ==================================================
          PUNTO TERMINAL
        ================================================== */

        ctx.save();
        ctx.globalAlpha = (hovered ? 1 : 0.62) * this.focusAlpha(variable);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, hovered ? 4 : 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        /* ==================================================
          PARTÍCULAS
        ================================================== */

        this.drawDotCloud(
          dayIndex,
          variable,
          variableIndex,
          base,
          counts.positive,
          counts.negative,
          Math.max(23, maxR * 0.075),
          1
        );
      });
    });
  }

  /* ========================================================
     02 · SECUENCIA TEMPORAL
  ======================================================== */

  drawSequenceTemporal() {
    const ctx = this.ctx;
    const { cx, cy, maxR } = this.geometry();

    const dateRadii = this.dates.map((_, index) =>
      maxR * (0.29 + index * 0.09)
    );

    this.dates.forEach((date, dayIndex) => {
      const day = this.getDay(date);
      if (!day) return;

      const radius = dateRadii[dayIndex];

      ctx.save();
      ctx.strokeStyle = dayIndex === this.hoverDay
        ? "rgba(255,255,255,.22)"
        : "rgba(255,255,255,.07)";
      ctx.lineWidth = dayIndex === this.hoverDay ? 1 : 0.7;

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = dayIndex === this.hoverDay
        ? "rgba(255,255,255,.8)"
        : "rgba(255,255,255,.34)";
      ctx.font = "600 8px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(date, cx + radius + 7, cy + 3);
      ctx.restore();

      this.variables.forEach((variable, variableIndex) => {
        const counts = this.getCounts(day, variable);
        if (!counts.total) return;

        const color = getVariableColor(variable);
        const centerAngle = -Math.PI / 2 + variableIndex * Math.PI / 2;
        const sectorWidth = Math.PI * 0.42;
        const balance = counts.positive - counts.negative;
        const deformation = clamp(balance * 1.45, -34, 34);
        const samples = 28;

        ctx.save();
        ctx.globalAlpha = (
          0.3 + Math.min(counts.total / 30, 1) * 0.35
        ) * this.focusAlpha(variable);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1 + Math.min(counts.total / 35, 1) * 1.1;
        ctx.beginPath();

        for (let sample = 0; sample <= samples; sample++) {
          const progress = sample / samples;
          const angle = centerAngle - sectorWidth / 2 + progress * sectorWidth;
          const envelope = Math.sin(progress * Math.PI);

          const wave = this.motionEnabled
            ? Math.sin(
                this.time * 0.9 +
                dayIndex * 0.8 +
                variableIndex * 0.9 +
                progress * Math.PI * 2
              ) * (1.5 + Math.abs(deformation) * 0.05) * envelope
            : 0;

          const currentRadius = radius + deformation * envelope + wave;

          const x = cx + Math.cos(angle) * currentRadius;
          const y = cy + Math.sin(angle) * currentRadius;

          if (sample === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.stroke();
        ctx.restore();

        const random = seededRandom(
          hashString([
            "sequence",
            this.cityId,
            this.streetId,
            date,
            variable,
            this.viewMode
          ].join("-"))
        );

        const drawDots = (count, polarity) => {
          for (let index = 0; index < count; index++) {
            const baseProgress = random();
            const phase = random() * Math.PI * 2;
            const speed = 0.65 + random() * 1.1;
            const angularMotion = 0.006 + random() * 0.018;
            const radialMotion = 1.8 + random() * 5;

            const motionTime = this.motionEnabled
              ? this.time * speed + phase
              : phase;

            const progress = clamp(
              baseProgress + Math.sin(motionTime) * angularMotion,
              0.015,
              0.985
            );

            const angle = centerAngle - sectorWidth / 2 + progress * sectorWidth;
            const envelope = Math.sin(progress * Math.PI);
            const direction = polarity === "positive" ? 1 : -1;
            const baseOffset = direction * (5 + random() * 20) * envelope;
            const animatedOffset = Math.cos(motionTime * 1.15) * radialMotion * envelope;
            const currentRadius = radius + baseOffset + animatedOffset;

            const sizePulse = this.motionEnabled
              ? 1 + Math.sin(motionTime * 1.4) * 0.13
              : 1;

            ctx.save();
            ctx.globalAlpha = (polarity === "positive" ? 0.7 : 0.32) * this.focusAlpha(variable);
            ctx.fillStyle = color;
            ctx.shadowColor = this.colorAlpha(color, polarity === "positive" ? 0.42 : 0.16);
            ctx.shadowBlur = polarity === "positive" ? 4 : 1.5;

            ctx.beginPath();
            ctx.arc(
              cx + Math.cos(angle) * currentRadius,
              cy + Math.sin(angle) * currentRadius,
              (polarity === "positive" ? 1.35 : 1) * sizePulse,
              0,
              Math.PI * 2
            );

            ctx.fill();
            ctx.restore();
          }
        };

        if (this.viewMode !== "negative") {
          drawDots(counts.positive, "positive");
        }

        if (this.viewMode !== "positive") {
          drawDots(counts.negative, "negative");
        }
      });
    });
  }

  /* ========================================================
     03 · RELACIONES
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

    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.09)";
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
        ? "#ffffff"
        : "rgba(255,255,255,.45)";

      ctx.beginPath();
      ctx.arc(x, y, index === this.hoverDay ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,.045)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        cx + Math.cos(angle) * maxR * 0.9,
        cy + Math.sin(angle) * maxR * 0.9
      );
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,.34)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 8px Inter, sans-serif";
      ctx.fillText(
        date,
        cx + Math.cos(angle) * innerRadius * 0.72,
        cy + Math.sin(angle) * innerRadius * 0.72
      );
      ctx.restore();
    });

    this.variables.forEach((variable, variableIndex) => {
      const amplitudes = this.dates.map(date =>
        this.relationAmplitude(this.getDay(date), variable)
      );

      const baseRadius = maxR * (0.5 + variableIndex * 0.065);
      const color = getVariableColor(variable);
      const samples = 180;

      ctx.save();
      ctx.globalAlpha = 0.8 * this.focusAlpha(variable);
      ctx.strokeStyle = color;
      ctx.lineWidth = this.variableFocus === variable ? 2.4 : 1.45;
      ctx.shadowColor = this.colorAlpha(color, 0.35);
      ctx.shadowBlur = this.variableFocus === variable ? 12 : 5;
      ctx.beginPath();

      for (let sample = 0; sample <= samples; sample++) {
        const progress = sample / samples;
        const angle = -Math.PI / 2 + progress * Math.PI * 2;
        const position = progress * dateCount;
        const amplitude = this.interpolateCyclic(amplitudes, position);

        const wave = this.motionEnabled
          ? Math.sin(
              this.time * (0.55 + variableIndex * 0.08) +
              progress * Math.PI * 6 +
              variableIndex * 1.7
            ) * (2.2 + Math.abs(amplitude) * 0.07)
          : 0;

        const breathing = this.motionEnabled
          ? Math.sin(this.time * 0.45 + variableIndex * 1.4) * 1.5
          : 0;

        const radius = baseRadius + amplitude + wave + breathing;

        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;

        if (sample === 0) {ctx.moveTo(x, y);}
        else {ctx.lineTo(x, y);}
      }

      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      this.dates.forEach((date, dayIndex) => {
        const day = this.getDay(date);
        const counts = this.getCounts(day, variable);
        if (!counts.total) return;

        const nodeSeed = hashString(["relation-node", date, variable].join("-"));
        const phase = (nodeSeed % 1000) / 1000 * Math.PI * 2;

        const motionTime = this.motionEnabled ? this.time * (0.65 + variableIndex * 0.08) + phase : phase;

        const angle = this.angleForDay(dayIndex) + Math.sin(motionTime) * 0.009;
        const radius = baseRadius + amplitudes[dayIndex] + Math.cos(motionTime * 1.15) * 3.5;

        ctx.save();
        ctx.globalAlpha = this.focusAlpha(variable);
        ctx.fillStyle = color;
        ctx.shadowColor = this.colorAlpha(color, 0.5);
        ctx.shadowBlur = 6;

        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(angle) * radius,
          cy + Math.sin(angle) * radius,
          (1.8 + Math.min(Math.sqrt(counts.total) * 0.28, 3.2)) *
          (this.motionEnabled ? 1 + Math.sin(motionTime * 1.7) * 0.12 : 1),
          0, Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      });
    });
  }

  /* ========================================================
     CENTRO
  ======================================================== */

  drawCenter() {
    const ctx = this.ctx;
    const { cx, cy, maxR } = this.geometry();
    const profile = this.profile;
    const city = TramasData.helpers.getCity(this.cityId);
    const total = profile?.total || 0;
    const positive = profile?.positiveTotal || 0;
    const negative = profile?.negativeTotal || 0;
    const name = this.streetId === "general"
      ? city?.name || "Ciudad"
      : profile?.name || "Sin datos";

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.2);
    glow.addColorStop(0, "rgba(255,255,255,.055)");
    glow.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,.86)";
    ctx.font = `600 ${this.streetId === "general" ? 14 : 17}px Inter, sans-serif`;
    ctx.fillText(name.toUpperCase(), cx, cy - 4);

    ctx.fillStyle = "rgba(255,255,255,.3)";
    ctx.font = "9px Inter, sans-serif";
    ctx.fillText(
      `${total} fichas · ${positive} + / ${negative} −`,
      cx,
      cy + 14
    );

    ctx.restore();
  }

  /* ========================================================
     SIN DATOS
  ======================================================== */

  drawEmptyState() {
    const { cx, cy } = this.geometry();

    this.ctx.save();
    this.ctx.textAlign = "center";
    this.ctx.fillStyle = "rgba(255,255,255,.65)";
    this.ctx.font = "500 16px Inter, sans-serif";
    this.ctx.fillText("Datos pendientes", cx, cy);

    this.ctx.fillStyle = "rgba(255,255,255,.3)";
    this.ctx.font = "10px Inter, sans-serif";
    this.ctx.fillText(
      "Este territorio todavía no posee registros.",
      cx,
      cy + 22
    );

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

    const t = clamp(
      ((px - ax) * dx + (py - ay) * dy) / lengthSquared,
      0,
      1
    );

    const x = ax + t * dx;
    const y = ay + t * dy;

    return Math.hypot(px - x, py - y);
  }

  findHoveredFieldLine(x, y) {
    if (this.radialView !== "field") return null;

    const threshold = 10 / this.viewport.scale;
    let closest = null;
    let closestDistance = Infinity;

    this.fieldLines.forEach(line => {
      let previous = this.quadraticPoint(line, 0);

      for (let index = 1; index <= 24; index++) {
        const current = this.quadraticPoint(line, index / 24);

        const distance = this.distanceToSegment(
          x, y,
          previous.x, previous.y,
          current.x, current.y
        );

        if (distance < closestDistance) {
          closestDistance = distance;
          closest = line;
        }

        previous = current;
      }
    });

    return closestDistance <= threshold ? closest : null;
  }

  showFieldLineTooltip(line) {
    if (!this.tooltip || !line) return;

    const info = getVariableInfo(line.variable);
    const balance = line.balance > 0 ? `+${line.balance}` : String(line.balance);

    this.tooltip.style.display = "block";
    this.tooltip.style.left = `${Math.min(this.pointer.x + 14, this.width - 270)}px`;
    this.tooltip.style.top = `${Math.min(this.pointer.y + 14, this.height - 150)}px`;

    this.tooltip.innerHTML = `
      <strong>
        ${line.date} · ${info?.label || line.variable}
      </strong>

      <span>
        ${line.total} fichas ·
        ${line.positive} positivas ·
        ${line.negative} negativas ·
        balance ${balance}
      </span>

      <span>
        Color = variable ·
        dirección = jornada ·
        extensión radial = balance ·
        grosor = cantidad registrada.
      </span>
    `;
  }

  /* ========================================================
     POINTER / HAND TOOL
  ======================================================== */

  bindPointer() {
    this.canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;

      event.preventDefault();
      this.pointer.dragging = true;
      this.pointer.startX = event.clientX;
      this.pointer.startY = event.clientY;
      this.pointer.startPanX = this.viewport.x;
      this.pointer.startPanY = this.viewport.y;

      this.canvas.setPointerCapture?.(event.pointerId);
      this.hideTooltip();
    });

    this.canvas.addEventListener("pointermove", event => {
      const rect = this.canvas.getBoundingClientRect();

      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
      this.pointer.active = true;

      if (this.pointer.dragging) {
        this.viewport.x = this.pointer.startPanX + (event.clientX - this.pointer.startX);
        this.viewport.y = this.pointer.startPanY + (event.clientY - this.pointer.startY);
        this.hoverDay = -1;
        this.hoverLineKey = null;
        this.hideTooltip();
        return;
      }

      this.updateHover();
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
      if (!this.pointer.dragging) {
        this.pointer.active = false;
        this.hoverDay = -1;
        this.hoverLineKey = null;
        this.hideTooltip();
      }
    });

    this.canvas.addEventListener("wheel", event => {
      event.preventDefault();

      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const factor = Math.exp(-event.deltaY * 0.0012);

      this.zoomAt(x, y, factor);
      this.hoverDay = -1;
      this.hideTooltip();
    }, { passive: false });

    this.canvas.addEventListener("dblclick", event => {
      event.preventDefault();
      this.resetViewport();
    });
  }

  /* ========================================================
     TOOLTIP
  ======================================================== */

  hideTooltip() {
    if (!this.tooltip) return;
    this.tooltip.style.display = "none";
  }

  updateHover() {
    if (!this.pointer.active || !this.tooltip || !this.dates.length) {
      this.hoverDay = -1;
      this.hideTooltip();
      return;
    }

    const world = this.screenToWorld(this.pointer.x, this.pointer.y);
    const { cx, cy, maxR } = this.geometry();

    /* Primero comprobamos si el cursor está sobre
      una trayectoria del Campo. */

    if (this.radialView === "field") {
      const hoveredLine = this.findHoveredFieldLine(world.x, world.y);

      if (hoveredLine) {
        this.hoverLineKey = hoveredLine.key;
        this.hoverDay = this.dates.indexOf(hoveredLine.date);
        this.showFieldLineTooltip(hoveredLine);
        return;
      }
    }

    this.hoverLineKey = null;

    const dx = world.x - cx;
    const dy = world.y - cy;
    const radius = Math.hypot(dx, dy);
    let dayIndex = -1;

    if (this.radialView === "rings") {
      const radii = this.dates.map((_, index) =>
        maxR * (0.29 + index * 0.09)
      );

      let distance = Infinity;

      radii.forEach((candidate, index) => {
        const current = Math.abs(radius - candidate);

        if (current < distance) {
          distance = current;
          dayIndex = index;
        }
      });

      if (distance > maxR * 0.075) {
        dayIndex = -1;
      }
    } else {
      if (radius < maxR * 0.15 || radius > maxR * 1.12) {
        dayIndex = -1;
      } else {
        let angle = Math.atan2(dy, dx) + Math.PI / 2;

        if (angle < 0) {
          angle += Math.PI * 2;
        }

        const step = Math.PI * 2 / this.dates.length;
        dayIndex = Math.round(angle / step) % this.dates.length;
      }
    }

    if (dayIndex < 0) {
      this.hoverDay = -1;
      this.hideTooltip();
      return;
    }

    this.hoverDay = dayIndex;

    const date = this.dates[dayIndex];
    const day = this.getDay(date);

    if (!day) {
      this.hideTooltip();
      return;
    }

    const city = TramasData.helpers.getCity(this.cityId);
    const profile = this.profile;
    const name = this.streetId === "general"
      ? city?.name || "Ciudad"
      : profile?.name || "";

    const variableText = this.variables
      .map(variable => {
        const info = getVariableInfo(variable);
        const counts = this.getCounts(day, variable);
        return `${info?.label || variable}: ${counts.total}`;
      })
      .join(" · ");

    this.tooltip.style.display = "block";
    this.tooltip.style.left = `${Math.min(this.pointer.x + 14, this.width - 250)}px`;
    this.tooltip.style.top = `${Math.min(this.pointer.y + 14, this.height - 130)}px`;

    this.tooltip.innerHTML = `
      <strong>${date} · ${name}</strong>
      <span>${day.total} fichas · ${day.positiveTotal} positivas · ${day.negativeTotal} negativas</span>
      <span>${variableText}</span>
    `;
  }

  /* ========================================================
     RENDER
  ======================================================== */

  render() {
    this.drawBackground();
    this.ctx.save();
    this.applyViewportTransform();

    if (!this.dates.length || !this.profile) {
      this.drawEmptyState();
      this.ctx.restore();
      return;
    }

    if (this.radialView === "field") {
      this.drawFieldDates();
      this.drawField();
    }

    if (this.radialView === "rings") {
      this.drawSequenceTemporal();
    }

    if (this.radialView === "pulse") {
      this.drawRelations();
    }

    this.drawCenter();
    this.ctx.restore();
  }

  animate() {
    this.animationFrame = requestAnimationFrame(() => this.animate());
    this.time += 0.01;
    this.render();
  }

}

/* ============================================================
   08. HERO GENERATIVO
============================================================ */

class HeroScene extends BaseScene {
  constructor(container) {
    super(
      container,
      VISUAL_CONFIG.cameras.hero,
      {
        interactive: false,
        autoRotate: false,
        transparent: true
      }
    );

    if (!this.container) return;

    this.root.rotation.x = -0.25;
    this.root.rotation.y = 0.3;
    this.build();
  }

  build() {
    const guide = createPerceptualGuide();
    guide.scale.setScalar(0.92);
    this.root.add(guide);

    getVariableList().forEach((variableId, variableIndex) => {
      const random = seededRandom(hashString(`hero-${variableId}`));
      const angle = THREE.MathUtils.degToRad(getVariableAngle(variableId));

      for (let i = 0; i < 9; i++) {
        const token = createTokenMesh(variableId, 0.82);
        const distance = 0.7 + i * 0.27 + (random() - 0.5) * 0.18;

        token.position.set(
          Math.cos(angle) * distance + (random() - 0.5) * 0.45,
          Math.sin(angle) * distance + (random() - 0.5) * 0.45,
          (variableIndex % 2 === 0 ? 1 : -1) * (0.65 + random() * 1.1)
        );

        token.rotation.set(
          random() * 0.8,
          random() * 0.8,
          random() * Math.PI * 2
        );

        this.root.add(token);
      }
    });
  }

  onBeforeRender() {
    if (prefersReducedMotion()) return;

    this.root.rotation.z += VISUAL_CONFIG.heroRotateSpeed;
    this.root.rotation.y += VISUAL_CONFIG.heroRotateSpeed * 0.34;
  }
}


/* ============================================================
   09. CONTROL GENERAL
============================================================ */

const TramasVisualization = {
  hero: null,
  perceptual: null,

  initialize() {
    if (!window.TramasData) {
      console.error("TramasData no está disponible.");
      return;
    }

    const hero = document.getElementById("hero-visual");
    const perceptual = document.getElementById("perceptual-scene");

    /* Hero */
    if (hero && typeof THREE !== "undefined") {this.hero = new HeroScene(hero);}

    /* Ecosistema perceptual */
    if (perceptual) {

      this.perceptual = new PerceptualScene(perceptual);

      const firstCity = Object.keys(TramasData.DATA).find(cityId =>TramasData.helpers.hasCityData?.(cityId));

      if (firstCity) {this.perceptual.setStreet(firstCity, "general");}

      this.perceptual.setRadialView("field");

    }
  },

  /* ========================================================
     API
  ======================================================== */

  setStreet(cityId, streetId) {this.perceptual?.setStreet(cityId, streetId);},
  setView(mode) {this.perceptual?.setViewMode(mode);},
  setRadialView(view) {this.perceptual?.setRadialView(view);},
  setVariableFocus(variableId = null) {this.perceptual?.setVariableFocus(variableId);},
  resetViewport() {this.perceptual?.resetViewport();}

};

/* ============================================================
   10. EXPONER GLOBALMENTE
============================================================ */

window.TramasVisualization = TramasVisualization;

/* ============================================================
   11. AUTO-INICIALIZACIÓN
============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  TramasVisualization.initialize();
});