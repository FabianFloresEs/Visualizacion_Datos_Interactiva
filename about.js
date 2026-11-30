
/* Tramas Perceptuales · lectura documental y consulta de registros.
   La página reutiliza los datos y el motor interpretativo sin iniciar el Canvas. */

(() => {
  'use strict';

  const { DATA, VARIABLES, VARIABLE_ORDER: ids, DAILY_DATA, helpers: h } = window.TramasData;
  const names = { valparaiso: 'Barrio Puerto (Valparaíso)', buenosAires: 'Monserrat (Buenos Aires)' };
  const months = { '10': 'octubre', '11': 'noviembre' };
  const number = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
  const fmt = n => number.format(n);
  const percentage = (n, d) => d ? `${fmt(n / d * 100)} %` : 'Sin registros';
  const cityIds = Object.keys(DATA);
  const total = h.aggregateAllCities();
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function exploration({ city = 'all', street = 'general', variable, mode = 'sintesis', scale = 'comun' } = {}) {
    const params = new URLSearchParams({ modo: mode, territorio: city, recorrido: street, escala: scale });

    if (variable) params.set('variables', variable);
    return `index.html?${esc(params.toString())}`;
  }

  const link = (url, label) => `<a class="about-inline-link" href="${url}">${esc(label)} <span aria-hidden="true">↗</span></a>`;

  function formatDate(d) {
    const [day, month] = d.split('/');
    return `${Number(day)} de ${months[month] || month}`;
  }

  function makeTerritories() {
    $('territory-cards').innerHTML = cityIds.map((id, i) => {
      const city = DATA[id];
      const profile = h.aggregateCity(id);
      const dates = h.getObservationDates(id);
      const neighborhood = id === 'valparaiso' ? 'Barrio Puerto' : 'Monserrat';

      return (
        `<article class="about-territory" style="--territory:var(--about-${i === 0 ? 'blue' : 'green'})">` +
          `<div class="about-territory__top">` +
            `<div><h3>${esc(neighborhood)}</h3><small>${esc(city.name)} · ${esc(city.country)}</small></div>` +
            `<div><strong>${fmt(profile.total)}</strong><br><small>fichas</small></div>` +
          `</div>` +
          `<p class="about-territory__meta">${dates.length} jornadas · ${formatDate(dates[0])} – ${formatDate(dates.at(-1))} de 2026<br>${profile.positiveTotal} positivas · ${profile.negativeTotal} negativas</p>` +
          `<p class="about-territory__streets"><strong>Recorridos</strong><br>${Object.values(city.streets).map(s => esc(s.name)).join(' · ')}</p>` +
          `${link(exploration({ city: id, mode: 'relaciones', scale: 'relativa' }), 'Explorar este territorio')}` +
        `</article>`
      );
    }).join('');
  }

  function makeVariables() {
    $('variable-cards').innerHTML = ids.map(id => {
      const v = VARIABLES[id];

      return (
        `<article class="about-variable" style="--variable:var(--${id})">` +
          `<h3><span class="about-variable__dot" aria-hidden="true"></span>${esc(v.label)}</h3>` +
          `<p>${esc(v.description)}</p>` +
        `</article>`
      );
    }).join('');
  }

  function makeFindings() {
    const target = $('general-insight');

    if (target) {
      const summary = 'Caminar no equivale a sentirse seguro. En ambos sectores la transitabilidad tiende a ser favorable, mientras la seguridad se inclina a la evitación. ';
      const emphasis = 'El recorrido se entiende como una negociación entre condiciones de paso y percepciones del entorno.';
      const bold = document.createElement('strong');

      bold.textContent = emphasis;
      target.replaceChildren(summary, bold);
    }

    const items = [
      {
        id: 'seguridad',
        title: 'Una tensión compartida',
        sides: ['negative', 'negative'],
        text: 'La inseguridad predomina en las fichas de seguridad de ambos sectores, aunque otras dimensiones del recorrido reciben valoraciones favorables.'
      },
      {
        id: 'transitabilidad',
        title: 'La posibilidad de paso',
        sides: ['positive', 'positive'],
        text: 'La facilidad de desplazamiento presenta balances favorables en ambos territorios. Poder caminar no implica necesariamente sentirse protegido.'
      },
      {
        id: 'actividad',
        title: 'Una lectura que cambia',
        sides: ['positive', 'negative'],
        text: 'La actividad urbana se valora de forma favorable en Barrio Puerto y desfavorable en Monserrat, dentro de las campañas observadas.'
      }
    ];

    $('finding-cards').innerHTML = items.map(item => {
      const values = cityIds.map((city, i) => {
        const v = h.aggregateCity(city).variables[item.id];
        const side = item.sides[i];

        return (
          `<div class="about-finding-value">` +
            `<strong>${percentage(v[side], v.total)}</strong>` +
            `<span>${esc(DATA[city].name)} · ${v[side]}/${v.total} fichas ${side === 'positive' ? 'positivas' : 'negativas'}</span>` +
          `</div>`
        );
      }).join('');

      return (
        `<article style="--finding:var(--${item.id})">` +
          `<span class="about-finding-kicker">${esc(VARIABLES[item.id].label)}</span>` +
          `<h3>${esc(item.title)}</h3>` +
          `<div class="about-finding-values">${values}</div>` +
          `<p>${esc(item.text)}</p>` +
          `${link(exploration({ variable: item.id }), 'Explorar este hallazgo')}` +
        `</article>`
      );
    }).join('');
  }

  const territorySelect = $('table-territory');
  const groupSelect = $('table-group');

  function makeTable() {
    const city = territorySelect.value;
    const group = groupSelect.value;
    const cities = city === 'all' ? cityIds : [city];
    const profile = h.aggregateCity(city);
    let rows;

    if (group === 'street') {
      rows = cities.flatMap(id => h.getStreets(id).map(s => {
        const p = h.getStreetProfile(id, s.id);

        return {
          label: `${s.name}${city === 'all' ? ` · ${DATA[id].name}` : ''}`,
          positive: p.positiveTotal,
          negative: p.negativeTotal
        };
      }));
    } else if (group === 'day') {
      rows = cities.flatMap(id => h.getObservationDates(id).map(date => {
        const p = h.getDailyProfile(id, date);

        return {
          label: `${date}/2026${city === 'all' ? ` · ${DATA[id].name}` : ''}`,
          positive: p.positiveTotal,
          negative: p.negativeTotal
        };
      }));
    } else {
      rows = ids.map(id => ({
        label: VARIABLES[id].label,
        positive: profile.positive[id],
        negative: profile.negative[id],
        variable: id
      }));
    }

    $('group-heading').textContent = ({ variable: 'Variable', street: 'Calle', day: 'Jornada' })[group];
    $('table-context').textContent = `${city === 'all' ? 'Acumulado de ambos territorios' : names[city]} · ${fmt(profile.total)} fichas`;

    const row = (r, footer = false) =>
      `<tr><th scope="row">${r.variable ? `<span class="about-table-dot" style="--variable:var(--${r.variable})" aria-hidden="true"></span>` : ''}${esc(r.label)}</th><td>${fmt(r.positive)}</td><td>${fmt(r.negative)}</td><td>${fmt(r.positive + r.negative)}</td></tr>`;

    $('data-table').tBodies[0].innerHTML = rows.map(r => row(r)).join('');
    $('data-table').tFoot.innerHTML = row({ label: 'Total', positive: profile.positiveTotal, negative: profile.negativeTotal }, true);
  }

  function downloadData() {
    const quote = v => `"${String(v).replaceAll('"', '""')}"`;
    const rows = [['Ciudad', 'Sector estudiado', 'Fecha', 'Calle', 'Variable', 'Polaridad', 'Fichas']];

    for (const city of cityIds) {
      for (const date of h.getObservationDates(city)) {
        for (const [street, record] of Object.entries(DAILY_DATA[city][date])) {
          for (const variable of ids) {
            for (const side of ['positive', 'negative']) {
              rows.push([
                DATA[city].name,
                city === 'valparaiso' ? 'Barrio Puerto' : 'Monserrat',
                `${date}/2026`,
                DATA[city].streets[street].name,
                VARIABLES[variable].label,
                side === 'positive' ? 'Preferencia' : 'Evitación',
                record[side][variable]
              ]);
            }
          }
        }
      }
    }

    const file = new Blob([
      '\ufeff',
      rows.map(r => r.map(quote).join(';')).join('\r\n')
    ], { type: 'text/csv;charset=utf-8;' });

    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tramas-perceptuales-registros-2026.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const theme = $('about-theme');

  theme.addEventListener('click', () => {
    const dark = document.body.classList.toggle('theme-dark');
    theme.setAttribute('aria-pressed', String(dark));
    theme.setAttribute('aria-label', dark ? 'Modo claro' : 'Modo oscuro');
    theme.title = dark ? 'Modo claro' : 'Modo oscuro';
    theme.querySelector('span').textContent = dark ? 'Modo claro' : 'Modo oscuro';
    theme.querySelector('svg').innerHTML = dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'
      : '<path d="M20.7 14a9 9 0 0 1-10.8-10.7A9 9 0 1 0 20.7 14Z"/>';
  });

  document.querySelector('[data-total="records"]').textContent = fmt(total.total);
  document.querySelector('[data-total="streets"]').textContent = fmt(total.streetCount);
  document.querySelector('[data-total="days"]').textContent = fmt(h.getObservationDates('all').length);
  document.querySelector('[data-total="cities"]').textContent = fmt(total.cityCount);

  makeTerritories();
  makeVariables();
  makeFindings();
  makeTable();

  territorySelect.addEventListener('change', makeTable);
  groupSelect.addEventListener('change', makeTable);
  $('download-data').addEventListener('click', downloadData);
})();
