// Ángel Sánchez García — Portfolio
// Menú móvil y año dinámico. Todo el contenido es visible sin JavaScript;
// este script solo añade comportamiento, nunca oculta contenido.

document.addEventListener('DOMContentLoaded', () => {
  // Año en el footer
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Menú móvil
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
});

// Nombre accesible de los botones con icono, en el idioma de la página
const labelIcon = (button) => {
  const name = button.dataset.icon;
  const label = (document.documentElement.lang === 'es' && window.ES[name]) || name;
  button.setAttribute('aria-label', label);
  button.title = label;
};

// Sistemas: se elige uno en la lista y su diagrama se reproduce al lado.
// Los tiempos de data-in, data-draw, data-grow, data-move, data-flow y data-stream se
// expresan en pasos: "1 1.5" empieza al entrar en el segundo paso.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('projects');
  if (!root) return;

  const STEP_MS = 1400;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const canAnimate = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (v) => v * v * (3 - 2 * v);

  const effects = {
    in: (el, p) => {
      el.style.opacity = p;
      el.style.translate = `0 ${(1 - p) * 10}px`;
    },
    draw: (el, p) => {
      el.style.strokeDashoffset = 1 - p;
      el.style.visibility = p > 0 ? 'visible' : 'hidden';
    },
    grow: (el, p, [axis]) => {
      el.style.transform = axis === 'y' ? `scaleY(${p})` : `scaleX(${p})`;
    },
    move: (el, p, [x, y]) => {
      el.setAttribute('transform', `translate(${x * p} ${y * p})`);
    },
    // Señal en directo: se desplaza un periodo y vuelve a empezar
    stream: (el, _p, [period]) => {
      el.setAttribute('transform', `translate(${-((clock / 30) % period)} 0)`);
    },
    flow: (el, p, _args, path) => {
      el.style.opacity = p > 0 && p < 1 ? 1 : 0;
      const point = path.shape.getPointAtLength(path.length * p);
      el.setAttribute('transform', `translate(${point.x} ${point.y})`);
    },
  };

  const makeButton = (label, onClick) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  };

  const ICONS = {
    Pause: 'M4 2h3v12H4zM9 2h3v12H9z',
    Play: 'M4 2l10 6-10 6z',
    Replay: 'M8 2.500V0L4 3.500 8 7V4.500a4 4 0 1 1-4 4H2a6 6 0 1 0 6-6z',
    'Previous system': 'M10 3L5 8l5 5',
    'Next system': 'M6 3l5 5-5 5',
  };
  const setIcon = (button, name) => {
    button.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
    button.dataset.icon = name;
    labelIcon(button);
  };

  const createView = (el) => {
    const items = [];
    Object.keys(effects).forEach((type) => {
      el.querySelectorAll(`[data-${type}]`).forEach((target) => {
        const [start, end, ...args] = target.dataset[type].split(' ');
        let path = null;
        if (type === 'flow') {
          const shape = document.createElementNS(SVG_NS, 'path');
          shape.setAttribute('d', target.dataset.path);
          path = { shape, length: shape.getTotalLength() };
        }
        items.push({ type, el: target, start: Number(start), end: Number(end), args, path });
      });
    });
    return { el, items, steps: [...el.querySelectorAll('.system-steps li')], figure: el.querySelector('.system-figure') };
  };

  const tabs = [...root.querySelectorAll('.systems-nav a')];
  const systems = tabs.map((tab) => {
    const panel = document.getElementById(tab.hash.slice(1));
    return { tab, panel, views: [...panel.querySelectorAll('.system-view')].map(createView), viewButtons: [], playButton: null };
  });

  const list = root.querySelector('.systems-nav');
  let current = null; // sistema elegido
  let view = null; // diagrama que se muestra
  let time = 0; // posición, en pasos
  let clock = 0; // milisegundos en marcha; mueve los datos que circulan
  let paused = false;
  let inView = false;
  let frame = 0;
  let lastFrame = 0;

  const render = () => {
    view.items.forEach(({ type, el, start, end, args, path }, i) => {
      if (type === 'flow' && time >= end) {
        // Conexión terminada: los datos siguen circulando, con una pausa.
        const travel = Math.max(450, path.length * 6);
        const elapsed = (clock + i * 215) % (travel + 450);
        effects.flow(el, elapsed < travel ? ease(elapsed / travel) : 0, args, path);
      } else {
        effects[type](el, ease(clamp((time - start) / (end - start))), args, path);
      }
    });
    const active = Math.min(view.steps.length - 1, Math.floor(time));
    view.steps.forEach((step, i) => {
      step.classList.toggle('is-active', i === active);
      step.style.setProperty('--fill', clamp(time - i));
      const button = step.querySelector('button');
      if (i === active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  };

  const tick = (now) => {
    frame = 0;
    const delta = lastFrame ? Math.min(1000, now - lastFrame) : 0;
    lastFrame = now;
    clock += delta;
    time = Math.min(view.steps.length, time + delta / STEP_MS);
    render();
    run();
  };

  // Solo se mueve si está a la vista y no está en pausa.
  const run = () => {
    const playing = canAnimate.matches && inView && !paused;
    if (playing && !frame) {
      frame = requestAnimationFrame(tick);
    } else if (!playing) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    }
  };

  const setPaused = (value) => {
    paused = value;
    setIcon(current.playButton, paused ? 'Play' : 'Pause');
    run();
  };

  const playFrom = (step) => {
    time = step;
    if (canAnimate.matches) render();
    setPaused(false);
  };

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    run();
  }, { threshold: 0.25 });

  const showView = (index) => {
    observer.disconnect();
    inView = false;
    view = current.views[index];
    current.views.forEach((item, i) => { item.el.hidden = i !== index; });
    current.viewButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    playFrom(0);
    observer.observe(view.figure);
  };

  // Selector para móvil: desplegable con flechas a los lados
  const picker = document.createElement('div');
  picker.className = 'systems-picker';
  picker.setAttribute('translate', 'no');
  const pickerLabel = document.createElement('label');
  const pickerSelect = document.createElement('select');
  pickerSelect.setAttribute('aria-label', 'Choose a system');
  pickerSelect.append(...systems.map(({ panel }) => new Option('', panel.id)));
  const pickerName = document.createElement('span');
  pickerName.setAttribute('aria-hidden', 'true');
  pickerLabel.append(pickerSelect, pickerName);

  const move = (offset) => {
    const index = (systems.indexOf(current) + offset + systems.length) % systems.length;
    systems[index].tab.click();
  };
  const previousButton = makeButton('', () => move(-1));
  const nextButton = makeButton('', () => move(1));
  setIcon(previousButton, 'Previous system');
  setIcon(nextButton, 'Next system');
  picker.append(previousButton, pickerLabel, nextButton);
  list.before(picker);
  pickerSelect.addEventListener('change', () => {
    systems.find(({ panel }) => panel.id === pickerSelect.value).tab.click();
  });

  // Nombre y subtítulo de cada proyecto, en el idioma de la página
  const showName = () => { pickerName.textContent = current ? current.tab.firstElementChild.textContent : ''; };
  const labelOptions = () => {
    systems.forEach(({ tab }, i) => {
      const [name, subtitle] = [...tab.children].map((el) => el.textContent);
      pickerSelect.options[i].textContent = `${name}: ${subtitle}`;
    });
    showName();
  };
  labelOptions();
  document.addEventListener('site:language', labelOptions);

  // Deslizar el dedo sobre el diagrama también cambia de proyecto. No actúa
  // con dos dedos ni con la página ampliada, para poder moverse por ella.
  const phone = window.matchMedia('(max-width: 560px)');
  let touch = null;
  root.addEventListener('touchstart', (event) => {
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.05;
    const usable = phone.matches && !zoomed && event.touches.length === 1 && event.target.closest('.system-figure');
    touch = usable ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  root.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  root.addEventListener('touchend', (event) => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.x;
    const dy = event.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  }, { passive: true });

  // Centra la lista y el panel en el espacio que queda bajo la cabecera.
  // Si no caben enteros, los alinea arriba para no cortar el título.
  const layout = root.querySelector('.systems-layout');
  const header = document.querySelector('.site-header');
  const reveal = (behavior) => {
    const box = layout.getBoundingClientRect();
    const space = window.innerHeight - header.offsetHeight - box.height;
    const top = window.scrollY + box.top - header.offsetHeight - Math.max(16, space / 2);
    window.scrollTo({ top, behavior });
  };

  const select = (system) => {
    current = system;
    systems.forEach(({ tab, panel }) => {
      const selected = tab === system.tab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
    pickerSelect.value = system.panel.id;
    showName();
    showView(0);
  };

  // Estructura: pestañas accesibles, controles y pasos que se pueden pulsar
  list.setAttribute('role', 'tablist');
  systems.forEach((system, index) => {
    const { tab, panel, views } = system;
    tab.id = `tab-${panel.id}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    tab.parentElement.setAttribute('role', 'presentation');
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);

    tab.addEventListener('click', (event) => {
      event.preventDefault();
      history.replaceState(null, '', tab.hash);
      select(system);
      reveal(canAnimate.matches ? 'smooth' : 'instant');
    });
    tab.addEventListener('keydown', (event) => {
      const last = systems.length - 1;
      const next = {
        ArrowDown: index === last ? 0 : index + 1,
        ArrowRight: index === last ? 0 : index + 1,
        ArrowUp: index === 0 ? last : index - 1,
        ArrowLeft: index === 0 ? last : index - 1,
        Home: 0,
        End: last,
        ' ': index,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      systems[next].tab.focus({ preventScroll: true });
      systems[next].tab.click();
    });

    const controls = document.createElement('div');
    controls.className = 'system-controls';
    if (views.length > 1) {
      const names = ['How it works', 'GAMP 5 validation'];
      system.viewButtons = names.map((name, i) => makeButton(name, () => showView(i)));
      controls.append(...system.viewButtons);
    }
    const playback = document.createElement('div');
    playback.className = 'system-playback';
    system.playButton = makeButton('', () => setPaused(!paused));
    setIcon(system.playButton, 'Pause');
    const replayButton = makeButton('', () => playFrom(0));
    setIcon(replayButton, 'Replay');
    playback.append(system.playButton, replayButton);
    controls.append(playback);
    views[0].el.before(controls);

    views.forEach(({ el, steps }) => el.style.setProperty('--count', steps.length));
    views.forEach(({ steps }) => steps.forEach((step, i) => {
      const button = makeButton('', () => playFrom(i));
      button.append(step.querySelector('strong'));
      step.prepend(button);
    }));
  });

  // Con "reducir movimiento" se ve el diagrama terminado y todos los pasos.
  const applyMotion = () => {
    const animated = canAnimate.matches;
    root.classList.toggle('is-animated', animated);
    root.querySelectorAll('.system-playback').forEach((el) => { el.hidden = !animated; });
    root.querySelectorAll('.system-steps button').forEach((el) => { el.disabled = !animated; });
    if (!animated) {
      systems.forEach(({ views }) => views.forEach(({ items }) => items.forEach(({ type, el, args }) => {
        ['opacity', 'translate', 'transform', 'visibility', 'stroke-dashoffset'].forEach((prop) => el.style.removeProperty(prop));
        if (type === 'move') effects.move(el, 1, args);
        if (type === 'stream') el.removeAttribute('transform');
      })));
    } else if (view) {
      render();
    }
    run();
  };

  const fromHash = () => systems.find(({ tab }) => tab.hash === location.hash);

  root.classList.add('is-live');
  applyMotion();
  select(fromHash() || systems[0]);
  canAnimate.addEventListener('change', applyMotion);
  window.addEventListener('hashchange', () => {
    const system = fromHash();
    if (!system) return;
    select(system);
    reveal('instant');
  });

  // Al ocultar los demás sistemas cambia la altura de la página: recoloca
  // los enlaces directos, como /#contact o /#magica.
  const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  // Espera a que se haya aplicado el idioma.
  setTimeout(() => {
    if (fromHash()) reveal('instant');
    else if (target) target.scrollIntoView({ behavior: 'instant' });
  }, 0);
});

// Idioma: el HTML está en inglés y js/es.js tiene la traducción al español.
// Se registra el último para traducir también los botones creados arriba.
document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'lang';
  const switcher = document.querySelector('.lang-switch');
  if (!switcher || !window.ES) return;

  const clean = (text) => text.trim().replace(/\s+/g, ' ');
  const isLang = (value) => value === 'es' || value === 'en';

  // Cada texto es el primer elemento que contiene texto directamente. Los
  // títulos de los artículos no se traducen.
  const texts = [];
  const collect = (el) => {
    if (el.matches('script, style, .pub-list, [translate="no"]')) return;
    if ([...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.nodeValue.trim())) {
      const es = window.ES[clean(el.innerHTML)];
      if (es) texts.push({ el, en: el.innerHTML, es });
      return;
    }
    [...el.children].forEach(collect);
  };
  collect(document.body);

  const attributes = [];
  document.querySelectorAll('[aria-label], [alt], meta[name="description"]').forEach((el) => {
    ['aria-label', 'alt', 'content'].forEach((name) => {
      const en = el.getAttribute(name);
      if (en && !el.dataset.icon && window.ES[en]) attributes.push({ el, name, en, es: window.ES[en] });
    });
  });

  const buttons = [...switcher.querySelectorAll('button')];

  const apply = (lang) => {
    document.documentElement.lang = lang;
    texts.forEach((text) => { text.el.innerHTML = text[lang]; });
    attributes.forEach((attribute) => attribute.el.setAttribute(attribute.name, attribute[lang]));
    document.querySelectorAll('[data-icon]').forEach(labelIcon);
    document.dispatchEvent(new Event('site:language'));
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
  };

  const readSaved = () => {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  };
  const save = (lang) => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* sin almacenamiento, solo no se recuerda */ }
  };

  const choose = (lang) => {
    // Los textos cambian de longitud: mantiene a la vista lo que se leía.
    const headerBottom = document.querySelector('.site-header').offsetHeight;
    const anchor = [...document.querySelectorAll('.systems-layout, main h1, main h2, main h3, .timeline-desc, .pub-list li')]
      .find((el) => el.getBoundingClientRect().bottom > headerBottom);
    const before = anchor && anchor.getBoundingClientRect().top;
    apply(lang);
    if (anchor && window.scrollY > 0) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    }
    save(lang);
    // Quita ?lang= para que no se imponga a esta elección ni al compartir.
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
  };

  buttons.forEach((button) => button.addEventListener('click', () => choose(button.dataset.lang)));

  // Prioridad: enlace (?lang=es), idioma elegido con el selector y primer
  // idioma del navegador que tenga traducción. Si no hay ninguno, inglés.
  const requested = new URLSearchParams(location.search).get('lang');
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  const browser = preferred.map((code) => code.toLowerCase().split('-')[0]).find(isLang);
  apply([requested, readSaved(), browser, 'en'].find(isLang));
  switcher.hidden = false;
});
