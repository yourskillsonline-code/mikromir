/* ============================================================
   МИКРОМИР — движок игры
   ============================================================ */
(function () {
  'use strict';

  const { ATLAS, LOCATIONS, LAB, BADGES, UI_IMG, CLEAN } = GAME_DATA;
  const A = 'assets/';
  const SAVE_KEY = 'micromir_save_v3';
  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal');
  const toastRoot = document.getElementById('toast');

  const TYPE_LABEL = {
    choice: 'Выбор ответа',
    label: 'Подписи на модели',
    sequence: 'Порядок этапов',
    match: 'Сопоставление',
    sort: 'Сортировка',
    animation: 'Наблюдение',
    hotspot: 'Найди часть',
    quiz: 'Итоговый квиз'
  };

  const PAIR_COLORS = ['#62e6ff', '#ffd36b', '#ff8fb1', '#7cf3a0', '#c8a2ff', '#ffb066'];

  /* Исходные концепты экранов из комплекта — для галереи «Прототипы» */
  const CONCEPTS = [
    { img: A + 'art/menu.webp', title: '01. Главное меню (в игре)', note: 'Финальный экран: мальчик-исследователь, капля-портал и живые кнопки на арте.' },
    { img: A + 'ui_screen_concepts/02_expedition_map_concept.png', title: '02. Карта экспедиции', note: 'Пять территорий, кристалл в центре и маршрут между мирами.' },
    { img: A + 'ui_screen_concepts/03_task_screen_amoeba_concept.png', title: '03. Экран задания', note: 'Подписи на модели амёбы: карточки-подписи и линии-указатели.' },
    { img: A + 'ui_screen_concepts/04_laboratory_screen_concept.png', title: '04. Лаборатория', note: 'Режимы изучения: строение, сравнение, схема, тест.' },
    { img: A + 'ui_screen_concepts/05_discovery_atlas_concept.png', title: '05. Атлас открытий', note: 'Разворот книги с карточкой инфузории-туфельки.' },
    { img: A + 'ui_screen_concepts/06_rewards_screen_concept.png', title: '06. Награды', note: 'Медали за локации, задания и заполненный атлас.' },
    { img: A + 'ui_screen_concepts/07_collection_screen_concept.png', title: '07. Коллекция организмов', note: 'Сетка открытых карточек и «закрытая» ячейка с вопросом.' },
    { img: A + 'ui_screen_concepts/08_expedition_complete_screen_concept.png', title: '08. Завершение экспедиции', note: 'Финальный экран с итогами и кнопками «Атлас» и «Пройти ещё раз».' }
  ];

  const ICON_SOUND_ON = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M18.6 6a9 9 0 0 1 0 12"/></svg>';
  const ICON_SOUND_OFF = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6"/><path d="M22 9l-5 6"/></svg>';
  const soundIcon = () => (save.settings.sound ? ICON_SOUND_ON : ICON_SOUND_OFF);

  const ICON_FS_ON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5"/><path d="M16 3h5v5"/><path d="M8 21H3v-5"/><path d="M21 16v5h-5"/></svg>';
  const ICON_FS_OFF = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h5V3"/><path d="M21 8h-5V3"/><path d="M3 16h5v5"/><path d="M21 16h-5v5"/></svg>';
  const fsIcon = () => (isFullscreen() ? ICON_FS_OFF : ICON_FS_ON);
  const fsLabel = () => (isFullscreen() ? '⤡ Свернуть' : '⛶ На весь экран');
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  }

  function updateFullscreenUI() {
    $$('.fs-btn').forEach((b) => { b.innerHTML = fsIcon(); });
    $$('.fs-label').forEach((b) => { b.textContent = fsLabel(); });
  }

  const MODEL_AR = {};
  MODEL_AR[CLEAN + 'amoeba_model.png'] = 447 / 350;
  MODEL_AR[CLEAN + 'euglena_cell_large_model.png'] = 491 / 418;
  MODEL_AR[CLEAN + 'paramecium_model.png'] = 445 / 320;
  const arFor = (img) => MODEL_AR[img] || 1.3;

  /* ---------------- утилиты ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function plural(n, one, few, many) {
    const n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  /* ---------------- сохранение ---------------- */
  function freshSave() {
    const done = {};
    const complete = {};
    LOCATIONS.forEach((loc) => { done[loc.id] = []; complete[loc.id] = false; });
    return {
      v: 3, started: false, crystals: 0, cards: [], badges: [],
      done: done, complete: complete, settings: { sound: true },
      hints: 0, attempts: 0, solved: 0, finished: false, lastLoc: null
    };
  }

  function loadSave() {
    const base = freshSave();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const data = JSON.parse(raw);
      if (!data || data.v !== 3) return base;
      Object.assign(base, data);
      base.settings = Object.assign({ sound: true }, data.settings || {});
      base.cards = Array.isArray(data.cards) ? data.cards : [];
      base.badges = Array.isArray(data.badges) ? data.badges : [];
      LOCATIONS.forEach((loc) => {
        base.done[loc.id] = Array.isArray(base.done[loc.id]) ? base.done[loc.id] : [];
        base.complete[loc.id] = !!base.complete[loc.id];
      });
      return base;
    } catch (e) {
      return base;
    }
  }

  let save = loadSave();

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* приватный режим */ }
  }

  /* ---------------- звук ---------------- */
  let audioCtx = null;

  function tone(freq, delay, dur, type, vol) {
    if (!save.settings.sound) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + (delay || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) { /* без звука */ }
  }

  const sfx = {
    click: () => tone(520, 0, 0.07, 'triangle', 0.035),
    pick: () => tone(720, 0, 0.08, 'sine', 0.05),
    ok: () => { tone(660, 0, 0.16, 'sine', 0.07); tone(880, 0.1, 0.2, 'sine', 0.06); tone(1180, 0.2, 0.26, 'sine', 0.05); },
    bad: () => { tone(200, 0, 0.18, 'sawtooth', 0.05); tone(150, 0.12, 0.24, 'sawtooth', 0.04); },
    crystal: () => { tone(1320, 0, 0.1, 'sine', 0.05); tone(1760, 0.06, 0.14, 'sine', 0.04); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.28, 'triangle', 0.06)); }
  };

  /* ---------------- состояние интерфейса ---------------- */
  let view = { name: 'menu', locId: null, missionId: null, labId: 'amoeba' };
  let task = null;
  let animTimer = null;
  let labSel = { id: 'amoeba', pin: null, anim: 0 };
  let labPlayerTimer = null;

  const totalMissions = LOCATIONS.reduce((n, l) => n + l.missions.length, 0);
  const completedMissions = () => LOCATIONS.reduce((n, l) => n + (save.done[l.id] || []).length, 0);
  const locById = (id) => LOCATIONS.find((l) => l.id === id);
  const locIndex = (id) => LOCATIONS.findIndex((l) => l.id === id);
  // Для удобства учителя все территории открыты с самого начала:
  // можно зайти в любой мир, не проходя предыдущие.
  const isLocUnlocked = () => true;
  const cardById = (id) => ATLAS.find((c) => c.id === id);

  function locAvailable(loc) {
    return isLocUnlocked(locIndex(loc.id));
  }

  function missionDone(loc, mid) {
    return (save.done[loc.id] || []).indexOf(mid) !== -1;
  }

  function nextMission(loc) {
    return loc.missions.find((m) => !missionDone(loc, m.id)) || null;
  }

  function toast(text, kind) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.textContent = text;
    toastRoot.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2500);
    setTimeout(() => el.remove(), 2900);
  }

  /* ---------------- награды ---------------- */
  function unlockCards(ids, silent) {
    const added = [];
    (ids || []).forEach((id) => {
      if (id && save.cards.indexOf(id) === -1 && cardById(id)) {
        save.cards.push(id);
        added.push(cardById(id));
      }
    });
    if (added.length) {
      persist();
      if (!silent) {
        added.forEach((c) => toast('Новая карточка: ' + c.name, 'gold'));
        sfx.crystal();
      }
    }
    return added;
  }

  function awardMission(mission) {
    const loc = locById(view.locId);
    if (!loc) return 0;
    const first = !missionDone(loc, mission.id);
    if (!first) return 0;

    let reward = mission.reward || 15;
    if (mission.type === 'quiz') {
      const total = mission.payload.questions.length;
      const correct = (task && task.quizCorrect != null) ? task.quizCorrect : total;
      reward = Math.max(8, Math.round(mission.reward * correct / total));
      if (correct === total) reward += 5;
    }
    if (task && task.attempts === 0 && mission.type !== 'quiz') reward += 5;
    if (task && task.hintsUsed > 0) reward = Math.max(5, reward - 5);

    save.crystals += reward;
    save.done[loc.id].push(mission.id);
    save.solved += 1;

    let cards = [];
    if (mission.card) cards.push(mission.card);
    if (mission.cards) cards = cards.concat(mission.cards);
    unlockCards(cards, true);

    persist();
    return reward;
  }

  function completeLocation(loc) {
    if (save.complete[loc.id]) return;
    save.complete[loc.id] = true;
    if (save.badges.indexOf(loc.id) === -1) save.badges.push(loc.id);
    save.crystals += 30;
    unlockCards(loc.bonusCards, true);
    if (LOCATIONS.every((l) => save.complete[l.id])) save.finished = true;
    persist();
    sfx.win();
  }

  /* ---------------- пузырьки ---------------- */
  function makeBubbles() {
    const host = document.getElementById('bubbles');
    if (!host) return;
    for (let i = 0; i < 20; i++) {
      const b = document.createElement('i');
      b.className = 'bubble';
      const size = 6 + Math.random() * 26;
      b.style.width = b.style.height = size + 'px';
      b.style.left = Math.random() * 100 + '%';
      b.style.animationDuration = (14 + Math.random() * 22) + 's';
      b.style.animationDelay = (-Math.random() * 30) + 's';
      b.style.opacity = 0.25 + Math.random() * 0.4;
      host.appendChild(b);
    }
  }

  /* ---------------- навигация ---------------- */
  function go(name, opts) {
    opts = opts || {};
    stopAnim();
    view = Object.assign({ name: name, locId: null, missionId: null }, opts);
    if (name !== 'task') task = null;
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function openLocation(id) {
    const loc = locById(id);
    if (!loc) return;
    if (!locAvailable(loc)) {
      toast('Эта территория ещё закрыта. Пройди предыдущую локацию.', 'bad');
      sfx.bad();
      return;
    }
    save.lastLoc = id;
    persist();
    go('location', { locId: id });
  }

  function openMission(locId, mid) {
    const loc = locById(locId);
    if (!loc || !locAvailable(loc)) return;
    const mission = loc.missions.find((m) => m.id === mid);
    if (!mission) return;
    task = createTask(mission, loc);
    go('task', { locId: locId, missionId: mid });
  }

  /* ---------------- HUD ---------------- */
  function hud(opts) {
    opts = opts || {};
    return '<div class="hud">' +
      '<div class="hud__left">' +
      (opts.back ? '<button class="icon-btn" data-act="' + opts.backAct + '" title="Назад" aria-label="Назад">←</button>' : '') +
      '<div><div class="hud__title">' + opts.title + '</div>' +
      (opts.sub ? '<div class="hud__sub">' + opts.sub + '</div>' : '') + '</div>' +
      '</div>' +
      '<div class="hud__right">' +
      '<span class="chip chip--crystal" title="Кристаллы"><img src="' + UI_IMG.crystal + '" alt="">' + save.crystals + '</span>' +
      (opts.extra || '') +
      '<button class="icon-btn fs-btn" data-act="fullscreen" title="На весь экран" aria-label="На весь экран">' + fsIcon() + '</button>' +
      '<button class="icon-btn sound-btn" data-act="toggle-sound" title="Звук" aria-label="Включить или выключить звук">' + soundIcon() + '</button>' +
      '<button class="icon-btn" data-act="settings" title="Настройки" aria-label="Настройки">⚙</button>' +
      '</div></div>';
  }

  function brandBack() { return '<button class="icon-btn" data-act="nav" data-to="menu" title="В главное меню" aria-label="В главное меню">⌂</button>'; }

  /* ============================================================
     ЭКРАНЫ
     ============================================================ */
  function render() {
    stopAnim();
    const name = view.name;
    if (name === 'menu') app.innerHTML = screenMenu();
    else if (name === 'map') app.innerHTML = screenMap();
    else if (name === 'location') app.innerHTML = screenLocation();
    else if (name === 'task') { app.innerHTML = screenTask(); paintTask(); }
    else if (name === 'atlas') app.innerHTML = screenAtlas();
    else if (name === 'lab') app.innerHTML = screenLab();
    else if (name === 'rewards') app.innerHTML = screenRewards();
    else if (name === 'finale') app.innerHTML = screenFinale();
    else app.innerHTML = screenMenu();

    if (name === 'lab') mountLabPlayer();
  }

  /* ---------------- Главное меню ---------------- */
  function screenMenu() {
    const started = save.started;
    const menuBg = A + 'art/menu.webp';
    const bar = [
      '<span class="chip chip--muted" style="min-height:38px">Биология · 8 класс</span>',
      '<button class="btn btn--gold btn--sm fs-label" data-act="fullscreen">' + fsLabel() + '</button>',
      started ? '<button class="btn btn--gold" data-act="menu-play">▶ Продолжить</button>' : '',
      '<button class="btn btn--ghost" data-act="nav" data-to="rewards">🏆 Награды</button>',
      '<button class="btn btn--ghost" data-act="open-concepts">🖼 Прототипы</button>',
      '<button class="icon-btn sound-btn" data-act="toggle-sound" aria-label="Звук">' + soundIcon() + '</button>',
      '<button class="icon-btn" data-act="settings" aria-label="Настройки">⚙</button>',
      '<a class="chip chip--muted menu-credit" href="https://vk.ru/uchikopilka" target="_blank" rel="noopener noreferrer">© Овчинникова В.С. · ВК «Учи-копилка»</a>'
    ].filter(Boolean).join('');

    return '<section class="screen art-screen screen--menu">' +
      '<div class="art-stage menu-stage" style="--ar:1672/941">' +
        '<img class="art-bg" src="' + menuBg + '" alt="Микромир: мальчик-исследователь и капля-портал">' +
        '<button class="hotspot hotspot--pill" style="left:7.2%;top:52%;width:26.4%;height:13.4%" data-act="menu-play" aria-label="Начать или продолжить экспедицию"></button>' +
        '<button class="hotspot hotspot--pill" style="left:8%;top:69.4%;width:25.2%;height:8.4%" data-act="nav" data-to="atlas" aria-label="Атлас открытий"></button>' +
        '<button class="hotspot hotspot--pill" style="left:8%;top:79.7%;width:25.2%;height:8.4%" data-act="nav" data-to="lab" aria-label="Лаборатория"></button>' +
        '<div class="art-hud art-hud--menu">' +
          '<span class="art-hud__label">Экспедиция</span>' +
          '<span class="chip chip--crystal"><img src="' + UI_IMG.crystal + '" alt="">' + save.crystals + '</span>' +
          '<span class="chip chip--muted">📖 ' + save.cards.length + '/' + ATLAS.length + '</span>' +
        '</div>' +
        (started ? '<div class="menu-hint-label">Продолжить сохранение</div>' : '') +
        '<div class="menu-mentor"><img src="' + UI_IMG.professor + '" alt="Профессор Микро"><div><b>Профессор Микро</b><span>Наставник экспедиции</span></div></div>' +
        '<div class="art-bar">' + bar + '</div>' +
      '</div>' +
      '<div class="mobile-menu-actions">' +
        '<button class="btn btn--gold btn--big" data-act="menu-play">' + (started ? '▶ Продолжить экспедицию' : '▶ Начать экспедицию') + '</button>' +
        '<button class="btn btn--primary fs-label" data-act="fullscreen">' + fsLabel() + '</button>' +
        '<div class="menu__row">' +
          '<button class="btn btn--ghost" data-act="nav" data-to="atlas">📖 Атлас</button>' +
          '<button class="btn btn--ghost" data-act="nav" data-to="lab">🔬 Лаборатория</button>' +
        '</div>' +
        '<button class="btn btn--ghost" data-act="nav" data-to="rewards">🏆 Награды и прогресс</button>' +
        '<div class="menu__row">' +
          '<button class="btn btn--ghost" data-act="settings">⚙ Настройки</button>' +
          (started ? '<button class="btn btn--ghost" data-act="restart-confirm">↻ Начать заново</button>' : '<button class="btn btn--ghost" data-act="open-concepts">🖼 Прототипы</button>') +
        '</div>' +
        '<a class="menu-credit-mobile" href="https://vk.ru/uchikopilka" target="_blank" rel="noopener noreferrer">Автор: Овчинникова В.С. · ВК «Учи-копилка»</a>' +
      '</div>' +
    '</section>';
  }

  /* ---------------- Карта ---------------- */
  const MAP_POS = [
    { x: 24, y: 22 }, { x: 62, y: 16 }, { x: 80, y: 48 }, { x: 46, y: 58 }, { x: 10, y: 52 }
  ];

  const MAP_ART = {
    amoeba: UI_IMG.amoeba,
    flagellate: CLEAN + 'euglena_pose_01_happy.png',
    ciliate: CLEAN + 'paramecium_pose_04_swimming.png',
    forbidden: CLEAN + 'giardia_lamblia_sprite.png',
    ocean: A + 'lost_ocean_objects/lost_ocean_panorama_title.png'
  };

  function screenMap() {
    const doneCount = LOCATIONS.filter((l) => save.complete[l.id]).length;
    const CHECK = [
      { x: 31.5, y: 34 }, { x: 58.8, y: 12.2 }, { x: 90.5, y: 11.8 },
      { x: 90.5, y: 46.8 }, { x: 62.8, y: 64.6 }
    ];
    const checks = LOCATIONS.map((loc, i) => save.complete[loc.id]
      ? '<span class="check-badge" style="left:' + CHECK[i].x + '%;top:' + CHECK[i].y + '%">✓</span>'
      : '').join('');

    const mobile = LOCATIONS.map((loc) => {
      const done = !!save.complete[loc.id];
      return '<button class="map-mobile-row" data-act="open-loc" data-loc="' + loc.id + '">' +
        '<span class="map-mobile-row__num">' + loc.num + '</span>' +
        '<span class="map-mobile-row__name">' + esc(loc.name) + '</span>' +
        '<span class="map-mobile-row__status">' + (done ? '✓' : '▶') + '</span>' +
        '</button>';
    }).join('');

    return '<section class="screen art-screen screen--map">' +
      '<div class="art-stage map-stage" style="--ar:1672/941">' +
        '<img class="art-bg" src="' + A + 'art/map.webp" alt="Карта микромира">' +
        '<button class="hotspot" style="left:2.4%;top:3%;width:27%;height:16%" data-act="nav" data-to="menu" aria-label="В главное меню"></button>' +
        '<button class="hotspot" style="left:7%;top:26%;width:26%;height:31%" data-act="open-loc" data-loc="amoeba" aria-label="Долина амёб"></button>' +
        '<button class="hotspot" style="left:33%;top:6%;width:27%;height:30%" data-act="open-loc" data-loc="flagellate" aria-label="Лагуна жгутиков"></button>' +
        '<button class="hotspot" style="left:60%;top:4%;width:34%;height:31%" data-act="open-loc" data-loc="ciliate" aria-label="Город ресничек"></button>' +
        '<button class="hotspot" style="left:61%;top:33%;width:32%;height:27%" data-act="open-loc" data-loc="forbidden" aria-label="Запретная зона"></button>' +
        '<button class="hotspot" style="left:31%;top:54%;width:33%;height:38%" data-act="open-loc" data-loc="ocean" aria-label="Затерянный океан"></button>' +
        '<button class="hotspot" style="left:90%;top:32.3%;width:9%;height:11%" data-act="nav" data-to="atlas" aria-label="Атлас открытий"></button>' +
        '<button class="hotspot" style="left:90%;top:47.6%;width:9%;height:10.3%" data-act="nav" data-to="lab" aria-label="Лаборатория"></button>' +
        '<button class="hotspot" style="left:90%;top:62.2%;width:9%;height:10.3%" data-act="nav" data-to="rewards" aria-label="Достижения"></button>' +
        '<button class="hotspot map-home" style="left:79.1%;top:2.4%;width:4.2%;height:7%" data-act="nav" data-to="menu" aria-label="В главное меню">⌂</button>' +
        '<button class="hotspot" style="left:83.4%;top:2.4%;width:4.2%;height:7%" data-act="toggle-sound" aria-label="Звук"></button>' +
        '<button class="hotspot" style="left:87.7%;top:2.4%;width:4.2%;height:7%" data-act="fullscreen" aria-label="На весь экран"></button>' +
        '<button class="hotspot" style="left:92%;top:2.4%;width:4.2%;height:7%" data-act="settings" aria-label="Настройки"></button>' +
        '<div class="art-hud map-hud">' +
          '<span class="chip chip--crystal"><img src="' + UI_IMG.crystal + '" alt="">' + save.crystals + '</span>' +
          '<span class="chip chip--muted">📖 ' + save.cards.length + '/' + ATLAS.length + '</span>' +
        '</div>' +
        '<div class="map-counter"><img src="' + UI_IMG.crystal + '" alt=""><span>' + doneCount + '/5</span></div>' +
        checks +
      '</div>' +
      '<div class="map-mobile-head">' +
        '<button class="icon-btn" data-act="nav" data-to="menu" aria-label="В главное меню">←</button>' +
        '<div class="map-mobile-head__text"><b>Карта экспедиции</b><span>Все миры доступны сразу</span></div>' +
        '<span class="chip chip--crystal"><img src="' + UI_IMG.crystal + '" alt="">' + save.crystals + '</span>' +
      '</div>' +
      '<div class="map-mobile-list">' + mobile + '</div>' +
    '</section>';
  }

  /* ---------------- Экран локации ---------------- */
  function screenLocation() {
    const loc = locById(view.locId);
    if (!loc) return screenMap();
    if (!locAvailable(loc)) return screenMap();

    const done = (save.done[loc.id] || []).length;
    const total = loc.missions.length;
    const pct = Math.round(done / total * 100);
    const next = nextMission(loc);
    const startMission = next || loc.missions[0];

    const list = loc.missions.map((m, i) => {
      const isDone = missionDone(loc, m.id);
      const isCurrent = next && next.id === m.id;
      const cls = 'mission' + (isDone ? ' mission--done' : '') + (isCurrent ? ' mission--current' : '');
      return '<button class="' + cls + '" data-act="open-mission" data-loc="' + loc.id + '" data-mid="' + m.id + '">' +
        '<span class="mission__num">' + (isDone ? '✓' : (i + 1)) + '</span>' +
        '<span><span class="mission__title">' + esc(m.title) + '</span>' +
        '<span class="mission__desc">' + TYPE_LABEL[m.type] + '</span></span>' +
        '<span class="mission__status">' + (isDone ? '★' : isCurrent ? '▶' : '·') + '</span>' +
        '</button>';
    }).join('');

    const nextCards = loc.bonusCards.filter((id) => save.cards.indexOf(id) === -1);

    return '<section class="screen screen--location" style="--accent:' + loc.accent + '">' +
      '<div class="world-bg"><img src="' + loc.bg + '" alt="' + esc(loc.name) + '"></div>' +
      '<div class="screen__inner">' +
        hud({ title: loc.name, sub: 'Территория ' + loc.num + ' из 5', back: true, backAct: 'nav', extra: '<span class="chip chip--muted">' + done + '/' + total + '</span>' }) +
        '<div class="loc__grid loc__grid--art">' +
          '<div class="loc__main">' +
            '<div class="professor">' +
              '<img class="professor__avatar" src="' + UI_IMG.professor + '" alt="Профессор Микро">' +
              '<div class="professor__bubble"><span class="professor__name">Профессор Микро</span>' +
                (done === 0 ? esc(loc.intro) : (done === total ? 'Территория полностью исследована. Можно повторить любую миссию или вернуться на карту.' : 'Осталось пройти ещё ' + (total - done) + ' ' + plural(total - done, 'миссию', 'миссии', 'миссий') + '. ' + esc(loc.tagline) + '.')) +
              '</div>' +
            '</div>' +
            '<div class="panel panel--pad">' +
              '<div class="loc__title-row"><div><div class="eyebrow">Твоя миссия</div><h2 class="title-lg">' + esc(loc.name) + '</h2></div>' +
                '<div class="loc__count" style="margin-left:auto">' + done + ' из ' + total + ' выполнено</div></div>' +
              '<div class="loc__progress" style="margin:12px 0 16px"><i style="width:' + pct + '%"></i></div>' +
              '<div class="task__foot" style="margin-bottom:16px">' +
                '<button class="btn btn--gold btn--big" data-act="open-mission" data-loc="' + loc.id + '" data-mid="' + startMission.id + '">' +
                  (next ? (done === 0 ? '▶ Начать миссию' : '▶ Продолжить: ' + esc(startMission.title)) : '↻ Повторить миссии') + '</button>' +
              '</div>' +
              '<div class="mission-list">' + list + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="loc__side">' +
            '<div class="panel panel--soft panel--pad">' +
              '<div class="eyebrow">Ключевые понятия</div>' +
              '<p class="loc__tagline" style="font-size:1.05em;margin-top:8px">' + esc(loc.tagline) + '</p>' +
              '<div class="loc__keys">' +
                (loc.keys || []).map((k) => '<span class="pill">' + esc(k) + '</span>').join('') +
              '</div>' +
              (nextCards.length ? '<div class="loc__bonus">🎁 За прохождение территории откроются ещё карточки: ' + nextCards.map((id) => esc(cardById(id).name)).join(', ') + '</div>' : '') +
            '</div>' +
            '<div class="panel panel--soft panel--pad loc-world-note">' +
              '<div class="eyebrow">Мир локации</div>' +
              '<p class="modal__text" style="margin-top:8px">' + esc(loc.artLabel) + '. Все миссии доступны сразу — можно идти в любом порядке.</p>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------------- Экран задания ---------------- */
  function screenTask() {
    const loc = locById(task.loc.id);
    const mission = task.mission;
    const idx = loc.missions.findIndex((m) => m.id === mission.id);
    const dots = loc.missions.map((m, i) => {
      const isDone = missionDone(loc, m.id);
      const cls = 'step-dot' + (isDone ? ' step-dot--done' : i === idx ? ' step-dot--current' : '');
      return '<span class="' + cls + '"></span>';
    }).join('');

    return '<section class="screen screen--task" style="--accent:' + loc.accent + '">' +
      '<div class="world-bg world-bg--task"><img src="' + loc.bg + '" alt=""></div>' +
      '<div class="screen__inner">' +
        hud({
          title: mission.title,
          sub: loc.name + ' · миссия ' + (idx + 1) + ' из ' + loc.missions.length,
          back: true, backAct: 'back-loc',
          extra: '<span class="chip chip--muted">' + TYPE_LABEL[mission.type] + '</span>'
        }) +
        '<div class="task__bar"><div class="task__steps">' + dots + '</div>' +
          '<span class="task__status">' + (mission.isFinal ? 'Итоговое испытание территории' : 'Учебная миссия') + '</span>' +
        '</div>' +
        '<div class="task__body">' +
          '<div class="task-instruction"><span class="task-instruction__icon">' + (mission.icon || '🎯') + '</span><span>' + esc(mission.instruction) + '</span></div>' +
          '<div id="task-main"></div>' +
          '<div id="feedback-holder"></div>' +
          '<div id="task-foot" class="task__foot"></div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ============================================================
     ЗАДАНИЯ
     ============================================================ */
  function createTask(mission, loc) {
    const t = {
      mission: mission, loc: loc, attempts: 0, hintsUsed: 0,
      solved: false, awarded: false, reward: 0, fb: null, mark: null,
      ready: false
    };
    const p = mission.payload;

    if (mission.type === 'choice') {
      t.selected = new Set();
      t.multi = !!mission.multi;
    }
    if (mission.type === 'label') {
      t.placed = {};           // pinId -> labelId
      t.activeLabel = null;
      t.labels = shuffle(p.pins.map((pin) => ({ id: pin.id, label: pin.label })));
    }
    if (mission.type === 'sequence') {
      t.pool = shuffle(p.items.map((i) => i.id));
      t.slots = [];
      t.itemsById = {};
      p.items.forEach((i) => { t.itemsById[i.id] = i; });
    }
    if (mission.type === 'match') {
      t.assign = {};           // leftId -> rightId
      t.activeLeft = null;
      t.rightOrder = shuffle(p.right.map((r) => r.id));
      t.leftOrder = shuffle(p.left.map((l) => l.id));
      t.maps = { left: {}, right: {} };
      p.left.forEach((l) => { t.maps.left[l.id] = l; });
      p.right.forEach((r) => { t.maps.right[r.id] = r; });
    }
    if (mission.type === 'sort') {
      t.bin = {};              // itemId -> binId
      t.activeItem = null;
      t.items = shuffle(p.items);
      t.binCounts = {};
    }
    if (mission.type === 'animation') {
      t.frame = 0;
      t.playing = false;
      t.answered = false;
      t.answer = null;
      t.frames = p.frames;
      p.frames.forEach((src) => { const im = new Image(); im.src = src; });
    }
    if (mission.type === 'hotspot') {
      t.found = false;
      t.wrongId = null;
    }
    if (mission.type === 'quiz') {
      t.qi = 0;
      t.answers = [];
      t.quizCorrect = 0;
      t.qAnswered = false;
      t.selectedOpt = null;
      t.finished = false;
    }
    return t;
  }

  /* -------- отрисовка задания -------- */
  function paintTask() {
    if (!task || view.name !== 'task') return;
    const host = document.getElementById('task-main');
    if (!host) return;
    host.innerHTML = taskBody();
    $('#task-foot').innerHTML = taskFoot();
    paintFeedback();
    if (task.mission.type === 'animation' && task.playing) startAnimTimer();
  }

  function taskBody() {
    const t = task, m = t.mission, p = m.payload;
    switch (m.type) {
      case 'choice': return bodyChoice(t, p);
      case 'label': return bodyLabel(t, p);
      case 'sequence': return bodySequence(t, p);
      case 'match': return bodyMatch(t, p);
      case 'sort': return bodySort(t, p);
      case 'animation': return bodyAnimation(t, p);
      case 'hotspot': return bodyHotspot(t, p);
      case 'quiz': return bodyQuiz(t, p);
      default: return '';
    }
  }

  function bodyChoice(t, p) {
    const selected = t.selected;
    const opts = p.options.map((o) => {
      const on = selected.has(o.id);
      const cls = ['choice'];
      if (on) cls.push('choice--selected');
      if (t.mark && t.mark.correct.indexOf(o.id) !== -1) cls.push('choice--correct');
      if (t.mark && t.mark.wrong.indexOf(o.id) !== -1) cls.push('choice--wrong');
      let mark = '';
      if (t.mark) {
        if (t.mark.correct.indexOf(o.id) !== -1) mark = '✓';
        else if (t.mark.wrong.indexOf(o.id) !== -1) mark = '✕';
      } else if (on) {
        mark = '✓';
      }
      return '<button class="' + cls.join(' ') + '" data-act="choice" data-id="' + o.id + '" aria-pressed="' + on + '">' +
        '<span class="choice__mark">' + mark + '</span>' +
        (o.img ? '<img class="choice__img" src="' + o.img + '" alt="">' : '') +
        '<span class="choice__text">' + esc(o.text) + (o.sub ? '<span class="choice__sub">' + esc(o.sub) + '</span>' : '') + '</span>' +
        '</button>';
    }).join('');

    const grid = '<div class="choice-grid">' + opts + '</div>';
    if (p.visual) {
      return '<div class="task__grid">' +
        '<div class="visual-panel"><img src="' + p.visual + '" alt="Иллюстрация к заданию"></div>' +
        '<div>' + grid + '</div></div>';
    }
    return grid;
  }

  function bodyLabel(t, p) {
    const pinOrder = p.pins;
    const pins = pinOrder.map((pin, i) => {
      const labelId = t.placed[pin.id];
      let cls = 'pin';
      if (labelId) cls += ' pin--done';
      if (t.activeLabel === null && t.lastTapped === pin.id) cls += ' pin--active';
      if (t.mark) {
        if (t.mark.correctPins.indexOf(pin.id) !== -1) cls += ' pin--correct';
        if (t.mark.wrongPins.indexOf(pin.id) !== -1) cls += ' pin--wrong';
      }
      return '<button class="' + cls + '" style="left:' + pin.x + '%;top:' + pin.y + '%" data-act="pin" data-pin="' + pin.id + '" aria-label="Точка ' + (i + 1) + '">' + (i + 1) + '</button>';
    }).join('');

    const chips = t.labels.map((l) => {
      const used = Object.keys(t.placed).some((pinId) => t.placed[pinId] === l.id);
      return '<button class="label-chip' + (used ? ' label-chip--used' : '') + (t.activeLabel === l.id ? ' label-chip--active' : '') + '" data-act="label-pick" data-label="' + l.id + '">' +
        '<span class="label-chip__dot"></span>' + esc(l.label) + '</button>';
    }).join('');

    const legend = p.pins.map((pin, i) => {
      const label = pinOrder.find((x) => x.id === t.placed[pin.id]);
      return '<div class="legend-row"><b>' + (i + 1) + '</b> ' + (label ? esc(label.label) : '<span class="muted">не подписано</span>') + '</div>';
    }).join('');

    return '<div class="label-task">' +
      '<div class="label-stage" style="--ar:' + arFor(p.image) + '"><img class="label-stage__img" src="' + p.image + '" alt="Модель клетки">' + pins + '</div>' +
      '<div class="label-bank">' +
        '<div class="label-bank__title">Подписи</div>' + chips +
        '<div class="label-legend">' + legend + '</div>' +
      '</div>' +
    '</div>';
  }

  function bodySequence(t, p) {
    const n = p.items.length;
    const slots = [];
    for (let i = 0; i < n; i++) {
      const id = t.slots[i];
      if (id) {
        const item = t.itemsById[id];
        let cls = 'seq__slot seq__slot--filled';
        if (t.mark) cls += (t.mark.wrongSlots.indexOf(i) !== -1 ? ' seq__slot--bad' : ' seq__slot--ok');
        slots.push('<button class="' + cls + '" data-act="seq-remove" data-index="' + i + '">' +
          '<span class="seq__num">' + (i + 1) + '</span><span>' + esc(item.text) + '</span><span class="seq__remove">✕</span></button>');
      } else {
        slots.push('<div class="seq__slot"><span class="seq__num">' + (i + 1) + '</span><span class="seq__empty">Выбери этап ниже</span></div>');
      }
    }
    const pool = t.pool.map((id) => '<button class="seq__card" data-act="seq-pick" data-id="' + id + '">' + esc(t.itemsById[id].text) + '</button>').join('');

    return '<div class="seq ' + (t.mark ? (t.mark.ok ? 'seq--ok' : 'seq--bad') : '') + '">' +
      '<div><div class="seq__label">Порядок этапов</div><div class="seq__slots">' + slots.join('') + '</div></div>' +
      '<div><div class="seq__label">Этапы</div><div class="seq__pool">' + (pool || '<span class="seq__empty">Все этапы расставлены</span>') + '</div></div>' +
    '</div>';
  }

  function bodyMatch(t, p) {
    const pairOf = (leftId) => t.assign[leftId];
    const colorOf = (leftId) => {
      const lefts = t.leftOrder;
      const idx = lefts.indexOf(leftId);
      return PAIR_COLORS[idx % PAIR_COLORS.length];
    };
    const left = t.leftOrder.map((id) => {
      const item = t.maps.left[id];
      const rightId = pairOf(id);
      const right = rightId ? t.maps.right[rightId] : null;
      let cls = 'match__item' + (t.activeLeft === id ? ' match__item--active' : '') + (right ? ' match__item--used' : '');
      if (t.mark) {
        if (t.mark.wrongLeft.indexOf(id) !== -1) cls += ' match__item--wrong';
        else if (t.mark.okLeft.indexOf(id) !== -1) cls += ' match__item--ok';
      }
      return '<button class="' + cls + '" data-act="match-left" data-id="' + id + '">' +
        (item.img ? '<img src="' + item.img + '" alt="">' : '') +
        '<span>' + esc(item.text) + '</span>' +
        (right ? '<span class="match__badge" style="--pair:' + colorOf(id) + '">' + esc(right.text) + '</span>' : '') +
        '</button>';
    }).join('');

    const usedRight = {};
    Object.keys(t.assign).forEach((l) => { usedRight[t.assign[l]] = l; });
    const right = t.rightOrder.map((id) => {
      const item = t.maps.right[id];
      const leftId = usedRight[id];
      let cls = 'match__item' + (leftId ? ' match__item--used' : '') + (t.activeLeft === null ? ' match__item--targetable' : '');
      return '<button class="' + cls + '" data-act="match-right" data-id="' + id + '">' +
        (leftId ? '<span class="match__dot" style="--pair:' + colorOf(leftId) + '"></span>' : '<span class="match__dot" style="--pair:rgba(255,255,255,.18)"></span>') +
        '<span>' + esc(item.text) + '</span></button>';
    }).join('');

    return '<div class="match">' +
      '<div class="match__col"><div class="match__col-title">' + esc(p.leftTitle || 'Слева') + '</div>' + left + '</div>' +
      '<div class="match__col"><div class="match__col-title">' + esc(p.rightTitle || 'Справа') + ' · нажми, чтобы соединить</div>' + right + '</div>' +
    '</div>';
  }

  function bodySort(t, p) {
    const pool = p.items.filter((i) => !t.bin[i.id]).map((i) =>
      '<button class="sort-item' + (t.activeItem === i.id ? ' sort-item--active' : '') + '" data-act="sort-item" data-id="' + i.id + '">' +
      (i.img ? '<img src="' + i.img + '" alt="">' : '') + '<span>' + esc(i.text) + '</span></button>'
    ).join('');

    const bins = p.bins.map((bin) => {
      const items = p.items.filter((i) => t.bin[i.id] === bin.id);
      const cls = 'sort-bin' + (t.activeItem ? ' sort-bin--target' : '') + (t.mark ? (t.mark.badBins.indexOf(bin.id) !== -1 ? ' sort-bin--bad' : ' sort-bin--ok') : '');
      return '<div class="' + cls + '" data-act="sort-bin" data-bin="' + bin.id + '">' +
        '<div class="sort-bin__head"><span>' + esc(bin.label) + '</span><span class="sort-bin__count">' + items.length + '</span></div>' +
        '<div class="sort-bin__items">' + items.map((i) =>
          '<button class="sort-item' + (t.mark && t.mark.wrongItems.indexOf(i.id) !== -1 ? ' sort-item--bad' : '') + '" data-act="sort-remove" data-id="' + i.id + '">' +
          (i.img ? '<img src="' + i.img + '" alt="">' : '') + '<span>' + esc(i.text) + '</span></button>'
        ).join('') + '</div>' +
        (bin.hint ? '<div class="sort-bin__hint">' + esc(bin.hint) + '</div>' : '') +
      '</div>';
    }).join('');

    return '<div class="sort">' +
      '<div><div class="seq__label">Карточки</div><div class="sort__pool">' + (pool || '<span class="seq__empty">Все карточки разложены</span>') + '</div></div>' +
      '<div class="sort__bins">' + bins + '</div>' +
    '</div>';
  }

  function bodyAnimation(t, p) {
    const frame = t.frames[t.frame] || t.frames[0];
    const dots = t.frames.map((f, i) => '<span class="anim__dot' + (i === t.frame ? ' anim__dot--on' : '') + '"></span>').join('');
    const q = p.question;
    const opts = q.options.map((o, i) => {
      let cls = 'quiz__option';
      if (t.answered) {
        if (i === q.correct) cls += ' quiz__option--correct';
        if (t.answer === i && i !== q.correct) cls += ' quiz__option--wrong';
      }
      return '<button class="' + cls + '" data-act="anim-answer" data-id="' + i + '">' +
        '<span class="quiz__letter">' + 'АБВГ'[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join('');

    return '<div class="anim">' +
      '<div>' +
        '<div class="anim__stage' + (p.small ? ' anim__stage--small' : '') + '">' +
          '<span class="anim__badge">' + esc(p.label || 'Наблюдение') + (p.small ? ' · ×400' : '') + '</span>' +
          (p.small
            ? '<div class="scope"><img id="anim-frame" class="anim__frame anim__frame--small" src="' + frame + '" alt="Кадр наблюдения"></div>'
            : '<img id="anim-frame" class="anim__frame" src="' + frame + '" alt="Кадр наблюдения">') +
        '</div>' +
        '<div class="anim__controls">' +
          '<button class="btn btn--sm btn--gold" data-act="anim-toggle">' + (t.playing ? '⏸ Пауза' : '▶ Запустить') + '</button>' +
          '<button class="btn btn--sm btn--ghost" data-act="anim-restart">↻ Сначала</button>' +
          '<div class="anim__dots">' + dots + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="anim__panel">' +
        '<h3 class="title-md">Вопрос наблюдения</h3>' +
        '<p class="quiz__question" style="font-size:1.05em">' + esc(q.q) + '</p>' +
        '<div class="quiz__options">' + opts + '</div>' +
        (t.answered && t.answer !== q.correct ? '' : '') +
      '</div>' +
    '</div>';
  }

  function bodyHotspot(t, p) {
    const targets = p.targets.map((tg) => {
      let cls = 'pin';
      if (t.found && tg.correct) cls += ' pin--correct';
      if (t.wrongId === tg.id) cls += ' pin--wrong';
      return '<button class="' + cls + '" style="left:' + tg.x + '%;top:' + tg.y + '%" data-act="hotspot" data-id="' + tg.id + '" aria-label="Проверить точку">?</button>';
    }).join('');
    return '<div class="label-task" style="grid-template-columns:1fr">' +
      '<div class="label-stage label-stage--wide" style="--ar:' + arFor(p.image) + '"><img class="label-stage__img" src="' + p.image + '" alt="Модель клетки">' + targets + '</div>' +
    '</div>';
  }

  function bodyQuiz(t, p) {
    const q = p.questions[t.qi];
    const n = p.questions.length;
    if (t.finished) {
      const total = n;
      return '<div class="quiz__result panel panel--pad" style="text-align:center">' +
        '<div style="font-size:44px">' + (t.quizCorrect === total ? '🏆' : t.quizCorrect >= total * 0.6 ? '⭐' : '📘') + '</div>' +
        '<h2 class="title-lg" style="margin:8px 0">' + t.quizCorrect + ' из ' + total + '</h2>' +
        '<p class="lead muted">' + (t.quizCorrect === total ? 'Блестяще! Все ответы верные.' : 'Неплохо! Разбор ответов поможет запомнить детали.') + '</p>' +
      '</div>';
    }
    const opts = q.options.map((o, i) => {
      let cls = 'quiz__option';
      if (t.qAnswered) {
        if (i === q.correct) cls += ' quiz__option--correct';
        if (t.selectedOpt === i && i !== q.correct) cls += ' quiz__option--wrong';
      }
      return '<button class="' + cls + '" data-act="quiz-opt" data-id="' + i + '">' +
        '<span class="quiz__letter">' + 'АБВГ'[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join('');

    return '<div class="quiz">' +
      '<div class="quiz__head">' +
        '<div class="task__steps">' + p.questions.map((_, i) => '<span class="step-dot' + (i < t.qi ? ' step-dot--done' : i === t.qi ? ' step-dot--current' : '') + '"></span>').join('') + '</div>' +
        '<span class="quiz__count">Вопрос ' + (t.qi + 1) + ' из ' + n + '</span>' +
      '</div>' +
      '<div class="quiz__question">' + esc(q.q) + '</div>' +
      '<div class="quiz__options">' + opts + '</div>' +
      (t.qAnswered ? '<div class="quiz__explain ' + (t.selectedOpt === q.correct ? '' : 'quiz__explain--bad') + '">' +
        (t.selectedOpt === q.correct ? '✓ Верно! ' : '✕ Неверно. ') + esc(q.explain) + '</div>' : '') +
    '</div>';
  }

  /* -------- нижняя панель -------- */
  function taskFoot() {
    const t = task, m = t.mission;
    if (!t) return '';
    if (t.solved) return '';
    if (m.type === 'quiz') {
      return '<span class="task__status">Правильных ответов: ' + t.quizCorrect + '</span>' +
        (t.qAnswered
          ? '<span class="spacer"></span><button class="btn btn--primary" data-act="quiz-next">' + (t.qi + 1 < m.payload.questions.length ? 'Следующий вопрос →' : 'Показать результат') + '</button>'
          : '<button class="btn btn--ghost" data-act="hint">💡 Подсказка</button>');
    }
    if (m.type === 'hotspot') {
      return '<button class="btn btn--ghost" data-act="hint">💡 Подсказка</button>' +
        '<span class="task__status">Нажми на кружок на модели</span>';
    }
    if (m.type === 'animation') {
      return '<button class="btn btn--ghost" data-act="hint">💡 Подсказка</button>' +
        '<span class="task__status">' + (t.answered ? 'Ответ выбран' : 'Запусти наблюдение и выбери ответ') + '</span>';
    }
    if (t.solved) {
      return '<span class="task__status">Задание выполнено</span>';
    }
    const ready = isReady(t);
    const status = statusText(t);
    const resetBtn = canReset(t) ? '<button class="btn btn--ghost btn--sm" data-act="reset-task">↻ Сбросить</button>' : '';
    return '<button class="btn btn--ghost" data-act="hint">💡 Подсказка</button>' + resetBtn +
      '<span class="task__status">' + status + '</span>' +
      '<span class="spacer"></span>' +
      '<button class="btn btn--gold btn--big" data-act="check"' + (ready ? '' : ' disabled') + '>Проверить</button>';
  }

  function canReset(t) {
    if (t.solved) return false;
    if (t.mission.type === 'choice') return t.selected.size > 0;
    if (t.mission.type === 'label') return Object.keys(t.placed).length > 0;
    if (t.mission.type === 'sequence') return t.slots.length > 0;
    if (t.mission.type === 'match') return Object.keys(t.assign).length > 0;
    if (t.mission.type === 'sort') return Object.keys(t.bin).length > 0;
    return false;
  }

  function statusText(t) {
    const m = t.mission, p = m.payload;
    if (m.type === 'choice') {
      if (m.multi) return 'Выбрано: ' + t.selected.size + ' из ' + p.options.filter((o) => o.correct).length + ' верных';
      return t.selected.size ? 'Ответ выбран' : 'Выбери один вариант';
    }
    if (m.type === 'label') {
      const n = Object.keys(t.placed).length;
      return 'Подписано: ' + n + ' из ' + p.pins.length;
    }
    if (m.type === 'sequence') return 'Расставлено: ' + t.slots.length + ' из ' + p.items.length;
    if (m.type === 'match') return 'Соединено пар: ' + Object.keys(t.assign).length + ' из ' + p.left.length;
    if (m.type === 'sort') return 'Разложено: ' + Object.keys(t.bin).length + ' из ' + p.items.length;
    return '';
  }

  function isReady(t) {
    const m = t.mission, p = m.payload;
    if (t.solved) return true;
    if (m.type === 'choice') {
      if (m.multi) return t.selected.size === p.options.filter((o) => o.correct).length;
      return t.selected.size === 1;
    }
    if (m.type === 'label') return Object.keys(t.placed).length === p.pins.length;
    if (m.type === 'sequence') return t.slots.length === p.items.length;
    if (m.type === 'match') return Object.keys(t.assign).length === p.left.length;
    if (m.type === 'sort') return Object.keys(t.bin).length === p.items.length;
    return false;
  }

  /* -------- проверка -------- */
  function correctSet(p) {
    return p.options.filter((o) => o.correct).map((o) => o.id);
  }

  function checkTask() {
    if (!task || task.solved) return;
    const t = task, m = t.mission, p = m.payload;
    let ok = false;
    t.mark = null;

    if (m.type === 'choice') {
      const right = correctSet(p);
      if (m.multi) {
        const sel = Array.from(t.selected).sort().join(',');
        ok = sel === right.slice().sort().join(',');
        t.mark = { correct: right, wrong: Array.from(t.selected).filter((id) => right.indexOf(id) === -1) };
      } else {
        const id = Array.from(t.selected)[0];
        ok = right.indexOf(id) !== -1;
        t.mark = { correct: right, wrong: id && right.indexOf(id) === -1 ? [id] : [] };
      }
    }

    if (m.type === 'label') {
      const wrongPins = [];
      p.pins.forEach((pin) => {
        if (t.placed[pin.id] !== pin.id) wrongPins.push(pin.id);
      });
      ok = wrongPins.length === 0;
      t.mark = {
        correctPins: p.pins.filter((pin) => t.placed[pin.id] === pin.id).map((pin) => pin.id),
        wrongPins: wrongPins
      };
    }

    if (m.type === 'sequence') {
      const wrongSlots = [];
      p.correct.forEach((id, i) => { if (t.slots[i] !== id) wrongSlots.push(i); });
      ok = wrongSlots.length === 0 && t.slots.length === p.correct.length;
      t.mark = { wrongSlots: wrongSlots, ok: ok };
    }

    if (m.type === 'match') {
      const wrongLeft = [];
      p.left.forEach((l) => {
        if (t.assign[l.id] !== p.pairs[l.id]) wrongLeft.push(l.id);
      });
      ok = wrongLeft.length === 0 && Object.keys(t.assign).length === p.left.length;
      t.mark = { wrongLeft: wrongLeft, okLeft: p.left.filter((l) => t.assign[l.id] === p.pairs[l.id]).map((l) => l.id) };
    }

    if (m.type === 'sort') {
      const wrongItems = [];
      const badBins = {};
      p.items.forEach((i) => {
        if (t.bin[i.id] !== i.bin) { wrongItems.push(i.id); badBins[i.bin] = true; }
      });
      ok = wrongItems.length === 0 && Object.keys(t.bin).length === p.items.length;
      t.mark = { wrongItems: wrongItems, badBins: Object.keys(badBins) };
    }

    if (ok) solveTask();
    else failTask();
  }

  function refreshCrystals() {
    $$('.chip--crystal').forEach((chip) => {
      chip.innerHTML = '<img src="' + UI_IMG.crystal + '" alt="">' + save.crystals;
    });
  }

  function solveTask() {
    const t = task, m = t.mission;
    t.solved = true;
    t.fb = { type: 'ok', title: 'Отлично!', text: m.explain || 'Задание выполнено верно.' };
    if (!t.awarded) {
      t.awarded = true;
      const beforeCards = save.cards.slice();
      t.reward = awardMission(m);
      t.cardGain = ATLAS.filter((c) => save.cards.indexOf(c.id) !== -1 && beforeCards.indexOf(c.id) === -1);
      if (t.cardGain.length) {
        t.fb.text += ' В атлас добавлена карточка: ' + t.cardGain.map((c) => c.name).join(', ') + '.';
      }
      if (t.reward > 0) {
        t.fb.title = 'Отлично! +' + t.reward + ' кристаллов';
        setTimeout(() => sfx.crystal(), 250);
      }
      refreshCrystals();
      const loc = t.loc;
      const allDone = loc.missions.every((mm) => missionDone(loc, mm.id));
      if (allDone && !save.complete[loc.id]) {
        completeLocation(loc);
        t.locComplete = true;
      }
    }
    sfx.ok();
    paintTask();
  }

  function failTask() {
    const t = task, m = t.mission;
    t.attempts += 1;
    save.attempts += 1;
    persist();
    const base = m.wrong || {
      choice: 'Не всё верно. Подумай ещё раз и измени выбор.',
      label: 'Некоторые подписи не на своих местах. Проверь фиолетовые и зелёные точки.',
      sequence: 'Порядок пока неверный. Вспомни, с чего начинается процесс.',
      match: 'Не все пары верные. Обрати внимание на красные карточки.',
      sort: 'Есть карточки в неправильных группах.',
      animation: 'Ответ неверный. Посмотри наблюдение ещё раз.',
      hotspot: 'Это не то. Попробуй другую точку.',
      quiz: 'Ответ неверный, но это часть обучения.'
    }[m.type] || 'Пока неверно. Попробуй ещё раз.';
    t.fb = { type: 'bad', title: 'Попробуй ещё раз', text: base + (t.attempts >= 2 ? ' Подсказка: ' + m.hint : '') };
    sfx.bad();
    paintTask();
  }

  function paintFeedback() {
    const holder = document.getElementById('feedback-holder');
    if (!holder) return;
    const t = task;
    if (!t || !t.fb) { holder.innerHTML = ''; return; }
    const fb = t.fb;
    const reveal = t.mission.type === 'sequence' && t.mission.payload.reveal && fb.type === 'ok'
      ? '<img class="feedback__reveal" src="' + t.mission.payload.reveal + '" alt="Схема процесса">' : '';
    holder.innerHTML = '<div class="feedback ' + (fb.type === 'ok' ? 'feedback--ok' : 'feedback--bad') + '">' +
      '<div class="feedback__icon">' + (fb.type === 'ok' ? '✓' : '!') + '</div>' +
      '<div class="feedback__body">' +
        '<div class="feedback__title">' + esc(fb.title) + '</div>' +
        '<div class="feedback__text">' + esc(fb.text) + '</div>' + reveal +
      '</div>' +
      '<div class="feedback__actions">' +
        (fb.type === 'ok'
          ? '<button class="btn btn--primary" data-act="next">' + (t.locComplete ? 'Завершить территорию →' : 'Далее →') + '</button>'
          : '<button class="btn btn--gold" data-act="retry">Попробовать снова</button>' +
            '<button class="btn btn--ghost" data-act="hint">💡 Подсказка</button>') +
      '</div>' +
    '</div>';
  }

  /* -------- анимация -------- */
  function startAnimTimer() {
    stopAnimTimer();
    const t = task;
    if (!t || t.mission.type !== 'animation') return;
    const fps = t.mission.payload.fps || 5;
    animTimer = setInterval(() => {
      if (!task || !task.playing) return;
      t.frame = (t.frame + 1) % t.frames.length;
      updateAnimFrame();
    }, 1000 / fps);
  }

  function stopAnimTimer() {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
  }

  function stopAnim() {
    stopAnimTimer();
    if (task) task.playing = false;
  }

  function updateAnimFrame() {
    const img = document.getElementById('anim-frame');
    if (!img || !task) return;
    img.src = task.frames[task.frame];
    $$('.anim__dot').forEach((d, i) => d.classList.toggle('anim__dot--on', i === task.frame));
  }

  /* ============================================================
     ДЕЙСТВИЯ ЗАДАНИЯ
     ============================================================ */
  function onTaskAction(act, el) {
    const t = task;
    if (!t) return;
    const m = t.mission, p = m.payload;

    if (act === 'choice') {
      if (t.solved) return;
      const id = el.dataset.id;
      if (m.multi) {
        if (t.selected.has(id)) t.selected.delete(id); else t.selected.add(id);
        sfx.pick();
      } else {
        t.selected.clear();
        t.selected.add(id);
        sfx.pick();
      }
      t.mark = null;
      paintTask();
      return;
    }

    if (act === 'label-pick') {
      if (t.solved) return;
      const id = el.dataset.label;
      t.activeLabel = t.activeLabel === id ? null : id;
      t.lastTapped = null;
      sfx.click();
      paintTask();
      return;
    }

    if (act === 'pin') {
      if (t.solved) return;
      const pinId = el.dataset.pin;
      if (t.activeLabel) {
        Object.keys(t.placed).forEach((k) => { if (t.placed[k] === t.activeLabel) delete t.placed[k]; });
        t.placed[pinId] = t.activeLabel;
        t.activeLabel = null;
        t.lastTapped = pinId;
        sfx.pick();
      } else if (t.placed[pinId]) {
        delete t.placed[pinId];
        sfx.click();
      } else {
        t.lastTapped = pinId;
        sfx.click();
      }
      t.mark = null;
      paintTask();
      return;
    }

    if (act === 'seq-pick') {
      if (t.solved) return;
      const id = el.dataset.id;
      if (t.slots.indexOf(id) === -1 && t.slots.length < p.items.length) {
        t.slots.push(id);
        t.pool = t.pool.filter((x) => x !== id);
        t.mark = null;
        sfx.pick();
        paintTask();
      }
      return;
    }

    if (act === 'seq-remove') {
      if (t.solved) return;
      const i = Number(el.dataset.index);
      const id = t.slots.splice(i, 1)[0];
      if (id) t.pool.push(id);
      t.mark = null;
      sfx.click();
      paintTask();
      return;
    }

    if (act === 'match-left') {
      if (t.solved) return;
      const id = el.dataset.id;
      if (t.assign[id]) { delete t.assign[id]; }
      t.activeLeft = t.activeLeft === id ? null : id;
      t.mark = null;
      sfx.click();
      paintTask();
      return;
    }

    if (act === 'match-right') {
      if (t.solved) return;
      const rightId = el.dataset.id;
      if (!t.activeLeft) {
        toast('Сначала выбери карточку слева', 'bad');
        return;
      }
      Object.keys(t.assign).forEach((l) => { if (t.assign[l] === rightId) delete t.assign[l]; });
      t.assign[t.activeLeft] = rightId;
      t.activeLeft = null;
      t.mark = null;
      sfx.pick();
      paintTask();
      return;
    }

    if (act === 'sort-item') {
      if (t.solved) return;
      const id = el.dataset.id;
      t.activeItem = t.activeItem === id ? null : id;
      sfx.click();
      paintTask();
      return;
    }

    if (act === 'sort-bin') {
      if (t.solved) return;
      if (!t.activeItem) {
        toast('Сначала выбери карточку', 'bad');
        return;
      }
      t.bin[t.activeItem] = el.dataset.bin;
      t.activeItem = null;
      t.mark = null;
      sfx.pick();
      paintTask();
      return;
    }

    if (act === 'sort-remove') {
      if (t.solved) return;
      delete t.bin[el.dataset.id];
      t.mark = null;
      sfx.click();
      paintTask();
      return;
    }

    if (act === 'anim-toggle') {
      t.playing = !t.playing;
      if (t.playing) startAnimTimer(); else stopAnimTimer();
      paintTask();
      return;
    }

    if (act === 'anim-restart') {
      t.frame = 0;
      t.playing = false;
      stopAnimTimer();
      paintTask();
      sfx.click();
      return;
    }

    if (act === 'anim-answer') {
      if (t.answered) return;
      const idx = Number(el.dataset.id);
      t.answered = true;
      t.answer = idx;
      t.playing = false;
      stopAnimTimer();
      if (idx === p.question.correct) {
        sfx.ok();
        solveTask();
        task.fb = { type: 'ok', title: 'Верно!', text: p.question.explain };
        paintTask();
      } else {
        t.fb = { type: 'bad', title: 'Неверно', text: p.question.explain };
        sfx.bad();
        paintTask();
      }
      return;
    }

    if (act === 'hotspot') {
      if (t.found) return;
      const id = el.dataset.id;
      const target = p.targets.find((x) => x.id === id);
      if (target && target.correct) {
        t.found = true;
        sfx.ok();
        solveTask();
        task.fb = { type: 'ok', title: 'Нашёл!', text: m.explain };
        paintTask();
      } else {
        t.wrongId = id;
        t.fb = { type: 'bad', title: 'Это не она', text: 'Ты выбрал: ' + (target ? target.label : 'другую часть') + '. ' + m.hint };
        sfx.bad();
        paintTask();
      }
      return;
    }

    if (act === 'hint') {
      showHint();
      return;
    }
    if (act === 'check') {
      checkTask();
      paintTask();
      return;
    }
    if (act === 'retry') {
      t.fb = null;
      t.mark = null;
      t.wrongId = null;
      if (m.type === 'animation') { t.answered = false; t.answer = null; t.playing = false; stopAnimTimer(); }
      paintTask();
      return;
    }
    if (act === 'reset-task') {
      resetTask();
      return;
    }
    if (act === 'next') {
      nextStep();
      return;
    }
    if (act === 'quiz-opt') {
      if (t.qAnswered) return;
      const idx = Number(el.dataset.id);
      t.selectedOpt = idx;
      t.qAnswered = true;
      if (idx === p.questions[t.qi].correct) { t.quizCorrect += 1; sfx.ok(); } else { sfx.bad(); }
      paintTask();
      return;
    }
    if (act === 'quiz-next') {
      if (t.qi + 1 < p.questions.length) {
        t.qi += 1;
        t.qAnswered = false;
        t.selectedOpt = null;
        sfx.click();
        paintTask();
      } else {
        t.finished = true;
        solveTask();
        task.fb = {
          type: 'ok',
          title: 'Испытание пройдено: ' + task.quizCorrect + ' из ' + p.questions.length,
          text: task.quizCorrect === p.questions.length ? 'Все ответы верные — отличная работа!' : 'Ошибки разобраны. Можно повторить миссию, чтобы закрепить материал.'
        };
        paintTask();
      }
      return;
    }
  }

  function resetTask() {
    const m = task.mission;
    const fresh = createTask(m, task.loc);
    fresh.attempts = task.attempts;
    fresh.hintsUsed = task.hintsUsed;
    task = fresh;
    sfx.click();
    paintTask();
  }

  function nextStep() {
    const t = task;
    if (!t) return;
    const loc = t.loc;
    if (t.locComplete) {
      task = null;
      go('location', { locId: loc.id });
      openLocationComplete(loc);
      return;
    }
    const idx = loc.missions.findIndex((m) => m.id === t.mission.id);
    let next = null;
    for (let i = idx + 1; i < loc.missions.length; i++) {
      if (!missionDone(loc, loc.missions[i].id)) { next = loc.missions[i]; break; }
    }
    if (!next) next = loc.missions.find((m) => !missionDone(loc, m.id));
    if (next) {
      openMission(loc.id, next.id);
    } else {
      go('location', { locId: loc.id });
    }
  }

  function showHint() {
    const t = task;
    if (!t) return;
    t.hintsUsed += 1;
    save.hints += 1;
    persist();
    openModal(
      '<div class="modal__head"><span class="modal__ico">💡</span><div class="modal__title">Подсказка профессора</div></div>' +
      '<p class="modal__text">' + esc(t.mission.hint) + '</p>' +
      '<div class="modal__actions"><button class="btn btn--primary" data-act="close-modal">Понятно</button></div>',
      'modal--hint'
    );
    sfx.click();
  }

  /* ============================================================
     ЭКРАНЫ: АТЛАС
     ============================================================ */
  let atlasTab = 'all';
  let atlasPeek = false;

  function screenAtlas() {
    const list = ATLAS.filter((c) => {
      if (atlasTab === 'main') return c.kind === 'main';
      if (atlasTab === 'extra') return c.kind === 'extra';
      return true;
    });
    const cards = list.map((c) => {
      const real = save.cards.indexOf(c.id) !== -1;
      const open = real || atlasPeek;
      const thumb = c.thumb || c.img;
      if (!open) {
        return '<div class="atlas-card atlas-card--locked" aria-label="Закрытая карточка">' +
          '<div class="atlas-card__img-wrap"><img class="atlas-card__silhouette" src="' + thumb + '" alt="">' +
          '<div class="atlas-card__lock">🔒</div></div>' +
          '<div class="atlas-card__body"><div class="atlas-card__title">Карточка ' + c.num + '</div>' +
          '<div class="atlas-card__meta">Откроется в экспедиции</div></div></div>';
      }
      return '<button class="atlas-card' + (real ? '' : ' atlas-card--peek') + '" data-act="open-card" data-card="' + c.id + '">' +
        '<span class="atlas-card__img-wrap">' +
          '<span class="atlas-card__flag' + (c.kind === 'extra' ? ' atlas-card__flag--extra' : '') + '">' + (c.kind === 'extra' ? 'доп.' : 'основная') + '</span>' +
          '<img class="atlas-card__img' + (c.thumb ? '' : ' atlas-card__img--card') + '" src="' + thumb + '" alt="' + esc(c.name) + '">' +
        '</span>' +
        '<span class="atlas-card__body"><span class="atlas-card__title">' + esc(c.name) + '</span>' +
        '<span class="atlas-card__meta">' + (real ? esc(c.type) : 'Просмотр · не открыта') + '</span></span></button>';
    }).join('');

    return '<section class="screen screen--atlas">' +
      '<div class="world-bg world-bg--soft"><img src="' + A + 'art/atlas_cards_bg.webp" alt=""></div>' +
      '<div class="screen__inner">' +
        hud({ title: 'Атлас открытий', sub: 'Восстанови коллекцию микромира', back: true, backAct: 'nav', extra: '<span class="chip chip--muted">' + save.cards.length + ' / ' + ATLAS.length + (atlasPeek ? ' · просмотр' : '') + '</span>' }) +
        '<div class="atlas__head">' +
          '<div><h1 class="title-lg">Коллекция организмов</h1>' +
          '<p class="lead muted">Карточки открываются за выполнение миссий. Всего 17 карточек: 11 основных и 6 дополнительных.</p></div>' +
          '<div class="atlas__tabs">' +
            '<button class="tab' + (atlasTab === 'all' ? ' tab--on' : '') + '" data-act="atlas-tab" data-tab="all">Все</button>' +
            '<button class="tab' + (atlasTab === 'main' ? ' tab--on' : '') + '" data-act="atlas-tab" data-tab="main">Основные</button>' +
            '<button class="tab' + (atlasTab === 'extra' ? ' tab--on' : '') + '" data-act="atlas-tab" data-tab="extra">Дополнительные</button>' +
            '<button class="btn btn--sm ' + (atlasPeek ? 'btn--gold' : 'btn--ghost') + '" data-act="atlas-peek">' + (atlasPeek ? '👁 Все карточки: вкл' : '👁 Показать все карточки') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="atlas__grid">' + cards + '</div>' +
        '<p class="muted" style="font-size:.88em">' + (atlasPeek
          ? 'Режим просмотра: показаны все 17 карточек. Прогресс не меняется — чтобы открыть карточку в экспедиции, выполни её миссию.'
          : '🔒 Закрытые карточки можно посмотреть кнопкой «Показать все карточки». Открытые в экспедиции карточки сохраняются.') + '</p>' +
      '</div>' +
    '</section>';
  }

  function openCard(id) {
    const c = cardById(id);
    const real = save.cards.indexOf(id) !== -1;
    if (!c || (!real && !atlasPeek)) return;
    const visual = c.tpl
      ? '<div class="tpl-card" style="background-image:url(' + c.img + ')">' +
          '<div class="tpl-medal">' + c.overlay.num + '</div>' +
          '<div class="tpl-title">' + esc(c.overlay.title) + '<small>' + esc(c.overlay.sub) + '</small></div>' +
          '<div class="tpl-rows">' + c.overlay.rows.map((r) => '<div class="tpl-row"><span>' + r + '</span></div>').join('') + '</div>' +
        '</div>'
      : '<img class="card-detail__img" src="' + c.img + '" alt="' + esc(c.name) + '">';

    openModal(
      '<div class="modal__head"><span class="modal__ico">📖</span><div class="modal__title">Карточка ' + c.num + ' · ' + (c.kind === 'extra' ? 'дополнительная' : 'основная') + '</div></div>' +
      '<div class="card-detail">' +
        '<div class="card-detail__visual">' + visual + '</div>' +
        '<div class="card-detail__text">' +
          '<div><div class="card-detail__name">' + esc(c.name) + '</div><div class="card-detail__latin">' + esc(c.latin) + '</div></div>' +
          '<p class="card-detail__desc">' + esc(c.desc) + '</p>' +
          '<div class="detail-rows">' +
            '<div class="detail-row"><dt>Тип и класс</dt><dd>' + esc(c.type) + '</dd></div>' +
            '<div class="detail-row"><dt>Среда обитания</dt><dd>' + esc(c.habitat) + '</dd></div>' +
            '<div class="detail-row"><dt>Особенности</dt><dd>' + esc(c.features) + '</dd></div>' +
          '</div>' +
          '<div class="detail-fact"><span>💡</span><span><b>Интересный факт.</b> ' + esc(c.fact) + '</span></div>' +
          '<div class="card-detail__source">' + (real ? esc(c.source) : 'Режим просмотра · карточка ещё не открыта в экспедиции') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="modal__actions"><button class="btn btn--primary" data-act="close-modal">Закрыть</button></div>',
      'modal--wide'
    );
    sfx.click();
  }

  /* ============================================================
     ЛАБОРАТОРИЯ
     ============================================================ */
  function screenLab() {
    const org = LAB.find((o) => o.id === labSel.id) || LAB[0];
    const pin = org.pins.find((p) => p.id === labSel.pin) || null;
    const pins = org.pins.map((p, i) =>
      '<button class="pin' + (labSel.pin === p.id ? ' pin--active' : '') + '" style="left:' + p.x + '%;top:' + p.y + '%" data-act="lab-pin" data-id="' + p.id + '" aria-label="' + esc(p.label) + '">' + (i + 1) + '</button>'
    ).join('');
    const parts = org.pins.map((p, i) =>
      '<button class="lab-part' + (labSel.pin === p.id ? ' lab-part--on' : '') + '" data-act="lab-pin" data-id="' + p.id + '"><b>' + (i + 1) + '</b> ' + esc(p.label) + '</button>'
    ).join('');

    const tabs = LAB.map((o) =>
      '<button class="tab' + (o.id === org.id ? ' tab--on' : '') + '" data-act="lab-org" data-id="' + o.id + '">' + esc(o.name) + '</button>'
    ).join('');

    const animBlock = org.anims.length ? (
      '<div class="panel panel--soft panel--pad">' +
        '<div class="eyebrow">Наблюдения</div>' +
        '<div class="lab__anims" style="margin:10px 0 12px">' +
          org.anims.map((a, i) => '<button class="tab' + (i === labSel.anim ? ' tab--on' : '') + '" data-act="lab-anim" data-i="' + i + '">' + esc(a.label) + '</button>').join('') +
        '</div>' +
        '<div class="lab-anim" id="lab-anim-slot"></div>' +
      '</div>'
    ) : '';

    return '<section class="screen screen--lab">' +
      '<div class="world-bg world-bg--soft"><img src="' + A + 'art/atlas_bg.webp" alt=""></div>' +
      '<div class="screen__inner">' +
        hud({ title: 'Лаборатория', sub: 'Свободное изучение организмов', back: true, backAct: 'nav', extra: '<span class="chip chip--muted">🔬 микроскоп</span>' }) +
        '<div class="atlas__head">' +
          '<div><h1 class="title-lg">Рассмотри клетку</h1>' +
          '<p class="lead muted">Нажимай на кружки на модели или на список частей — узнаешь, как устроен организм.</p></div>' +
          '<div class="atlas__tabs">' + tabs + '</div>' +
        '</div>' +
        '<div class="lab__grid">' +
          '<div>' +
            '<div class="label-stage" style="border-radius:22px;--ar:' + arFor(org.model) + '">' +
              '<img class="label-stage__img" src="' + org.model + '" alt="' + esc(org.name) + '">' + pins +
            '</div>' +
            '<p class="lab-hotspots-note" style="margin-top:8px">' + esc(org.caption) + '</p>' +
          '</div>' +
          '<div class="lab-info">' +
            '<div class="panel panel--pad" id="lab-info-panel">' + labInfoHTML(org, pin) + '</div>' +
            '<div class="panel panel--soft panel--pad">' +
              '<div class="eyebrow">Части клетки</div>' +
              '<div class="lab-parts" style="margin-top:10px">' + parts + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        animBlock +
      '</div>' +
    '</section>';
  }

  function labInfoHTML(org, pin) {
    if (pin) {
      return '<div class="eyebrow">' + esc(org.name) + '</div>' +
        '<h2 class="title-md" style="margin:8px 0 6px">' + esc(pin.label) + '</h2>' +
        '<p class="modal__text">' + esc(pin.info) + '</p>';
    }
    return '<div class="eyebrow">' + esc(org.name) + ' · ' + esc(org.tag) + '</div>' +
      '<h2 class="title-md" style="margin:8px 0 6px">Нажми на кружок на модели</h2>' +
      '<div class="lab-facts" style="margin-top:10px">' + org.facts.map((f) => '<div class="lab-fact">' + esc(f) + '</div>').join('') + '</div>';
  }

  function selectLabPin(id) {
    labSel.pin = labSel.pin === id ? null : id;
    const org = LAB.find((o) => o.id === labSel.id);
    const pin = org.pins.find((p) => p.id === labSel.pin) || null;
    const panel = document.getElementById('lab-info-panel');
    if (panel) panel.innerHTML = labInfoHTML(org, pin);
    $$('.lab-stage .pin').forEach((el) => el.classList.toggle('pin--active', el.dataset.id === labSel.pin));
    $$('.lab-part').forEach((el) => el.classList.toggle('lab-part--on', el.dataset.id === labSel.pin));
    sfx.click();
  }

  function mountLabPlayer() {
    if (labPlayerTimer) { clearInterval(labPlayerTimer); labPlayerTimer = null; }
    const org = LAB.find((o) => o.id === labSel.id);
    const slot = document.getElementById('lab-anim-slot');
    if (!org || !org.anims.length || !slot) return;
    const anim = org.anims[labSel.anim] || org.anims[0];
    slot.innerHTML = '<div class="anim__stage' + (anim.small ? ' anim__stage--small' : '') + '">' +
      '<span class="anim__badge">' + esc(anim.label) + '</span>' +
      '<img id="lab-anim-frame" class="anim__frame' + (anim.small ? ' anim__frame--small' : '') + '" src="' + anim.frames[0] + '" alt="">' +
      '</div>' +
      '<div class="anim__controls">' +
        '<button class="btn btn--sm btn--gold" id="lab-play">▶ Запустить</button>' +
        '<div class="anim__dots" id="lab-dots">' + anim.frames.map((f, i) => '<span class="anim__dot' + (i === 0 ? ' anim__dot--on' : '') + '"></span>').join('') + '</div>' +
      '</div>';
    let i = 0, playing = false;
    const img = document.getElementById('lab-anim-frame');
    const btn = document.getElementById('lab-play');
    const dots = $$('#lab-dots .anim__dot');
    const tick = () => {
      i = (i + 1) % anim.frames.length;
      img.src = anim.frames[i];
      dots.forEach((d, k) => d.classList.toggle('anim__dot--on', k === i));
    };
    btn.addEventListener('click', () => {
      playing = !playing;
      btn.textContent = playing ? '⏸ Пауза' : '▶ Запустить';
      if (playing) labPlayerTimer = setInterval(tick, 1000 / (anim.fps || 5));
      else { clearInterval(labPlayerTimer); labPlayerTimer = null; }
      sfx.click();
    });
    anim.frames.forEach((src) => { const im = new Image(); im.src = src; });
  }

  /* ============================================================
     НАГРАДЫ
     ============================================================ */
  function screenRewards() {
    const badgeList = LOCATIONS.map((loc, i) => {
      const got = save.badges.indexOf(loc.id) !== -1;
      const b = BADGES[loc.id];
      return '<div class="badge-item' + (got ? '' : ' badge-item--locked') + '">' +
        '<img class="badge-item__img" src="' + b.img + '" alt="">' +
        '<div class="badge-item__title">' + esc(got ? b.title : 'Не получен') + '</div>' +
        '<div class="badge-item__sub">' + (got ? b.sub : loc.name) + '</div></div>';
    }).join('') +
      '<div class="badge-item' + (save.finished ? '' : ' badge-item--locked') + '">' +
        '<img class="badge-item__img" src="' + BADGES.master.img + '" alt="">' +
        '<div class="badge-item__title">' + (save.finished ? BADGES.master.title : 'Не получен') + '</div>' +
        '<div class="badge-item__sub">Заверши все 5 территорий</div></div>';

    const rows = LOCATIONS.map((loc) => {
      const done = (save.done[loc.id] || []).length;
      const pct = Math.round(done / loc.missions.length * 100);
      return '<div class="loc-progress-row" style="--c:' + loc.accent + '">' +
        '<span class="loc-progress-row__name">' + esc(loc.name) + '</span>' +
        '<span class="muted">' + done + '/' + loc.missions.length + '</span>' +
        '<span class="loc-progress-row__bar"><i style="width:' + pct + '%"></i></span></div>';
    }).join('');

    return '<section class="screen screen--rewards">' +
      '<div class="world-bg world-bg--soft"><img src="' + A + 'art/victory.webp" alt=""></div>' +
      '<div class="screen__inner">' +
        hud({ title: 'Награды и прогресс', sub: 'Твои достижения в микромире', back: true, backAct: 'nav' }) +
        '<div class="rewards__grid">' +
          '<div style="display:flex;flex-direction:column;gap:16px">' +
            '<div class="reward-total"><img src="' + UI_IMG.chest + '" alt="">' +
              '<div><div class="muted" style="font-size:.85em">Собрано кристаллов</div><div class="reward-total__num">' + save.crystals + '</div></div></div>' +
            '<div class="panel panel--pad">' +
              '<div class="eyebrow">Прогресс по территориям</div>' +
              '<div class="location-progress" style="margin-top:14px">' + rows + '</div>' +
            '</div>' +
            '<div class="panel panel--soft panel--pad">' +
              '<div class="eyebrow">Статистика</div>' +
              '<div class="lab-facts" style="margin-top:10px">' +
                '<div class="lab-fact">Заданий выполнено: ' + completedMissions() + ' из ' + totalMissions + '</div>' +
                '<div class="lab-fact">Карточек в атласе: ' + save.cards.length + ' из ' + ATLAS.length + '</div>' +
                '<div class="lab-fact">Подсказок использовано: ' + save.hints + '</div>' +
                '<div class="lab-fact">Попыток проверки: ' + save.attempts + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="panel panel--pad">' +
            '<div class="eyebrow">Значки и медали</div>' +
            '<div class="badge-grid" style="margin-top:14px">' + badgeList + '</div>' +
            '<p class="muted" style="margin-top:14px;font-size:.86em">Значок выдаётся за прохождение территории и её итогового испытания.</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ============================================================
     ФИНАЛ
     ============================================================ */
  function screenFinale() {
    const missions = completedMissions();
    return '<section class="screen art-screen screen--finale">' +
      '<div class="art-stage" style="--ar:1672/941">' +
        '<img class="art-bg" src="' + A + 'art/victory.webp" alt="Экспедиция завершена: мальчик-исследователь и профессор Микро">' +
        '<button class="hotspot hotspot--pill" style="left:7%;top:82.4%;width:27%;height:12%" data-act="nav" data-to="atlas" aria-label="Атлас открытий"></button>' +
        '<button class="hotspot hotspot--pill" style="left:35.5%;top:82.4%;width:29%;height:12%" data-act="restart-confirm" aria-label="Пройти ещё раз"></button>' +
        '<button class="hotspot hotspot--pill" style="left:65.5%;top:82.4%;width:26.5%;height:12%" data-act="nav" data-to="menu" aria-label="В главное меню"></button>' +
      '</div>' +
      '<div class="finale-panel">' +
        '<div class="finale-panel__stats">' +
          '<div class="finale-stat"><b>' + save.crystals + '</b><span>кристаллов</span></div>' +
          '<div class="finale-stat"><b>' + save.cards.length + '/' + ATLAS.length + '</b><span>карточек</span></div>' +
          '<div class="finale-stat"><b>' + missions + '/' + totalMissions + '</b><span>заданий</span></div>' +
          '<div class="finale-stat"><b>' + save.badges.length + '/5</b><span>медалей</span></div>' +
        '</div>' +
        '<div class="finale-panel__actions">' +
          '<button class="btn btn--primary" data-act="nav" data-to="map">К карте</button>' +
          '<button class="btn btn--ghost" data-act="nav" data-to="atlas">Открыть атлас</button>' +
          '<button class="btn btn--ghost" data-act="restart-confirm">↻ Пройти заново</button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ============================================================
     МОДАЛЬНЫЕ ОКНА
     ============================================================ */
  function openModal(html, cls) {
    modalRoot.innerHTML = '<div class="modal ' + (cls || '') + '" role="dialog" aria-modal="true">' +
      '<button class="modal__close" data-act="close-modal" aria-label="Закрыть">✕</button>' + html + '</div>';
    modalRoot.hidden = false;
    const focusBtn = modalRoot.querySelector('button');
    if (focusBtn) focusBtn.focus({ preventScroll: true });
  }

  function closeModal() {
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
  }

  function openLocationComplete(loc) {
    const next = LOCATIONS[locIndex(loc.id) + 1];
    const gotCards = (loc.bonusCards || []).map(cardById).filter((c) => c && save.cards.indexOf(c.id) !== -1);
    const isLast = !next;
    openModal(
      '<div class="complete">' +
        '<img class="complete__badge" src="' + BADGES[loc.id].img + '" alt="Медаль">' +
        '<div class="eyebrow">Территория ' + loc.num + ' из 5</div>' +
        '<h2 class="title-lg">' + esc(loc.name) + ' пройдена!</h2>' +
        '<p class="modal__text">' + esc(loc.finalWord) + '</p>' +
        '<div class="complete__stats">' +
          '<span class="pill">+' + 30 + ' кристаллов</span>' +
          '<span class="pill">Медаль: ' + esc(BADGES[loc.id].title) + '</span>' +
          '<span class="pill">Заданий: ' + loc.missions.length + '</span>' +
        '</div>' +
        (gotCards.length ? '<div class="complete__cards">Новые карточки: ' + gotCards.map((c) => '<b>' + esc(c.name) + '</b>').join(', ') + '</div>' : '') +
        '<div class="modal__actions" style="justify-content:center">' +
          '<button class="btn btn--ghost" data-act="close-modal">Остаться здесь</button>' +
          (isLast
            ? '<button class="btn btn--gold" data-act="go-finale">Финал экспедиции →</button>'
            : '<button class="btn btn--primary" data-act="go-next-loc" data-loc="' + next.id + '">Дальше: ' + esc(next.name) + ' →</button>') +
        '</div>' +
      '</div>',
      'modal--complete'
    );
    sfx.win();
  }

  function openConcepts() {
    const cards = CONCEPTS.map((c) =>
      '<div class="concept-card"><img src="' + c.img + '" alt="' + esc(c.title) + '">' +
        '<div class="concept-card__body"><div class="concept-card__title">' + esc(c.title) + '</div>' +
        '<div class="concept-card__note">' + esc(c.note) + '</div></div></div>'
    ).join('');
    openModal(
      '<div class="modal__head"><span class="modal__ico">🖼</span><div class="modal__title">Прототипы экранов</div></div>' +
      '<p class="modal__text" style="margin-bottom:14px">Семь исходных красочных концептов из комплекта и финальное меню игры. Именно на них опирается оформление: карта, задания, атлас, лаборатория, награды и финал. Прототип с девочкой в игре сознательно не используется — герой мальчик.</p>' +
      '<div class="concept-grid">' + cards + '</div>' +
      '<div class="modal__actions"><button class="btn btn--primary" data-act="close-modal">Закрыть</button></div>',
      'modal--wide'
    );
    sfx.click();
  }

  function openSettings() {
    const soundOn = save.settings.sound;
    openModal(
      '<div class="modal__head"><span class="modal__ico">⚙</span><div class="modal__title">Настройки</div></div>' +
      '<div class="settings-rows">' +
        '<div class="settings-row"><div><b>Звук</b><div class="muted">Короткие сигналы на действия</div></div>' +
          '<button class="btn btn--sm sound-modal ' + (soundOn ? 'btn--primary' : 'btn--ghost') + '" data-act="toggle-sound">' + (soundOn ? 'Звук: включён' : 'Звук: выключен') + '</button></div>' +
        '<div class="settings-row"><div><b>Сбросить прогресс</b><div class="muted">Кристаллы, карточки и пройденные миссии удалятся</div></div>' +
          '<button class="btn btn--sm btn--danger" data-act="restart-confirm">Сбросить</button></div>' +
        '<div class="settings-row"><div><b>О игре</b><div class="muted">«Микромир: Тайны одной капли» — учебная игра по биологии для 8 класса, глава «Простейшие» (§15–17). Работает офлайн.</div></div></div>' +
        '<div class="settings-row"><div><b>Автор и сообщество</b><div class="muted">Овчинникова В.С. · ВКонтакте: <a class="inline-link" href="https://vk.ru/uchikopilka" target="_blank" rel="noopener noreferrer">vk.ru/uchikopilka</a> — сообщество «Учи-копилка»</div></div></div>' +
        '<div class="settings-row"><div><b>Прототипы экранов</b><div class="muted">8 исходных красочных концептов: меню, карта, атлас, лаборатория, награды…</div></div>' +
          '<button class="btn btn--sm btn--ghost" data-act="open-concepts">Открыть</button></div>' +
      '</div>' +
      '<div class="modal__actions"><button class="btn btn--primary" data-act="close-modal">Готово</button></div>',
      'modal--settings'
    );
  }

  function confirmRestart() {
    openModal(
      '<div class="modal__head"><span class="modal__ico">⚠️</span><div class="modal__title">Начать заново?</div></div>' +
      '<p class="modal__text">Весь прогресс — кристаллы, открытые карточки и пройденные территории — будет удалён. Это действие нельзя отменить.</p>' +
      '<div class="modal__actions">' +
        '<button class="btn btn--ghost" data-act="close-modal">Отмена</button>' +
        '<button class="btn btn--danger" data-act="do-restart">Да, начать заново</button>' +
      '</div>',
      'modal--confirm'
    );
  }

  function doRestart() {
    save = freshSave();
    save.started = true;
    persist();
    atlasTab = 'all';
    labSel = { id: 'amoeba', pin: null, anim: 0 };
    closeModal();
    go('map');
    toast('Новая экспедиция начата', 'ok');
    sfx.win();
  }

  /* ============================================================
     ОБРАБОТЧИКИ
     ============================================================ */
  function toggleSound() {
    save.settings.sound = !save.settings.sound;
    persist();
    if (save.settings.sound) sfx.click();
    $$('.sound-btn').forEach((b) => { b.innerHTML = soundIcon(); });
    const modalBtn = modalRoot.querySelector('.sound-modal');
    if (modalBtn) {
      modalBtn.className = 'btn btn--sm sound-modal ' + (save.settings.sound ? 'btn--primary' : 'btn--ghost');
      modalBtn.textContent = save.settings.sound ? 'Звук: включён' : 'Звук: выключен';
    }
  }

  document.addEventListener('click', function (e) {
    if (e.target === modalRoot) { closeModal(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;

    // модальное окно: клик по подложке
    if (act === 'modal-backdrop') { closeModal(); return; }

    switch (act) {
      case 'start':
        if (save.started) { confirmRestart(); return; }
        save.started = true;
        persist();
        go('map');
        toast('Экспедиция началась!', 'ok');
        sfx.win();
        return;
      case 'continue':
        save.started = true;
        persist();
        go('map');
        return;
      case 'menu-play':
        if (!save.started) {
          save.started = true;
          persist();
          toast('Экспедиция началась!', 'ok');
          sfx.win();
        }
        go('map');
        return;
      case 'fullscreen':
        try {
          const doc = document;
          const el = doc.documentElement;
          const active = isFullscreen();
          let action = null;
          if (active) {
            const exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.msExitFullscreen;
            action = exit ? exit.call(doc) : null;
          } else {
            const request = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
            action = request ? request.call(el) : null;
            if (!request) toast('Этот браузер не поддерживает полноэкранный режим', 'bad');
          }
          if (action && action.catch) action.catch(() => toast('Браузер не разрешил полноэкранный режим', 'bad'));
        } catch (e) {
          toast('Браузер не разрешил полноэкранный режим', 'bad');
        }
        setTimeout(updateFullscreenUI, 200);
        return;
      case 'open-concepts':
        openConcepts();
        return;
      case 'nav':
        closeModal();
        go(el.dataset.to);
        sfx.click();
        return;
      case 'open-loc':
        openLocation(el.dataset.loc);
        sfx.click();
        return;
      case 'open-mission':
        closeModal();
        openMission(el.dataset.loc, el.dataset.mid);
        sfx.click();
        return;
      case 'back-loc':
        stopAnim();
        task = null;
        go('location', { locId: view.locId });
        return;
      case 'toggle-sound':
        toggleSound();
        return;
      case 'settings':
        openSettings();
        return;
      case 'close-modal':
        closeModal();
        return;
      case 'go-next-loc':
        closeModal();
        openLocation(el.dataset.loc);
        return;
      case 'go-finale':
        closeModal();
        save.finished = true;
        persist();
        go('finale');
        return;
      case 'restart-confirm':
        confirmRestart();
        return;
      case 'do-restart':
        doRestart();
        return;
      case 'atlas-tab':
        atlasTab = el.dataset.tab;
        render();
        sfx.click();
        return;
      case 'atlas-peek':
        atlasPeek = !atlasPeek;
        render();
        sfx.click();
        return;
      case 'open-card':
        openCard(el.dataset.card);
        return;
      case 'lab-org':
        labSel = { id: el.dataset.id, pin: null, anim: 0 };
        render();
        sfx.click();
        return;
      case 'lab-pin':
        selectLabPin(el.dataset.id);
        return;
      case 'lab-anim':
        labSel.anim = Number(el.dataset.i);
        render();
        sfx.click();
        return;
      case 'hint':
        showHint();
        return;
      default:
        if (view.name === 'task') onTaskAction(act, el);
    }
  });

  document.addEventListener('fullscreenchange', updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modalRoot.hidden) { closeModal(); return; }
      if (view.name === 'task') { stopAnim(); task = null; go('location', { locId: view.locId }); }
    }
  });

  /* ============================================================
     ХЕШ-НАВИГАЦИЯ (для тестов и прямых ссылок)
     ============================================================ */
  function applyHash() {
    const raw = decodeURIComponent((location.hash || '').replace(/^#/, ''));
    if (!raw) return false;
    const [key, val] = raw.split('=');
    if (key === 'menu') { go('menu'); return true; }
    if (key === 'map') { go('map'); return true; }
    if (key === 'atlas') { go('atlas'); return true; }
    if (key === 'rewards') { go('rewards'); return true; }
    if (key === 'finale') { go('finale'); return true; }
    if (key === 'lab') { go('lab', { labId: val || 'amoeba' }); return true; }
    if (key === 'loc') { const l = locById(val); if (l) { go('location', { locId: l.id }); return true; } }
    if (key === 'task') {
      const parts = val.split(':');
      const l = locById(parts[0]);
      if (l && l.missions.some((m) => m.id === parts[1])) { openMission(l.id, parts[1]); return true; }
    }
    return false;
  }

  window.addEventListener('hashchange', function () {
    if (!applyHash()) { /* оставляем текущий экран */ }
  });

  /* ============================================================
     СТАРТ
     ============================================================ */
  makeBubbles();

  if (!save.started) {
    // первый запуск: показываем меню
    if (!applyHash()) render();
  } else {
    if (!applyHash()) render();
  }
})();
