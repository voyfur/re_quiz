/**
 * Race Expert - Custom Multi-Sport Box Builder
 * Supports: Running, Cycling, Triathlon, Gym & Fitness, Hiking & Outdoor (ЇDLO)
 * Authentic Light Theme for Race Expert Store
 * Reactive Frontend & OpenCart Multi-Add Integration
 */

(function () {
  'use strict';

  const API_BASE = window.location.pathname.startsWith('/quiz') ? '/quiz' : '';

  // Sport Metadata & Configurations
  const SPORT_SLOT_META = {
    running: [
      { key: 'energy', title: 'Енергія та вуглеводи', icon: '⚡', desc: 'Основне паливо для підтримки темпу' },
      { key: 'hydration', title: 'Гідратація та солі', icon: '💧', desc: 'Захист від судом і втрати мінералів' },
      { key: 'gear', title: 'Бігове спорядження', icon: '🎒', desc: 'Комфортне перенесення та захист' },
      { key: 'care_recovery', title: 'Догляд та відновлення', icon: '🛡️', desc: 'Захист шкіри, зв’язок та релаксація м’язів' }
    ],
    cycling: [
      { key: 'energy', title: 'Енергія та батончики', icon: '⚡', desc: 'Вуглеводи для стабільного каденсу в сідлі' },
      { key: 'hydration', title: 'Гідратація та електроліти', icon: '💧', desc: 'Ізотоніки у флягу та солі від судом' },
      { key: 'gear', title: 'Велофляги та спорядження', icon: '🚴', desc: 'Зручні фляги для тривалого педалювання' },
      { key: 'care_recovery', title: 'Догляд за сідлом (Chamois) та рекавері', icon: '🛡️', desc: 'Крем Chamois Butt’r та м’язове відновлення' }
    ],
    triathlon: [
      { key: 'energy', title: 'Гідрогелі та енергія', icon: '⚡', desc: 'Легке ковтання у транзитних зонах T1/T2' },
      { key: 'hydration', title: 'Електроліти проти судом', icon: '💧', desc: 'Захист литок у холодній воді та на вело' },
      { key: 'gear', title: 'Стартове спорядження', icon: '🏊🚴', desc: 'Пояс для номера та фляги для транзитки' },
      { key: 'care_recovery', title: 'TRISWIM та рекавері', icon: '🛡️', desc: 'Захист від хлору, натертостей гідрокостюма та регенерація' }
    ],
    gym: [
      { key: 'energy', title: 'Енергія та передтрени', icon: '⚡', desc: 'Фокус, витривалість та пампінг у залі' },
      { key: 'hydration', title: 'Гідратація та BCAA', icon: '💧', desc: 'Захист м’язів від катаболізму під час підходів' },
      { key: 'gear', title: 'Спортивний шейкер', icon: '🥤', desc: 'Змішування протеїнових коктейлів без грудочок' },
      { key: 'care_recovery', title: 'Протеїн, креатин та рекавері', icon: '💪', desc: 'Анаболічне вікно, ріст силових та синтез білка' }
    ],
    outdoor: [
      { key: 'energy', title: 'Сублімати ЇDLO (гаряче)', icon: '🍲', desc: 'Калорійні супи, сніданки та обіди прямо в пакеті' },
      { key: 'hydration', title: 'Гідратація та чай / кава', icon: '☕', desc: 'Мінералізація води, електроліти та напій у таборі' },
      { key: 'gear', title: 'Трекінгове спорядження', icon: '🎒', desc: 'Шкарпетки RE із зональним ущільненням та фляги' },
      { key: 'care_recovery', title: 'Джерки ЇDLO (білок) та догляд', icon: '🥩', desc: 'Сушене м’ясо на привалах та магній для натруджених ніг' }
    ],
    sleep: [
      { key: 'energy', title: 'Вечірня база для сну та ЦНС', icon: '🌙', desc: 'Біодоступний магній гліцинат / треонат або ZMA перед сном' },
      { key: 'hydration', title: 'Вечірній ритуал та антистрес', icon: '🍵', desc: 'Заспокійливі напої та адаптогени (0 мг кофеїну)' },
      { key: 'care_recovery', title: 'Ранкова підтримка та відновлення', icon: '☀️', desc: 'Вітамін D3 зранку, Омега-3 та амінокислотний захист' }
    ]
  };

  function getSlotMeta(sport, userInputs) {
    const inp = userInputs || {};
    if (sport === 'cycling' && inp.saddle_comfort === false) {
      return SPORT_SLOT_META.cycling.map((s) =>
        s.key === 'care_recovery'
          ? { key: 'care_recovery', title: 'Відновлення м’язів та магній', icon: '🛡️', desc: 'Швидке відновлення м’язових волокон після заїзду' }
          : s
      );
    }
    if (sport === 'triathlon') {
      const isSwim = inp.format === 'swim';
      const noWetsuit = inp.wetsuit_care === false;
      return SPORT_SLOT_META.triathlon.map((s) => {
        if (s.key === 'energy' && isSwim) {
          return { key: 'energy', title: 'Гідрогелі та енергія', icon: '⚡', desc: 'Паливо перед запливом та одразу після фінішу' };
        }
        if (s.key === 'hydration' && isSwim) {
          return { key: 'hydration', title: 'Електроліти проти судом', icon: '💧', desc: 'Захист литок у відкритій та прохолодній воді' };
        }
        if (s.key === 'gear' && isSwim) {
          return { key: 'gear', title: 'Спорядження для запливу', icon: '🏊', desc: 'Зручна фляга на березі до та після старту' };
        }
        if (s.key === 'care_recovery' && noWetsuit) {
          return { key: 'care_recovery', title: isSwim ? 'Відновлення після запливу' : 'Відновлення після старту', icon: '🛡️', desc: 'М’язова регенерація після навантаження' };
        }
        return s;
      });
    }
    if (sport === 'gym') {
      return SPORT_SLOT_META.gym.map((s) => {
        if (s.key === 'energy' && inp.pre_workout_boost === 'none') {
          return { key: 'energy', title: 'Перекус та білкова підтримка', icon: '🍫', desc: 'Корисний протеїновий перекус без стимуляторів (0 мг кофеїну)' };
        }
        if (s.key === 'energy' && inp.pre_workout_boost === 'beta_alanine') {
          return { key: 'energy', title: 'Витривалість без кофеїну', icon: '💪', desc: 'Бета-аланін для роботи м’язів без стимуляції ЦНС' };
        }
        if (s.key === 'care_recovery') {
          if (inp.goal === 'lean') {
            return { key: 'care_recovery', title: 'Ізолят, L-карнітин та рекавері', icon: '🔥', desc: 'Захист сухих м’язів та жировий обмін при дефіциті' };
          }
          if (inp.goal === 'tone') {
            return { key: 'care_recovery', title: 'Протеїн, вітаміни та відновлення', icon: '💪', desc: 'Підтримка тонусу, імунітету та щоденного балансу' };
          }
        }
        return s;
      });
    }
    if (sport === 'outdoor') {
      const is1Day = inp.duration === '1day';
      const isWarm = inp.weather === 'warm';
      const isVegan = inp.dietary === 'vegan';
      return SPORT_SLOT_META.outdoor.map((s) => {
        if (s.key === 'hydration' && is1Day) {
          return { key: 'hydration', title: 'Гідратація та електроліти', icon: '💧', desc: 'Мінералізація питної води у флязі на денному маршруті' };
        }
        if (s.key === 'gear' && isWarm) {
          return { key: 'gear', title: 'Фляга та гідратаційне спорядження', icon: '💧', desc: 'Зручна ємність для води на теплому маршруті' };
        }
        if (s.key === 'care_recovery' && isVegan) {
          return { key: 'care_recovery', title: 'Рослинне відновлення ЇDLO та догляд', icon: '🌱', desc: '100% рослинний перекус та магній для натруджених ніг' };
        }
        return s;
      });
    }
    return SPORT_SLOT_META[sport] || SPORT_SLOT_META['running'];
  }

  const SPORT_BADGES = {
    running: '🏃 Біг (456 товарів)',
    cycling: '🚴 Велоспорт (38 товарів)',
    triathlon: '🏊🚴 Триатлон (34 товари)',
    gym: '🏋️ Фітнес / Зал (43 товари)',
    outdoor: '🏕️ Походи (ЇDLO) (32 товари)',
    sleep: '🌙 Сон та відновлення (27 товарів)'
  };

  const TRIATHLON_TIER_PRICES = {
    swim: { economy: 'до 1 200 ₴', standard: 'до 1 800 ₴', premium: 'від 2 600+ ₴' },
    sprint: { economy: 'до 1 600 ₴', standard: 'до 2 500 ₴', premium: 'від 4 000+ ₴' },
    half: { economy: 'до 2 500 ₴', standard: 'до 4 200 ₴', premium: 'від 6 500+ ₴' },
    full: { economy: 'до 3 500 ₴', standard: 'до 6 000 ₴', premium: 'від 8 500+ ₴' }
  };

  const OUTDOOR_TIER_PRICES = {
    '1day': { economy: 'до 900 ₴', standard: 'до 1 400 ₴', premium: 'від 2 000+ ₴' },
    weekend: { economy: 'до 2 500 ₴', standard: 'до 3 800 ₴', premium: 'від 5 500+ ₴' },
    expedition: { economy: 'до 3 500 ₴', standard: 'до 5 500 ₴', premium: 'від 7 500+ ₴' }
  };

  const RUNNING_TIER_PRICES = {
    '10k': {
      economy: 'до 900 ₴',
      standard: 'до 1 500 ₴',
      premium: 'від 2 200+ ₴'
    },
    '21k': {
      economy: 'до 1 200 ₴',
      standard: 'до 2 000 ₴',
      premium: 'від 2 800+ ₴'
    },
    '42k': {
      economy: 'до 2 800 ₴',
      standard: 'до 3 800 ₴',
      premium: 'від 4 500+ ₴'
    },
    'trail': {
      economy: 'до 3 000 ₴',
      standard: 'до 4 500 ₴',
      premium: 'від 5 500+ ₴'
    },
    'ultra': {
      economy: 'до 3 000 ₴',
      standard: 'до 4 500 ₴',
      premium: 'від 5 500+ ₴'
    }
  };

  function syncRunningDistanceUI(dist) {
    const isShort10k = dist === '10k';
    const isTrail = dist === 'trail';
    const isRainy = state.answers.weather === 'rainy';
    const chafingCard = el('body-concern-chafing-card');
    const chafingInput = el('body-concern-chafing-checkbox');
    const hideChafing = isShort10k && !isRainy;
    if (chafingCard) chafingCard.classList.toggle('hidden', hideChafing);
    if (hideChafing && chafingInput) chafingInput.checked = false;

    const flaskCard = el('gear-flask-card');
    const flaskInput = el('gear-flask-checkbox');
    if (flaskCard) flaskCard.classList.toggle('hidden', isShort10k);
    if (flaskInput) {
      if (isShort10k) flaskInput.checked = false;
      else flaskInput.checked = isTrail;
    }

    const beltInput = el('gear-belt-checkbox');
    if (beltInput) {
      beltInput.checked = (!isShort10k && !isTrail);
    }
  }

  function syncRunningStomachUI(stomach) {
    const isVegan = stomach === 'vegan';
    const jointsCard = el('body-concern-joints-card');
    const jointsInput = el('body-concern-joints-checkbox');
    if (jointsCard) jointsCard.classList.toggle('hidden', isVegan);
    if (isVegan && jointsInput) jointsInput.checked = false;
  }

  function updateRunningPriceBadges(dist) {
    const prices = RUNNING_TIER_PRICES[dist] || RUNNING_TIER_PRICES['21k'];
    const bEco = el('running-price-badge-economy');
    const bStd = el('running-price-badge-standard');
    const bPre = el('running-price-badge-premium');
    if (bEco) bEco.textContent = prices.economy;
    if (bStd) bStd.textContent = prices.standard;
    if (bPre) bPre.textContent = prices.premium;
  }

  // State Management
  const state = {
    sport: 'running',
    currentStep: 1,
    totalSteps: 7,
    answers: {
      distance: '21k',
      pace_target: 'steady',
      weather: 'moderate',
      stomach_type: 'normal',
      caffeine_preference: 'boost',
      body_concerns: [],
      gear_needed: [],
      price_tier: 'standard'
    },
    sportAnswers: {
      cycling: {
        distance_format: 'medium',
        weather: 'moderate',
        caffeine_preference: 'boost',
        saddle_comfort: true,
        price_tier: 'standard'
      },
      triathlon: {
        format: 'half',
        wetsuit_care: true,
        caffeine_preference: 'boost',
        price_tier: 'standard'
      },
      gym: {
        goal: 'mass',
        pre_workout_boost: 'caffeine',
        dietary: 'standard',
        price_tier: 'standard'
      },
      outdoor: {
        duration: 'weekend',
        weather: 'warm',
        dietary: 'standard',
        price_tier: 'standard'
      },
      sleep: {
        focus: 'deep_sleep',
        dietary: 'standard',
        price_tier: 'standard'
      }
    },
    boxData: null,
    selectedItems: {},
    variantSelections: {},
    swapIndex: {},
    customSelections: {},
    isCheckingOut: false
  };

  const el = (id) => document.getElementById(id);

  function init() {
    setupSportSelectorListeners();
    setupRunningStepListeners();
    updateStepperUI();
    updateRunningPriceBadges(state.answers.distance || '21k');
    syncRunningDistanceUI(state.answers.distance || '21k');
    syncRunningStomachUI(state.answers.stomach_type || 'normal');
    attachGlobalActions();
    setupTabs();
  }

  // Setup Product Page Tabs
  function setupTabs() {
    const tabBtns = document.querySelectorAll('.product-tab-btn');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        tabBtns.forEach((b) => {
          b.classList.remove('border-[#3960ff]', 'text-[#3960ff]', 'border-b-2', 'font-semibold');
          b.classList.add('border-transparent', 'text-[#4b5563]', 'hover:text-[#1a1a1a]');
        });
        btn.classList.add('border-[#3960ff]', 'text-[#3960ff]', 'border-b-2', 'font-semibold');
        btn.classList.remove('border-transparent', 'text-[#4b5563]');

        document.querySelectorAll('.product-tab-content').forEach((panel) => {
          if (panel.id === `tab-pane-${targetTab}`) {
            panel.classList.remove('hidden');
          } else {
            panel.classList.add('hidden');
          }
        });
      });
    });
  }

  // Sport Selector Handling
  function setupSportSelectorListeners() {
    document.querySelectorAll('.sport-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const selectedSport = btn.dataset.sport;
        const resultsVisible = !el('result-container')?.classList.contains('hidden');
        if (state.sport === selectedSport && !resultsVisible) return;
        setSport(selectedSport);
        const target = el('sport-selector') || el('stepper-container') || document.body;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function setSport(newSport) {
    state.sport = newSport;
    
    // Always hide results and show quiz forms when switching or resetting sport
    el('result-container')?.classList.add('hidden');
    el('stepper-container')?.classList.remove('hidden');

    const s7 = el('step-7-submit');
    if (s7) {
      s7.disabled = false;
      s7.innerHTML = `<span>Сформувати мій Стартовий бокс</span><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>`;
    }
    
    // Update button states
    document.querySelectorAll('.sport-btn').forEach((btn) => {
      const isTarget = btn.dataset.sport === newSport;
      if (isTarget) {
        btn.className = 'sport-btn p-3 rounded-xl border-2 border-[#3960ff] bg-[#edf5ff] text-[#1a1a1a] font-semibold text-xs flex flex-col items-center gap-1 transition-colors';
      } else {
        btn.className = 'sport-btn p-3 rounded-xl border border-[#d9dde6] bg-white hover:border-[#3960ff] hover:bg-[#edf5ff]/40 text-[#4b5563] font-medium text-xs flex flex-col items-center gap-1 transition-colors';
      }
    });

    // Update active badge
    const badge = el('active-sport-badge');
    if (badge) {
      badge.textContent = SPORT_BADGES[newSport] || newSport;
    }

    const runningSteps = el('running-steps-container');
    const runningHeader = el('running-stepper-header');
    const otherContainer = el('other-sports-container');

    if (newSport === 'running') {
      if (runningSteps) runningSteps.classList.remove('hidden');
      if (runningHeader) runningHeader.classList.remove('hidden');
      if (otherContainer) otherContainer.classList.add('hidden');
      state.currentStep = 1;
      updateStepperUI();
      updateRunningPriceBadges(state.answers.distance || '21k');
    } else {
      if (runningSteps) runningSteps.classList.add('hidden');
      if (runningHeader) runningHeader.classList.add('hidden');
      if (otherContainer) {
        otherContainer.classList.remove('hidden');
        renderOtherSportForm(newSport);
      }
    }
  }

  // Render Form for Cycling, Triathlon, Gym, Outdoor
  function renderOtherSportForm(sport) {
    const container = el('other-sports-container');
    if (!container) return;

    const activeCls = 'sport-opt-btn p-3.5 rounded-xl border-2 border-[#3960ff] bg-[#edf5ff] text-[#1a1a1a] text-left transition-colors cursor-pointer';
    const inactiveCls = 'sport-opt-btn p-3.5 rounded-xl border border-[#d9dde6] bg-white hover:border-[#3960ff] hover:bg-[#edf5ff]/40 text-[#1a1a1a] text-left transition-colors cursor-pointer';
    const optCls = (field, val) => (state.sportAnswers[sport]?.[field] === val ? activeCls : inactiveCls);
    const tierCls = (val) => (!state.sportAnswers[sport]?.custom_budget && state.sportAnswers[sport]?.price_tier === val ? activeCls : inactiveCls);
    const savedBudget = state.sportAnswers[sport]?.custom_budget || '';

    const smActiveCls = 'sport-opt-btn p-3 rounded-xl border-2 border-[#3960ff] bg-[#edf5ff] text-[#1a1a1a] text-left transition-colors cursor-pointer';
    const smInactiveCls = 'sport-opt-btn p-3 rounded-xl border border-[#d9dde6] bg-white hover:border-[#3960ff] hover:bg-[#edf5ff]/40 text-[#1a1a1a] text-left transition-colors cursor-pointer';
    const smOptCls = (field, val) => (state.sportAnswers[sport]?.[field] === val ? smActiveCls : smInactiveCls);

    if (sport === 'cycling') {
      container.innerHTML = `
        <div class="space-y-6">
          <div>
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5ff] text-[#3960ff] text-xs font-semibold mb-2.5">
              <span>🚴</span> <span>Конфігуратор велобоксу</span>
            </div>
            <h2 class="text-[20px] md:text-[24px] font-semibold text-[#1a1a1a] tracking-tight">
              Специфіка вашого велозаїзду
            </h2>
            <p class="text-[14px] text-[#4b5563] mt-1">
              Двигун розрахує необхідні вуглеводи на годину, ізотоніки у флягу та крем від натертостей сідлом.
            </p>
          </div>

          <!-- Q1: Distance -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Формат заїзду:</label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="distance_format" data-val="short" class="${optCls('distance_format', 'short')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">Короткий (до 50 км)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">1.5–2 години в сідлі</div>
              </button>
              <button type="button" data-field="distance_format" data-val="medium" class="${optCls('distance_format', 'medium')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">Середній (60–100 км)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Груповий виїзд або гравел</div>
              </button>
              <button type="button" data-field="distance_format" data-val="long" class="${optCls('distance_format', 'long')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">Гран Фондо (100+ км)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Бревет / довга витривалість</div>
              </button>
            </div>
          </div>

          <!-- Q2: Weather & Cramps -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Погода під час заїзду:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="weather" data-val="moderate" class="${optCls('weather', 'moderate')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🌤️ Помірна / комфортна</div>
                <div class="text-xs text-[#4b5563] mt-0.5">15–22°C</div>
              </button>
              <button type="button" data-field="weather" data-val="hot" class="${optCls('weather', 'hot')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">☀️ Спека (+24°C і вище)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Потрібні додаткові солі</div>
              </button>
            </div>
          </div>

          <!-- Q3: Saddle Comfort -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Захист від натирання сідлом (Chamois Butt'r):</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="saddle_comfort" data-val="true" class="${optCls('saddle_comfort', true)}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🛡️ Так, додати крем Chamois</div>
                <div class="text-xs text-[#4b5563] mt-0.5">На памперс перед виїздом</div>
              </button>
              <button type="button" data-field="saddle_comfort" data-val="false" class="${optCls('saddle_comfort', false)}">
                <div class="font-semibold text-sm text-[#1a1a1a]">❌ Не потрібно</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Є свій перевірений крем</div>
              </button>
            </div>
          </div>

          <!-- Q4: Caffeine -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Кофеїновий буст у наборі:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="caffeine_preference" data-val="boost" class="${optCls('caffeine_preference', 'boost')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">⚡ Додати кофеїн на підйоми</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Концентрація та потужність на фініші</div>
              </button>
              <button type="button" data-field="caffeine_preference" data-val="none" class="${optCls('caffeine_preference', 'none')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🚫 Суворо без кофеїну</div>
                <div class="text-xs text-[#4b5563] mt-0.5">0 мг кофеїну у всьому боксі</div>
              </button>
            </div>
          </div>

          <!-- Q4: Price Tier & Custom Budget -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="text-[13px] font-semibold text-[#1a1a1a] block">Ціновий сегмент або точний бюджет:</label>
              <span class="text-xs text-[#4b5563]">Оберіть категорію або вкажіть суму</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="price_tier" data-val="economy" class="${tierCls('economy')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#008239] block">🟢 Економ</span>
                  <span class="text-[11px] font-semibold text-[#008239] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">до 2 300 ₴</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Базовий надійний набір</div>
              </button>
              <button type="button" data-field="price_tier" data-val="standard" class="${tierCls('standard')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#3960ff] block">🔵 Оптимальний</span>
                  <span class="text-[11px] font-semibold text-[#3960ff] bg-white px-2 py-0.5 rounded-full border border-[#bfd3ff]">до 3 000 ₴</span>
                </div>
                <div class="text-xs text-[#1a1a1a] mt-1">SiS, Sponser, Chamois</div>
              </button>
              <button type="button" data-field="price_tier" data-val="premium" class="${tierCls('premium')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-purple-700 block">🟣 PRO / Еліта</span>
                  <span class="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">від 3 500+ ₴</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Maurten, Beta Fuel</div>
              </button>
            </div>

            <!-- Custom Budget Input -->
            <div class="p-4 rounded-xl border border-[#b6b9c1] bg-[#eef0f5]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sport-custom-budget-container">
              <div class="flex-1">
                <label for="cycling-custom-budget-input" class="text-[13px] font-semibold text-[#1a1a1a] flex items-center gap-2 cursor-pointer">
                  <span class="text-base">💰</span> <span>Вказати точний максимальний бюджет (грн):</span>
                </label>
                <span class="text-xs text-[#4b5563] block mt-0.5">
                  Введіть вашу бажану суму (наприклад: 2 500 грн) — алгоритм точно вкладеться у цей ліміт.
                </span>
              </div>
              <div class="relative w-full sm:w-44 flex-shrink-0">
                <input 
                  type="number" 
                  id="cycling-custom-budget-input" 
                  inputmode="numeric"
                  min="300" 
                  max="50000" 
                  step="50" 
                  value="${savedBudget}"
                  placeholder="Напр. 2500" 
                  class="sport-custom-budget-input w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-[4px] border border-[#b6b9c1] focus:border-[#3960ff] focus:ring-2 focus:ring-[#3960ff]/20 font-semibold text-[#1a1a1a] text-base sm:text-sm outline-none bg-white transition-colors"
                >
                <span class="absolute right-3.5 top-3 text-xs font-medium text-[#4b5563] pointer-events-none">грн</span>
              </div>
            </div>
          </div>

          <div class="pt-4">
            <button id="other-sport-submit" type="button" class="w-full min-h-[48px] py-3.5 px-6 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer">
              <span>Зібрати мій Велобокс ➔</span>
            </button>
          </div>
        </div>
      `;
    } else if (sport === 'triathlon') {
      const triPrices = TRIATHLON_TIER_PRICES[state.sportAnswers.triathlon?.format || 'half'] || TRIATHLON_TIER_PRICES.half;
      container.innerHTML = `
        <div class="space-y-6">
          <div>
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5ff] text-[#3960ff] text-xs font-semibold mb-2.5">
              <span>🏊🚴🏃</span> <span>Конфігуратор для триатлону</span>
            </div>
            <h2 class="text-[20px] md:text-[24px] font-semibold text-[#1a1a1a] tracking-tight">
              Параметри вашої мультиспортивної гонки
            </h2>
            <p class="text-[14px] text-[#4b5563] mt-1">
              Підбір харчування в транзитні зони T1/T2, захист від судом у воді та догляд TRISWIM від хлору.
            </p>
          </div>

          <!-- Q1: Format -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Формат змагань:</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button type="button" data-field="format" data-val="sprint" class="${smOptCls('format', 'sprint')}">
                <div class="font-semibold text-xs text-[#1a1a1a]">Спринт / Олімпійка</div>
              </button>
              <button type="button" data-field="format" data-val="half" class="${smOptCls('format', 'half')}">
                <div class="font-semibold text-xs text-[#1a1a1a]">Half-Ironman 70.3</div>
              </button>
              <button type="button" data-field="format" data-val="full" class="${smOptCls('format', 'full')}">
                <div class="font-semibold text-xs text-[#1a1a1a]">Full Ironman 140.6</div>
              </button>
              <button type="button" data-field="format" data-val="swim" class="${smOptCls('format', 'swim')}">
                <div class="font-semibold text-xs text-[#1a1a1a]">Заплив Open Water</div>
              </button>
            </div>
          </div>

          <!-- Q2: Wetsuit & Chlorine -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Захист від хлору та натертостей гідрокостюма:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="wetsuit_care" data-val="true" class="${optCls('wetsuit_care', true)}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🏊 Додати TRISWIM</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Нейтралізація хлору і солі</div>
              </button>
              <button type="button" data-field="wetsuit_care" data-val="false" class="${optCls('wetsuit_care', false)}">
                <div class="font-semibold text-sm text-[#1a1a1a]">❌ Не потрібно</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Тільки харчування</div>
              </button>
            </div>
          </div>

          <!-- Q3: Caffeine -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Кофеїновий буст у наборі:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="caffeine_preference" data-val="boost" class="${optCls('caffeine_preference', 'boost')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">⚡ Додати кофеїн на фініш</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Для концентрації на фінальному етапі</div>
              </button>
              <button type="button" data-field="caffeine_preference" data-val="none" class="${optCls('caffeine_preference', 'none')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🚫 Суворо без кофеїну</div>
                <div class="text-xs text-[#4b5563] mt-0.5">0 мг кофеїну у всьому боксі</div>
              </button>
            </div>
          </div>

          <!-- Q4: Price Tier & Custom Budget -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="text-[13px] font-semibold text-[#1a1a1a] block">Ціновий сегмент або точний бюджет:</label>
              <span class="text-xs text-[#4b5563]">Оберіть категорію або вкажіть суму</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="price_tier" data-val="economy" class="${tierCls('economy')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#008239] block">🟢 Економ</span>
                  <span id="triathlon-price-badge-economy" class="text-[11px] font-semibold text-[#008239] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">${triPrices.economy}</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Базовий стартовий набір</div>
              </button>
              <button type="button" data-field="price_tier" data-val="standard" class="${tierCls('standard')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#3960ff] block">🔵 Оптимальний</span>
                  <span id="triathlon-price-badge-standard" class="text-[11px] font-semibold text-[#3960ff] bg-white px-2 py-0.5 rounded-full border border-[#bfd3ff]">${triPrices.standard}</span>
                </div>
                <div class="text-xs text-[#1a1a1a] mt-1">SiS, Precision, Sponser</div>
              </button>
              <button type="button" data-field="price_tier" data-val="premium" class="${tierCls('premium')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-purple-700 block">🟣 PRO / Maurten</span>
                  <span id="triathlon-price-badge-premium" class="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">${triPrices.premium}</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Maurten / PF&amp;H повний курс</div>
              </button>
            </div>

            <!-- Custom Budget Input -->
            <div class="p-4 rounded-xl border border-[#b6b9c1] bg-[#eef0f5]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sport-custom-budget-container">
              <div class="flex-1">
                <label for="triathlon-custom-budget-input" class="text-[13px] font-semibold text-[#1a1a1a] flex items-center gap-2 cursor-pointer">
                  <span class="text-base">💰</span> <span>Вказати точний максимальний бюджет (грн):</span>
                </label>
                <span class="text-xs text-[#4b5563] block mt-0.5">
                  Введіть вашу бажану суму (наприклад: 4 500 грн) — алгоритм точно вкладеться у цей ліміт.
                </span>
              </div>
              <div class="relative w-full sm:w-44 flex-shrink-0">
                <input 
                  type="number" 
                  id="triathlon-custom-budget-input" 
                  inputmode="numeric"
                  min="300" 
                  max="50000" 
                  step="50" 
                  value="${savedBudget}"
                  placeholder="Напр. 4500" 
                  class="sport-custom-budget-input w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-[4px] border border-[#b6b9c1] focus:border-[#3960ff] focus:ring-2 focus:ring-[#3960ff]/20 font-semibold text-[#1a1a1a] text-base sm:text-sm outline-none bg-white transition-colors"
                >
                <span class="absolute right-3.5 top-3 text-xs font-medium text-[#4b5563] pointer-events-none">грн</span>
              </div>
            </div>
          </div>

          <div class="pt-4">
            <button id="other-sport-submit" type="button" class="w-full min-h-[48px] py-3.5 px-6 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer">
              <span>Зібрати бокс для триатлону ➔</span>
            </button>
          </div>
        </div>
      `;
    } else if (sport === 'gym') {
      container.innerHTML = `
        <div class="space-y-6">
          <div>
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5ff] text-[#3960ff] text-xs font-semibold mb-2.5">
              <span>🏋️</span> <span>Конфігуратор силового боксу</span>
            </div>
            <h2 class="text-[20px] md:text-[24px] font-semibold text-[#1a1a1a] tracking-tight">
              Ваші цілі в тренажерному залі
            </h2>
            <p class="text-[14px] text-[#4b5563] mt-1">
              Підбір передтренувального заряду, BCAA, протеїну, вітамінів та креатину.
            </p>
          </div>

          <!-- Q1: Goal -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Головна ціль тренувань:</label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="goal" data-val="mass" class="${optCls('goal', 'mass')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">💪 М'язова маса та сила</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Протеїн, креатин, ZMA (1 місяць)</div>
              </button>
              <button type="button" data-field="goal" data-val="lean" class="${optCls('goal', 'lean')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🔥 Рельєф та сушка</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Ізолят / Diet Whey, L-карнітин</div>
              </button>
              <button type="button" data-field="goal" data-val="tone" class="${optCls('goal', 'tone')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">⚡ Тонус та здоров'я</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Протеїн, вітаміни D3/ZMA, глютамін</div>
              </button>
            </div>
          </div>

          <!-- Q2: Pre-workout -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Передтренувальний буст:</label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="pre_workout_boost" data-val="caffeine" class="${optCls('pre_workout_boost', 'caffeine')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">⚡ З кофеїном</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Вибухова концентрація та памп</div>
              </button>
              <button type="button" data-field="pre_workout_boost" data-val="beta_alanine" class="${optCls('pre_workout_boost', 'beta_alanine')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">💪 Бета-аланін (без кофеїну)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Витривалість без стимуляторів</div>
              </button>
              <button type="button" data-field="pre_workout_boost" data-val="none" class="${optCls('pre_workout_boost', 'none')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🌿 Без передтренів</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Лише білкові перекуси, 0 мг кофеїну</div>
              </button>
            </div>
          </div>

          <!-- Q3: Dietary -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Тип білка та харчування:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="dietary" data-val="standard" class="${optCls('dietary', 'standard')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🥛 Класичний (сироватковий)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Whey, Isolate та стандартний раціон</div>
              </button>
              <button type="button" data-field="dietary" data-val="vegan" class="${optCls('dietary', 'vegan')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🌱 100% Веган / рослинне</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Рослинний протеїн, без молочних білків</div>
              </button>
            </div>
          </div>

          <!-- Q4: Price Tier & Custom Budget -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="text-[13px] font-semibold text-[#1a1a1a] block">Ціновий сегмент або точний бюджет:</label>
              <span class="text-xs text-[#4b5563]">Оберіть категорію або вкажіть суму</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="price_tier" data-val="economy" class="${tierCls('economy')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#008239] block">🟢 Економ</span>
                  <span class="text-[11px] font-semibold text-[#008239] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">до 3 200 ₴</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">PureGold / OstroVit / Sporter</div>
              </button>
              <button type="button" data-field="price_tier" data-val="standard" class="${tierCls('standard')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#3960ff] block">🔵 Оптимальний</span>
                  <span class="text-[11px] font-semibold text-[#3960ff] bg-white px-2 py-0.5 rounded-full border border-[#bfd3ff]">до 4 800 ₴</span>
                </div>
                <div class="text-xs text-[#1a1a1a] mt-1">Scitec / Myprotein / Bodyperson</div>
              </button>
              <button type="button" data-field="price_tier" data-val="premium" class="${tierCls('premium')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-purple-700 block">🟣 PRO / Gold</span>
                  <span class="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">від 6 500+ ₴</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Optimum Nutrition / Sponser</div>
              </button>
            </div>

            <!-- Custom Budget Input -->
            <div class="p-4 rounded-xl border border-[#b6b9c1] bg-[#eef0f5]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sport-custom-budget-container">
              <div class="flex-1">
                <label for="gym-custom-budget-input" class="text-[13px] font-semibold text-[#1a1a1a] flex items-center gap-2 cursor-pointer">
                  <span class="text-base">💰</span> <span>Вказати точний максимальний бюджет (грн):</span>
                </label>
                <span class="text-xs text-[#4b5563] block mt-0.5">
                  Введіть вашу бажану суму (наприклад: 3 500 грн) — курс збереться точно за вашим бюджетом.
                </span>
              </div>
              <div class="relative w-full sm:w-44 flex-shrink-0">
                <input 
                  type="number" 
                  id="gym-custom-budget-input" 
                  inputmode="numeric"
                  min="300" 
                  max="50000" 
                  step="50" 
                  value="${savedBudget}"
                  placeholder="Напр. 3500" 
                  class="sport-custom-budget-input w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-[4px] border border-[#b6b9c1] focus:border-[#3960ff] focus:ring-2 focus:ring-[#3960ff]/20 font-semibold text-[#1a1a1a] text-base sm:text-sm outline-none bg-white transition-colors"
                >
                <span class="absolute right-3.5 top-3 text-xs font-medium text-[#4b5563] pointer-events-none">грн</span>
              </div>
            </div>
          </div>

          <div class="pt-4">
            <button id="other-sport-submit" type="button" class="w-full min-h-[48px] py-3.5 px-6 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer">
              <span>Зібрати мій Фітнес-бокс ➔</span>
            </button>
          </div>
        </div>
      `;
    } else if (sport === 'outdoor') {
      const outPrices = OUTDOOR_TIER_PRICES[state.sportAnswers.outdoor?.duration || 'weekend'] || OUTDOOR_TIER_PRICES.weekend;
      container.innerHTML = `
        <div class="space-y-6">
          <div>
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5ff] text-[#3960ff] text-xs font-semibold mb-2.5">
              <span>🏕️</span> <span>Конфігуратор туристичного боксу (ЇDLO)</span>
            </div>
            <h2 class="text-[20px] md:text-[24px] font-semibold text-[#1a1a1a] tracking-tight">
              Параметри вашого походу
            </h2>
            <p class="text-[14px] text-[#4b5563] mt-1">
              Підбір сублімованих гарячих страв ЇDLO, гідратації, спорядження та відновлювальних перекусів.
            </p>
          </div>

          <!-- Q1: Duration -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Тривалість походу:</label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="duration" data-val="1day" class="${optCls('duration', '1day')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">Одноденний хайкінг</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Легкий вихід на 1 день</div>
              </button>
              <button type="button" data-field="duration" data-val="weekend" class="${optCls('duration', 'weekend')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">Вихідні (2–3 дні)</div>
                <div class="text-xs text-[#4b5563] mt-0.5">З ночівлею в наметі</div>
              </button>
              <button type="button" data-field="duration" data-val="expedition" class="${optCls('duration', 'expedition')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">Автономна експедиція</div>
                <div class="text-xs text-[#4b5563] mt-0.5">4+ днів у горах</div>
              </button>
            </div>
          </div>

          <!-- Q2: Season / Weather -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Сезон та умови маршруту:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="weather" data-val="warm" class="${optCls('weather', 'warm')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">☀️ Теплий сезон / літо</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Акцент на флягу та електроліти без термошкарпеток</div>
              </button>
              <button type="button" data-field="weather" data-val="cold" class="${optCls('weather', 'cold')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">❄️ Прохолодно / міжсезоння / гори</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Додаткові термошкарпетки та зігріваючі напої</div>
              </button>
            </div>
          </div>

          <!-- Q3: Dietary -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Тип раціону:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="dietary" data-val="standard" class="${optCls('dietary', 'standard')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🍖 Класичне меню ЇDLO</div>
                <div class="text-xs text-[#4b5563] mt-0.5">З м'ясними стравами та джерками</div>
              </button>
              <button type="button" data-field="dietary" data-val="vegan" class="${optCls('dietary', 'vegan')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🌱 100% Веган / рослинне</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Без м'яса, риби та молочних продуктів</div>
              </button>
            </div>
          </div>

          <!-- Q4: Price Tier & Custom Budget -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="text-[13px] font-semibold text-[#1a1a1a] block">Ціновий сегмент або точний бюджет:</label>
              <span class="text-xs text-[#4b5563]">Оберіть категорію або вкажіть суму</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="price_tier" data-val="economy" class="${tierCls('economy')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#008239] block">🟢 Економ</span>
                  <span id="outdoor-price-badge-economy" class="text-[11px] font-semibold text-[#008239] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">${outPrices.economy}</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Базовий раціон ЇDLO</div>
              </button>
              <button type="button" data-field="price_tier" data-val="standard" class="${tierCls('standard')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#3960ff] block">🔵 Оптимальний</span>
                  <span id="outdoor-price-badge-standard" class="text-[11px] font-semibold text-[#3960ff] bg-white px-2 py-0.5 rounded-full border border-[#bfd3ff]">${outPrices.standard}</span>
                </div>
                <div class="text-xs text-[#1a1a1a] mt-1">Повне меню + перекуси</div>
              </button>
              <button type="button" data-field="price_tier" data-val="premium" class="${tierCls('premium')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-purple-700 block">🟣 PRO Експедиція</span>
                  <span id="outdoor-price-badge-premium" class="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">${outPrices.premium}</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Преміум набір + спорядження</div>
              </button>
            </div>

            <!-- Custom Budget Input -->
            <div class="p-4 rounded-xl border border-[#b6b9c1] bg-[#eef0f5]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sport-custom-budget-container">
              <div class="flex-1">
                <label for="outdoor-custom-budget-input" class="text-[13px] font-semibold text-[#1a1a1a] flex items-center gap-2 cursor-pointer">
                  <span class="text-base">💰</span> <span>Вказати точний максимальний бюджет (грн):</span>
                </label>
                <span class="text-xs text-[#4b5563] block mt-0.5">
                  Введіть вашу бажану суму (наприклад: 3 000 грн) — набір підбереться збалансовано.
                </span>
              </div>
              <div class="relative w-full sm:w-44 flex-shrink-0">
                <input 
                  type="number" 
                  id="outdoor-custom-budget-input" 
                  inputmode="numeric"
                  min="300" 
                  max="50000" 
                  step="50" 
                  value="${savedBudget}"
                  placeholder="Напр. 3000" 
                  class="sport-custom-budget-input w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-[4px] border border-[#b6b9c1] focus:border-[#3960ff] focus:ring-2 focus:ring-[#3960ff]/20 font-semibold text-[#1a1a1a] text-base sm:text-sm outline-none bg-white transition-colors"
                >
                <span class="absolute right-3.5 top-3 text-xs font-medium text-[#4b5563] pointer-events-none">грн</span>
              </div>
            </div>
          </div>

          <div class="pt-4">
            <button id="other-sport-submit" type="button" class="w-full min-h-[48px] py-3.5 px-6 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer">
              <span>Зібрати мій Туристичний бокс ➔</span>
            </button>
          </div>
        </div>
      `;
    } else if (sport === 'sleep') {
      container.innerHTML = `
        <div class="space-y-6">
          <div>
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5ff] text-[#3960ff] text-xs font-semibold mb-2.5">
              <span>🌙</span> <span>Конфігуратор сну та відновлення</span>
            </div>
            <h2 class="text-[20px] md:text-[24px] font-semibold text-[#1a1a1a] tracking-tight">
              Підбір комплексу для сну, антистресу та біоритмів
            </h2>
            <p class="text-[14px] text-[#4b5563] mt-1">
              Біодоступні форми магнію, адаптогени та ранкова нутрієнтна підтримка — суворо 0 мг кофеїну та без зайвого спорядження.
            </p>
          </div>

          <!-- Q1: Focus -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Головний запит:</label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="focus" data-val="deep_sleep" class="${optCls('focus', 'deep_sleep')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">😴 Глибокий сон</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Магній гліцинат / треонат + вечірній чай</div>
              </button>
              <button type="button" data-field="focus" data-val="antistress" class="${optCls('focus', 'antistress')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🧘 Антистрес і ЦНС</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Ашваганда KSM-66, гліцинат магнію</div>
              </button>
              <button type="button" data-field="focus" data-val="muscle_recovery" class="${optCls('focus', 'muscle_recovery')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">💪 Нічне відновлення</div>
                <div class="text-xs text-[#4b5563] mt-0.5">ZMA, глютамін, вітамін D3</div>
              </button>
            </div>
          </div>

          <!-- Q2: Dietary -->
          <div class="space-y-2.5">
            <label class="text-[13px] font-semibold text-[#1a1a1a] block">Особливості раціону:</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" data-field="dietary" data-val="standard" class="${optCls('dietary', 'standard')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">👌 Стандартний раціон</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Повний спектр: магній, Омега-3, D3</div>
              </button>
              <button type="button" data-field="dietary" data-val="vegan" class="${optCls('dietary', 'vegan')}">
                <div class="font-semibold text-sm text-[#1a1a1a]">🌱 100% Веган / рослинне</div>
                <div class="text-xs text-[#4b5563] mt-0.5">Без риб'ячого жиру та желатину</div>
              </button>
            </div>
          </div>

          <!-- Q3: Price Tier & Custom Budget -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="text-[13px] font-semibold text-[#1a1a1a] block">Ціновий сегмент або точний бюджет:</label>
              <span class="text-xs text-[#4b5563]">Оберіть категорію або вкажіть суму</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button type="button" data-field="price_tier" data-val="economy" class="${tierCls('economy')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#008239] block">🟢 Економ</span>
                  <span class="text-[11px] font-semibold text-[#008239] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">до 1 200 ₴</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">OstroVit / PureGold / ЇDLO</div>
              </button>
              <button type="button" data-field="price_tier" data-val="standard" class="${tierCls('standard')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-[#3960ff] block">🔵 Оптимальний</span>
                  <span class="text-[11px] font-semibold text-[#3960ff] bg-white px-2 py-0.5 rounded-full border border-[#bfd3ff]">до 2 400 ₴</span>
                </div>
                <div class="text-xs text-[#1a1a1a] mt-1">NOW / KAL / PureGold KSM-66</div>
              </button>
              <button type="button" data-field="price_tier" data-val="premium" class="${tierCls('premium')}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-xs text-purple-700 block">🟣 PRO / Neuro-Mag</span>
                  <span class="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">від 2 600+ ₴</span>
                </div>
                <div class="text-xs text-[#4b5563] mt-1">Magtein L-Threonate / Ultra Omega</div>
              </button>
            </div>

            <!-- Custom Budget Input -->
            <div class="p-4 rounded-xl border border-[#b6b9c1] bg-[#eef0f5]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sport-custom-budget-container">
              <div class="flex-1">
                <label for="sleep-custom-budget-input" class="text-[13px] font-semibold text-[#1a1a1a] flex items-center gap-2 cursor-pointer">
                  <span class="text-base">💰</span> <span>Вказати точний максимальний бюджет (грн):</span>
                </label>
                <span class="text-xs text-[#4b5563] block mt-0.5">
                  Введіть вашу бажану суму (наприклад: 1 500 грн) — комплекс підбереться під бюджет.
                </span>
              </div>
              <div class="relative w-full sm:w-44 flex-shrink-0">
                <input 
                  type="number" 
                  id="sleep-custom-budget-input" 
                  inputmode="numeric"
                  min="300" 
                  max="50000" 
                  step="50" 
                  value="${savedBudget}"
                  placeholder="Напр. 1500" 
                  class="sport-custom-budget-input w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-[4px] border border-[#b6b9c1] focus:border-[#3960ff] focus:ring-2 focus:ring-[#3960ff]/20 font-semibold text-[#1a1a1a] text-base sm:text-sm outline-none bg-white transition-colors"
                >
                <span class="absolute right-3.5 top-3 text-xs font-medium text-[#4b5563] pointer-events-none">грн</span>
              </div>
            </div>
          </div>

          <div class="pt-4">
            <button id="other-sport-submit" type="button" class="w-full min-h-[48px] py-3.5 px-6 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer">
              <span>Зібрати комплекс для сну ➔</span>
            </button>
          </div>
        </div>
      `;
    }

    // Attach click listeners for option buttons in dynamic form
    container.querySelectorAll('.sport-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.field;
        const val = btn.dataset.val === 'true' ? true : (btn.dataset.val === 'false' ? false : btn.dataset.val);
        state.sportAnswers[sport][field] = val;

        if (sport === 'triathlon' && field === 'format') {
          const p = TRIATHLON_TIER_PRICES[val] || TRIATHLON_TIER_PRICES.half;
          if (el('triathlon-price-badge-economy')) el('triathlon-price-badge-economy').textContent = p.economy;
          if (el('triathlon-price-badge-standard')) el('triathlon-price-badge-standard').textContent = p.standard;
          if (el('triathlon-price-badge-premium')) el('triathlon-price-badge-premium').textContent = p.premium;
        }
        if (sport === 'outdoor' && field === 'duration') {
          const p = OUTDOOR_TIER_PRICES[val] || OUTDOOR_TIER_PRICES.weekend;
          if (el('outdoor-price-badge-economy')) el('outdoor-price-badge-economy').textContent = p.economy;
          if (el('outdoor-price-badge-standard')) el('outdoor-price-badge-standard').textContent = p.standard;
          if (el('outdoor-price-badge-premium')) el('outdoor-price-badge-premium').textContent = p.premium;
        }

        // If clicking price_tier button, clear any custom budget input
        if (field === 'price_tier') {
          delete state.sportAnswers[sport].custom_budget;
          const customInp = container.querySelector('.sport-custom-budget-input');
          if (customInp) customInp.value = '';
          const budgetBox = container.querySelector('.sport-custom-budget-container');
          if (budgetBox) {
            budgetBox.classList.remove('border-[#3960ff]', 'bg-[#edf5ff]');
            budgetBox.classList.add('border-[#b6b9c1]', 'bg-[#eef0f5]/70');
          }
        }

        // Visual toggle in group
        const parent = btn.parentElement;
        parent.querySelectorAll('.sport-opt-btn').forEach((b) => {
          b.className = 'sport-opt-btn p-3.5 rounded-xl border border-[#d9dde6] bg-white hover:border-[#3960ff] hover:bg-[#edf5ff]/40 text-left transition-colors cursor-pointer';
        });
        btn.className = 'sport-opt-btn p-3.5 rounded-xl border-2 border-[#3960ff] bg-[#edf5ff] text-[#1a1a1a] text-left transition-colors cursor-pointer';
      });
    });

    // Custom budget listener
    const sportBudgetInput = container.querySelector('.sport-custom-budget-input');
    if (sportBudgetInput) {
      sportBudgetInput.addEventListener('input', () => {
        const val = parseFloat(sportBudgetInput.value);
        const budgetBox = container.querySelector('.sport-custom-budget-container');
        if (!isNaN(val) && val > 0) {
          state.sportAnswers[sport].custom_budget = val;
          // Unhighlight preset tier buttons in this sport
          container.querySelectorAll('[data-field="price_tier"]').forEach((b) => {
            b.className = 'sport-opt-btn p-3.5 rounded-xl border border-[#d9dde6] bg-white hover:border-[#3960ff] text-left transition-colors cursor-pointer';
          });
          if (budgetBox) {
            budgetBox.classList.add('border-[#3960ff]', 'bg-[#edf5ff]');
            budgetBox.classList.remove('border-[#b6b9c1]', 'bg-[#eef0f5]/70');
          }
        } else {
          delete state.sportAnswers[sport].custom_budget;
          if (budgetBox) {
            budgetBox.classList.remove('border-[#3960ff]', 'bg-[#edf5ff]');
            budgetBox.classList.add('border-[#b6b9c1]', 'bg-[#eef0f5]/70');
          }
        }
      });
    }

    // Attach submit listener
    const submitBtn = el('other-sport-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        generateBoxForSport(sport);
      });
    }
  }

  // Stepper UI Update (for Running)
  function updateStepperUI() {
    if (state.sport !== 'running') return;
    const stepEl = el('stepper-container');
    if (!stepEl) return;

    const progressPercent = Math.round((state.currentStep / state.totalSteps) * 100);
    const progressBar = el('stepper-progress-bar');
    if (progressBar) {
      progressBar.style.width = `${progressPercent}%`;
    }

    const stepCounter = el('stepper-counter');
    if (stepCounter) {
      stepCounter.textContent = `Крок ${state.currentStep} з ${state.totalSteps}`;
    }

    for (let i = 1; i <= state.totalSteps; i++) {
      const qCard = el(`step-${i}`);
      if (qCard) {
        if (i === state.currentStep) {
          qCard.classList.remove('hidden');
          qCard.classList.add('flex');
        } else {
          qCard.classList.add('hidden');
          qCard.classList.remove('flex');
        }
      }
    }

    const backBtn = el('quiz-back-btn');
    if (backBtn) {
      if (state.currentStep > 1) {
        backBtn.classList.remove('invisible', 'opacity-0');
        backBtn.classList.add('visible', 'opacity-100');
      } else {
        backBtn.classList.add('invisible', 'opacity-0');
        backBtn.classList.remove('visible', 'opacity-100');
      }
    }
  }

  // Question Listeners (Running)
  function setupRunningStepListeners() {
    document.querySelectorAll('[data-q="distance"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val;
        state.answers.distance = val;
        updateRunningPriceBadges(val);
        syncRunningDistanceUI(val);
        highlightActiveRadio('distance', val);
        advanceStep();
      });
    });

    document.querySelectorAll('[data-q="pace_target"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val;
        state.answers.pace_target = val;
        highlightActiveRadio('pace_target', val);
        advanceStep();
      });
    });

    document.querySelectorAll('[data-q="weather"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val;
        state.answers.weather = val;
        syncRunningDistanceUI(state.answers.distance || '21k');
        highlightActiveRadio('weather', val);
        advanceStep();
      });
    });

    document.querySelectorAll('[data-q="stomach_type"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val;
        state.answers.stomach_type = val;
        syncRunningStomachUI(val);
        highlightActiveRadio('stomach_type', val);
        advanceStep();
      });
    });

    document.querySelectorAll('[data-q="caffeine_preference"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val;
        state.answers.caffeine_preference = val;
        highlightActiveRadio('caffeine_preference', val);
        advanceStep();
      });
    });

    // Step 6 continue button
    const step6Btn = el('step-6-continue-btn');
    if (step6Btn) {
      step6Btn.addEventListener('click', () => {
        const selectedConcerns = [];
        document.querySelectorAll('input[name="body_concern"]:checked').forEach((ch) => {
          selectedConcerns.push(ch.value);
        });
        state.answers.body_concerns = selectedConcerns;
        advanceStep();
      });
    }

    document.querySelectorAll('[data-q="price_tier"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val;
        state.answers.price_tier = val;
        delete state.answers.custom_budget;
        const runningBudgetInput = el('running-custom-budget-input');
        if (runningBudgetInput) runningBudgetInput.value = '';
        const budgetBox = el('running-custom-budget-container');
        if (budgetBox) {
          budgetBox.classList.remove('border-[#3960ff]', 'bg-[#edf5ff]');
          budgetBox.classList.add('border-[#b6b9c1]', 'bg-[#eef0f5]/70');
        }
        highlightActiveRadio('price_tier', val);
      });
    });

    const runningBudgetInput = el('running-custom-budget-input');
    if (runningBudgetInput) {
      runningBudgetInput.addEventListener('input', () => {
        const val = parseFloat(runningBudgetInput.value);
        const budgetBox = el('running-custom-budget-container');
        if (!isNaN(val) && val > 0) {
          state.answers.custom_budget = val;
          // Unhighlight preset tier buttons in running
          document.querySelectorAll('[data-q="price_tier"]').forEach((b) => {
            b.className = 'p-3.5 rounded-xl border border-[#d9dde6] bg-white hover:border-[#3960ff] text-left transition-colors cursor-pointer';
          });
          if (budgetBox) {
            budgetBox.classList.add('border-[#3960ff]', 'bg-[#edf5ff]');
            budgetBox.classList.remove('border-[#b6b9c1]', 'bg-[#eef0f5]/70');
          }
        } else {
          delete state.answers.custom_budget;
          if (budgetBox) {
            budgetBox.classList.remove('border-[#3960ff]', 'bg-[#edf5ff]');
            budgetBox.classList.add('border-[#b6b9c1]', 'bg-[#eef0f5]/70');
          }
        }
      });
    }

    const backBtn = el('quiz-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (state.currentStep > 1) {
          state.currentStep--;
          updateStepperUI();
        }
      });
    }

    const step7Submit = el('step-7-submit');
    if (step7Submit) {
      step7Submit.addEventListener('click', () => {
        const selectedGears = [];
        document.querySelectorAll('input[name="gear"]:checked').forEach((ch) => {
          selectedGears.push(ch.value);
        });
        state.answers.gear_needed = selectedGears;
        generateBoxForSport('running');
      });
    }
  }

  function highlightActiveRadio(field, activeVal) {
    document.querySelectorAll(`[data-q="${field}"]`).forEach((btn) => {
      if (btn.dataset.val === activeVal) {
        btn.classList.add('border-2', 'border-[#3960ff]', 'bg-[#edf5ff]', 'text-[#1a1a1a]');
        btn.classList.remove('border', 'border-[#d9dde6]', 'bg-white');
      } else {
        btn.classList.remove('border-2', 'border-[#3960ff]', 'bg-[#edf5ff]');
        btn.classList.add('border', 'border-[#d9dde6]', 'bg-white', 'text-[#1a1a1a]');
      }
    });
  }

  function advanceStep() {
    if (state.currentStep < state.totalSteps) {
      state.currentStep++;
      updateStepperUI();
    }
  }

  function attachGlobalActions() {
    const restartBtns = document.querySelectorAll('.restart-quiz-btn');
    restartBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.currentStep = 1;
        state.boxData = null;
        state.selectedItems = {};
        state.variantSelections = {};
        state.swapIndex = {};
        state.customSelections = {};
        delete state.answers.custom_budget;
        const runBudgetInp = el('running-custom-budget-input');
        if (runBudgetInp) runBudgetInp.value = '';
        if (state.sportAnswers[state.sport]) {
          delete state.sportAnswers[state.sport].custom_budget;
        }
        el('result-container')?.classList.add('hidden');
        document.body.classList.remove('re-has-mobile-dock');
        el('stepper-container')?.classList.remove('hidden');
        setSport(state.sport);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const menuToggle = el('mobile-menu-toggle');
    const menuDrawer = el('mobile-nav-drawer');
    const menuClose = el('mobile-menu-close');
    const menuBackdrop = el('mobile-nav-backdrop');
    const setMenuOpen = (isOpen) => {
      if (!menuDrawer) return;
      menuDrawer.classList.toggle('hidden', !isOpen);
      if (menuToggle) menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      document.body.style.overflow = isOpen ? 'hidden' : '';
    };
    if (menuToggle && menuDrawer) {
      menuToggle.addEventListener('click', () => setMenuOpen(true));
      if (menuClose) menuClose.addEventListener('click', () => setMenuOpen(false));
      if (menuBackdrop) menuBackdrop.addEventListener('click', () => setMenuOpen(false));
    }

    const newsletterForm = el('footer-newsletter-form');
    if (newsletterForm) {
      newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailEl = el('footer-newsletter-email');
        const statusEl = el('footer-newsletter-status');
        if (statusEl && emailEl && emailEl.value.trim()) {
          statusEl.textContent = `Дякуємо! Підписку для ${emailEl.value.trim()} оформлено.`;
          statusEl.classList.remove('hidden');
          emailEl.value = '';
        }
      });
    }
  }

  // Backward-compatible alias for running box generator
  const generateRunnerBox = () => generateBoxForSport('running');

  // API Call to generate sport box
  async function generateBoxForSport(sport) {
    const activeBtn = (sport === 'running') ? el('step-7-submit') : el('other-sport-submit');
    const originalText = activeBtn ? activeBtn.innerHTML : '';
    if (activeBtn) {
      activeBtn.disabled = true;
      activeBtn.innerHTML = `
        <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        Формуємо ваш бокс...
      `;
    }

    const payload = (sport === 'running') 
      ? { sport: 'running', ...state.answers }
      : { sport: sport, ...state.sportAnswers[sport] };

    try {
      const res = await fetch(`${API_BASE}/api/generate-sport-box`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`Помилка сервера: ${res.status}`);
      }

      const data = await res.json();
      state.boxData = data;
      renderResultScreen(data, sport);
    } catch (err) {
      console.error('Error generating sport box:', err);
      alert(`Не вдалося сформувати бокс: ${err.message}. Будь ласка, спробуйте ще раз.`);
    } finally {
      if (activeBtn) {
        activeBtn.disabled = false;
        activeBtn.innerHTML = originalText;
      }
    }
  }

  // Render Result Screen
  function renderResultScreen(box, sport) {
    el('stepper-container')?.classList.add('hidden');
    const resultContainer = el('result-container');
    if (!resultContainer) return;
    resultContainer.classList.remove('hidden');
    document.body.classList.add('re-has-mobile-dock');

    const titleEl = el('box-distance-title');
    if (titleEl) {
      titleEl.textContent = box.box_title || `Стартовий бокс: ${box.distance_label}`;
    }

    state.selectedItems = {};
    state.variantSelections = {};
    state.variantPrices = {};
    state.swapIndex = {};
    state.customSelections = {};

    const budgetBadge = el('box-budget-badge');
    if (budgetBadge) {
      if (box.budget_info) {
        budgetBadge.classList.remove('hidden');
        if (box.budget_info.type === 'custom') {
          const customB = Math.round(box.budget_info.custom_budget);
          const totalP = Math.round(box.total_base_price);
          const savings = Math.round(box.budget_info.savings || 0);
          const isWithin = box.budget_info.within_budget !== false && totalP <= customB;
          let statusHtml = '';
          if (!isWithin) {
            statusHtml = `<span class="bg-amber-600 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">⚠️ Перевищує ліміт на ${totalP - customB} грн (зніміть зайве галочками)</span>`;
          } else if (savings > 0) {
            statusHtml = `<span class="bg-[#008239] text-[#fbfcff] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">Економія: ${savings} грн</span>`;
          } else {
            statusHtml = '<span class="bg-[#008239] text-[#fbfcff] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">✓ В межах бюджету</span>';
          }
          budgetBadge.innerHTML = `
            <span>🎯 Ваш бюджет: <strong class="text-[#1a1a1a] font-semibold">${customB} грн</strong></span>
            <span class="text-[#b6b9c1]">•</span>
            <span>Підібрано на суму: <strong class="text-[#1a1a1a] font-semibold">${totalP} грн</strong></span>
            ${statusHtml}
          `;
        } else {
          const tier = box.budget_info.price_tier || box.budget_info.tier;
          const tierLabel = box.budget_info.tier_label || (tier === 'economy' 
            ? '🟢 Економ' 
            : (tier === 'premium' ? '🟣 PRO / Еліта' : '🔵 Оптимальний'));
          budgetBadge.innerHTML = `
            <span>Цінова категорія: <strong class="text-[#1a1a1a] font-semibold">${tierLabel}</strong></span>
            <span class="text-[#b6b9c1]">•</span>
            <span>Базова сума: <strong class="text-[#1a1a1a] font-semibold">${Math.round(box.total_base_price)} грн</strong></span>
          `;
        }
      } else {
        budgetBadge.classList.add('hidden');
      }
    }

    const slotsGrid = el('slots-container');
    if (!slotsGrid) return;
    slotsGrid.innerHTML = '';

    // Order items management banner with Select All / Deselect All
    const helperCard = document.createElement('div');
    helperCard.className = 'bg-[#edf5ff] border border-[#bfd3ff] rounded-[14px] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5';
    helperCard.innerHTML = `
      <div class="flex items-center gap-2.5">
        <span class="text-2xl">🛒</span>
        <div>
          <h4 class="text-[13px] font-semibold text-[#1a1a1a]">Формування вашого замовлення</h4>
          <p class="text-xs text-[#4b5563]">Зніміть галочку з будь-якого товару, якщо він у вас вже є або ви не бажаєте його замовляти.</p>
        </div>
      </div>
      <div class="flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
        <button type="button" id="select-all-items-btn" class="text-xs font-medium px-3.5 py-2 rounded-lg bg-white border border-[#3960ff] text-[#3960ff] hover:bg-[#3960ff]/[0.06] transition-colors cursor-pointer">
          ✓ Обрати всі
        </button>
        <button type="button" id="deselect-all-items-btn" class="text-xs font-medium px-3.5 py-2 rounded-lg bg-white border border-[#d9dde6] text-[#4b5563] hover:text-[#d82929] hover:border-[#d82929] transition-colors cursor-pointer">
          ✕ Зняти всі
        </button>
      </div>
    `;
    slotsGrid.appendChild(helperCard);

    const userInputs = (sport === 'running') ? state.answers : state.sportAnswers[sport];
    const timelineHeading = el('luna-timeline-heading');
    if (timelineHeading) {
      const headingMap = {
        gym: 'Графік прийому у дні тренувань:',
        outdoor: 'План харчування на маршруті:',
        sleep: 'Режим прийому (ранок / вечір):'
      };
      timelineHeading.textContent = headingMap[sport] || 'Графік прийому на дистанції:';
    }

    const slotMetaList = getSlotMeta(sport, userInputs);

    slotMetaList.forEach((slotMeta) => {
      const items = box.slots[slotMeta.key] || [];
      if (items.length === 0) return;

      const slotSection = document.createElement('section');
      slotSection.className = 'bg-white border border-[#d5dae3] rounded-[12px] overflow-hidden mb-5';
      
      let itemsHtml = '';
      items.forEach((item, index) => {
        const itemKey = `${slotMeta.key}_${index}`;
        state.selectedItems[itemKey] = item.checked_by_default;

        const product = item.product;
        if (item.available_sizes && item.available_sizes.length > 0) {
          const matchedSize = item.available_sizes.find((s) => s.product_id === product.product_id) || item.available_sizes[0];
          state.variantSelections[itemKey] = matchedSize.product_id;
          if (matchedSize.price) state.variantPrices[itemKey] = matchedSize.price;
        }

        const itemTotal = (product.price * item.quantity_recommended).toFixed(0);

        let sizeSelectorHtml = '<div class="size-pills-wrap"></div>';
        if (item.available_sizes && item.available_sizes.length > 0) {
          const selectedId = state.variantSelections[itemKey];
          const pills = item.available_sizes.map((s) => {
            const isPillActive = s.product_id === selectedId;
            return `
              <button type="button" data-item-key="${itemKey}" data-product-id="${s.product_id}" data-size-name="${(s.name || product.name).replace(/"/g, '&quot;')}" data-size-price="${s.price || product.price}" class="size-pill text-xs px-3 py-1 rounded-full border transition-colors ${
                isPillActive 
                  ? 'border-[#1a1a1a] bg-[#1a1a1a] text-white font-semibold' 
                  : 'border-[#e5e7eb] bg-white text-[#1a1a1a] font-medium hover:border-[#3960ff]'
              }">
                ${s.size}
              </button>
            `;
          }).join('');

          sizeSelectorHtml = `
            <div class="size-pills-wrap mt-2.5 pt-2.5 border-t border-[#e5e7eb] flex items-center gap-2">
              <span class="text-xs font-medium text-[#4b5563]">Розмір:</span>
              <div class="flex items-center gap-1.5 flex-wrap">${pills}</div>
            </div>
          `;
        }

        const nonFoodSubtypes = ['anti_chafe', 'anti_chlorine', 'anti_chafe_cream', 'chamois_cream', 'anti_chafe_balm', 'skin_care'];
        const isNonFood = slotMeta.key === 'gear' || nonFoodSubtypes.includes(product.sub_type);
        const swapLabel = isNonFood ? '🔀 Замінити варіант' : '🔀 Замінити смак / бренд';
        const hasAlts = item.alternatives && item.alternatives.length > 0;
        const swapBtnHtml = hasAlts ? `
          <button type="button" data-item-key="${itemKey}" class="swap-item-btn text-xs font-medium text-[#3960ff] hover:bg-[#edf5ff] transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white border border-[#b6b9c1] cursor-pointer">
            <span>${swapLabel}</span>
          </button>
        ` : '';

        const isChecked = item.checked_by_default;
        itemsHtml += `
          <div class="item-card p-3.5 sm:p-4 rounded-xl border border-[#d9dde6] ${isChecked ? 'bg-[#feffff] hover:border-[#3960ff]' : 'opacity-55 bg-[#eef0f5]'} transition-colors flex flex-col gap-3">
            <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3">
              <div class="flex items-start gap-3 sm:gap-3.5 flex-1 min-w-0">
                <label class="item-checkbox-label cursor-pointer flex flex-col items-center gap-1.5 pt-1 select-none group flex-shrink-0" title="Натисніть, щоб додати або прибрати цей товар з кошика">
                  <input type="checkbox" data-item-key="${itemKey}" class="item-checkbox sr-only" ${isChecked ? 'checked' : ''}>
                  <div class="item-checkbox-box w-6 h-6 rounded-[4px] border flex items-center justify-center transition-colors ${
                    isChecked
                      ? 'border-[#3960ff] bg-[#3960ff] text-white'
                      : 'border-[#b6b9c1] bg-white text-transparent group-hover:border-[#3960ff]'
                  }">
                    <svg class="w-4 h-4 fill-current" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>
                  </div>
                  <span class="item-check-badge text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border transition-colors text-center whitespace-nowrap ${
                    isChecked
                      ? 'bg-[#edf5ff] text-[#3960ff] border-[#bfd3ff]'
                      : 'bg-[#eef0f5] text-[#4b5563] border-[#d9dde6]'
                  }">
                    ${isChecked ? 'В кошик' : 'Не додавати'}
                  </span>
                </label>

                <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-white border border-[#e5e7eb] flex-shrink-0 overflow-hidden flex items-center justify-center p-1">
                  <img src="${product.image}" alt="${product.name}" class="max-w-full max-h-full object-contain" onerror="this.src='https://placehold.co/100x100/edf5ff/3960ff?text=RE'">
                </div>

                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                    <span class="item-brand-label text-[11px] sm:text-xs text-[#4b5563] font-medium uppercase">${product.brand || 'Race Expert'}</span>
                    <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#edf5ff] text-[#3960ff]">${item.reason_badge}</span>
                  </div>
                  <h4 class="text-[13.5px] sm:text-sm font-medium text-[#1a1a1a] leading-snug line-clamp-2">
                    <a href="${product.url}" target="_blank" class="hover:text-[#3960ff] transition-colors">${product.name}</a>
                  </h4>
                  <p class="text-xs text-[#4b5563] mt-1 flex items-start gap-1.5">
                    <span class="inline-block w-1.5 h-1.5 rounded-full bg-[#f59e0b] mt-1.5 flex-shrink-0"></span>
                    <span>${item.timing_instruction}</span>
                  </p>
                </div>
              </div>

              <div class="flex items-baseline justify-between sm:block sm:text-right flex-shrink-0 border-t border-[#e5e7eb] sm:border-t-0 pt-2 sm:pt-0 pl-[72px] sm:pl-2">
                <div class="item-unit-price text-[11px] text-[#4b5563] sm:hidden">${item.quantity_recommended} шт × ${product.price} грн</div>
                <div>
                  <div class="item-price-display text-base sm:text-lg font-bold whitespace-nowrap ${isChecked ? 'text-[#1a1a1a]' : 'line-through text-[#96999f]'}">${itemTotal} грн</div>
                  <div class="item-unit-price text-[11px] text-[#4b5563] hidden sm:block whitespace-nowrap">${item.quantity_recommended} шт × ${product.price} грн</div>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between pt-1">
              ${sizeSelectorHtml}
              <div class="ml-auto">${swapBtnHtml}</div>
            </div>
          </div>
        `;
      });

      slotSection.innerHTML = `
        <div class="bg-[#eef1f6] px-4 md:px-6 py-3.5 border-b border-[#e8ebf2] flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="text-xl sm:text-2xl flex-shrink-0">${slotMeta.icon}</span>
            <div class="min-w-0">
              <h3 class="text-[14px] sm:text-base font-semibold text-[#1a1a1a] leading-tight">${slotMeta.title}</h3>
              <p class="text-xs text-[#4b5563] mt-0.5">${slotMeta.desc}</p>
            </div>
          </div>
          <span class="text-[11px] sm:text-xs font-medium px-2.5 sm:px-3 py-1 rounded-full bg-white border border-[#d5dae3] text-[#4b5563] flex-shrink-0 whitespace-nowrap">
            ${items.length} ${items.length === 1 ? 'позиція' : (items.length < 5 ? 'позиції' : 'позицій')}
          </span>
        </div>
        <div class="p-4 md:p-5 space-y-3">${itemsHtml}</div>
      `;

      slotsGrid.appendChild(slotSection);
    });

    updateLiveTotal();
    attachResultInteractions();

    fetchLunaConsultation(userInputs, box);
    const resultEl = el('result-container');
    if (resultEl) {
      requestAnimationFrame(() => {
        const y = resultEl.getBoundingClientRect().top + window.scrollY - 16;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      });
    }
  }

  // Call Luna AI Consultant
  async function fetchLunaConsultation(inputs, boxData) {
    const loadingEl = el('luna-loading');
    const contentEl = el('luna-content');
    if (loadingEl) loadingEl.classList.remove('hidden');
    if (contentEl) contentEl.classList.add('hidden');

    try {
      const res = await fetch(`${API_BASE}/api/luna-consult-box`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_inputs: inputs,
          generated_box: boxData,
          locale: 'uk'
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      if (!payload.ok || !payload.data) throw new Error('Invalid response');

      const data = payload.data;
      if (el('luna-safety-badge')) el('luna-safety-badge').textContent = data.safety_badge || '100% сумісність';
      if (el('luna-verdict')) el('luna-verdict').textContent = data.expert_verdict || '';
      if (el('luna-strategy')) el('luna-strategy').textContent = data.tactical_strategy || '';
      if (el('luna-pro-tip')) el('luna-pro-tip').textContent = data.pro_tip || '';

      const timelineList = el('luna-timeline-list');
      if (timelineList && data.timeline_steps) {
        timelineList.innerHTML = data.timeline_steps.map((st) => `
          <div class="p-2.5 rounded-lg bg-white border border-[#d9dde6] flex items-start gap-2.5">
            <span class="text-[11px] font-semibold text-[#3960ff] bg-[#edf5ff] px-2 py-0.5 rounded-[4px] flex-shrink-0">${st.timing}</span>
            <div class="text-xs text-[#4b5563]">
              <span class="font-semibold text-[#1a1a1a]">${st.product_name ? st.product_name + ': ' : ''}</span>
              ${st.instruction}
            </div>
          </div>
        `).join('');
      }

      if (loadingEl) loadingEl.classList.add('hidden');
      if (contentEl) contentEl.classList.remove('hidden');
    } catch (err) {
      console.warn('Luna consultation fetch failed:', err);
      if (loadingEl) loadingEl.classList.add('hidden');
    }
  }

  // Handle Result Interactions (Checkboxes, Swaps, Sizes)
  function attachResultInteractions() {
    document.querySelectorAll('.item-checkbox').forEach((checkbox) => {
      checkbox.addEventListener('change', (e) => {
        const key = checkbox.dataset.itemKey;
        const isChecked = checkbox.checked;
        state.selectedItems[key] = isChecked;

        const label = checkbox.closest('label');
        if (label) {
          const box = label.querySelector('.item-checkbox-box');
          if (box) {
            if (isChecked) {
              box.className = 'item-checkbox-box w-6 h-6 rounded-[4px] border flex items-center justify-center transition-colors border-[#3960ff] bg-[#3960ff] text-white';
            } else {
              box.className = 'item-checkbox-box w-6 h-6 rounded-[4px] border flex items-center justify-center transition-colors border-[#b6b9c1] bg-white text-transparent group-hover:border-[#3960ff]';
            }
          }
          const badge = label.querySelector('.item-check-badge');
          if (badge) {
            if (isChecked) {
              badge.className = 'item-check-badge text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border transition-colors text-center whitespace-nowrap bg-[#edf5ff] text-[#3960ff] border-[#bfd3ff]';
              badge.textContent = 'В кошик';
            } else {
              badge.className = 'item-check-badge text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border transition-colors text-center whitespace-nowrap bg-[#eef0f5] text-[#4b5563] border-[#d9dde6]';
              badge.textContent = 'Не додавати';
            }
          }
        }

        const card = checkbox.closest('.item-card');
        if (card) {
          const priceDiv = card.querySelector('.item-price-display');
          if (isChecked) {
            card.classList.remove('opacity-55', 'bg-[#eef0f5]');
            card.classList.add('bg-[#feffff]', 'hover:border-[#3960ff]');
            if (priceDiv) {
              priceDiv.classList.remove('line-through', 'text-[#96999f]');
              priceDiv.classList.add('text-[#1a1a1a]');
            }
          } else {
            card.classList.remove('bg-[#feffff]', 'hover:border-[#3960ff]');
            card.classList.add('opacity-55', 'bg-[#eef0f5]');
            if (priceDiv) {
              priceDiv.classList.remove('text-[#1a1a1a]');
              priceDiv.classList.add('line-through', 'text-[#96999f]');
            }
          }
        }

        updateLiveTotal();
      });
    });

    // Select All / Deselect All Controls
    const selectAllBtn = el('select-all-items-btn');
    if (selectAllBtn) {
      selectAllBtn.onclick = () => {
        document.querySelectorAll('.item-checkbox').forEach((cb) => {
          if (!cb.checked) {
            cb.checked = true;
            cb.dispatchEvent(new Event('change'));
          }
        });
      };
    }

    const deselectAllBtn = el('deselect-all-items-btn');
    if (deselectAllBtn) {
      deselectAllBtn.onclick = () => {
        document.querySelectorAll('.item-checkbox').forEach((cb) => {
          if (cb.checked) {
            cb.checked = false;
            cb.dispatchEvent(new Event('change'));
          }
        });
      };
    }

    function bindSizePills(rootEl) {
      rootEl.querySelectorAll('.size-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          const key = pill.dataset.itemKey;
          const productId = parseInt(pill.dataset.productId, 10);
          const sizeName = pill.dataset.sizeName;
          const sizePrice = parseFloat(pill.dataset.sizePrice);
          state.variantSelections[key] = productId;
          if (!isNaN(sizePrice)) state.variantPrices[key] = sizePrice;

          const card = pill.closest('.item-card');
          if (card) {
            const titleLink = card.querySelector('h4 a');
            if (titleLink && sizeName) titleLink.textContent = sizeName;
            const lastUnder = key.lastIndexOf('_');
            const slot = key.substring(0, lastUnder);
            const idx = parseInt(key.substring(lastUnder + 1), 10);
            const item = state.boxData?.slots?.[slot]?.[idx];
            if (item && !isNaN(sizePrice)) {
              const priceDiv = card.querySelector('.item-price-display');
              if (priceDiv) priceDiv.textContent = `${Math.round(sizePrice * item.quantity_recommended)} грн`;
              card.querySelectorAll('.item-unit-price').forEach((el) => {
                el.textContent = `${item.quantity_recommended} шт × ${sizePrice} грн`;
              });
            }
          }

          pill.parentElement.querySelectorAll('.size-pill').forEach((p) => {
            p.className = 'size-pill text-xs font-medium px-3 py-1 rounded-full border transition-colors border-[#e5e7eb] bg-white text-[#1a1a1a] hover:border-[#3960ff]';
          });
          pill.className = 'size-pill text-xs font-semibold px-3 py-1 rounded-full border transition-colors border-[#1a1a1a] bg-[#1a1a1a] text-white';
          updateLiveTotal();
        });
      });
    }

    bindSizePills(document);

    // Swap item button (cycle through alternative flavors/brands/models)
    document.querySelectorAll('.swap-item-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.itemKey;
        const lastUnder = key.lastIndexOf('_');
        const slot = key.substring(0, lastUnder);
        const idx = parseInt(key.substring(lastUnder + 1), 10);
        const item = state.boxData.slots[slot][idx];
        if (!item || !item.alternatives || item.alternatives.length === 0) return;

        state.swapIndex[key] = state.swapIndex[key] || 0;
        const currentAltIdx = state.swapIndex[key];
        const allOptions = [item.product, ...item.alternatives];
        const nextAltIdx = (currentAltIdx + 1) % allOptions.length;
        state.swapIndex[key] = nextAltIdx;

        const newProduct = allOptions[nextAltIdx];
        state.customSelections[key] = newProduct;
        delete state.variantSelections[key];
        delete state.variantPrices[key];

        const card = btn.closest('.item-card');
        if (card) {
          const img = card.querySelector('img');
          if (img) {
            img.src = newProduct.image;
            img.alt = newProduct.name || '';
          }
          const titleLink = card.querySelector('h4 a');
          if (titleLink) {
            titleLink.textContent = newProduct.name;
            titleLink.href = newProduct.url || '#';
          }
          const brandSpan = card.querySelector('.item-brand-label');
          if (brandSpan) brandSpan.textContent = (newProduct.brand || 'Race Expert').toUpperCase();
          
          const priceDiv = card.querySelector('.item-price-display');
          if (priceDiv) {
            priceDiv.textContent = `${Math.round(newProduct.price * item.quantity_recommended)} грн`;
          }
          card.querySelectorAll('.item-unit-price').forEach((el) => {
            el.textContent = `${item.quantity_recommended} шт × ${newProduct.price} грн`;
          });

          const sizeWrap = card.querySelector('.size-pills-wrap');
          const sizes = newProduct.available_sizes || (nextAltIdx === 0 ? item.available_sizes : null);
          if (sizeWrap) {
            if (sizes && sizes.length > 0) {
              const matched = sizes.find((s) => s.product_id === newProduct.product_id) || sizes[0];
              state.variantSelections[key] = matched.product_id;
              if (matched.price) state.variantPrices[key] = matched.price;
              const pills = sizes.map((s) => {
                const isPillActive = s.product_id === state.variantSelections[key];
                return `
                  <button type="button" data-item-key="${key}" data-product-id="${s.product_id}" data-size-name="${(s.name || newProduct.name).replace(/"/g, '&quot;')}" data-size-price="${s.price || newProduct.price}" class="size-pill text-xs px-3 py-1 rounded-full border transition-colors ${
                    isPillActive
                      ? 'border-[#1a1a1a] bg-[#1a1a1a] text-white font-semibold'
                      : 'border-[#e5e7eb] bg-white text-[#1a1a1a] font-medium hover:border-[#3960ff]'
                  }">
                    ${s.size}
                  </button>
                `;
              }).join('');
              sizeWrap.className = 'size-pills-wrap mt-2.5 pt-2.5 border-t border-[#e5e7eb] flex items-center gap-2';
              sizeWrap.innerHTML = `<span class="text-xs font-medium text-[#4b5563]">Розмір:</span><div class="flex items-center gap-1.5 flex-wrap">${pills}</div>`;
              bindSizePills(sizeWrap);
            } else {
              sizeWrap.className = 'size-pills-wrap';
              sizeWrap.innerHTML = '';
            }
          }
        }

        updateLiveTotal();
      });
    });

    const buyBtn = el('buy-box-btn');
    if (buyBtn) {
      buyBtn.onclick = handleBuyBoxClick;
    }

    const heroBuyBtn = el('hero-buy-box-btn');
    if (heroBuyBtn) {
      heroBuyBtn.onclick = handleBuyBoxClick;
    }
  }

  // Recalculate Live Total
  function updateLiveTotal() {
    if (!state.boxData) return;

    let totalPrice = 0;
    let selectedCount = 0;
    let totalItemsCount = 0;

    const slotNames = ['energy', 'hydration', 'gear', 'care_recovery'];
    slotNames.forEach((slot) => {
      const items = state.boxData.slots[slot] || [];
      items.forEach((item, idx) => {
        totalItemsCount++;
        const key = `${slot}_${idx}`;
        if (state.selectedItems[key]) {
          const activeProduct = state.customSelections[key] || item.product;
          const activePrice = state.variantPrices?.[key] || activeProduct.price;
          totalPrice += activePrice * item.quantity_recommended;
          selectedCount++;
        }
      });
    });

    const totalDisplay = el('total-box-price');
    if (totalDisplay) {
      totalDisplay.textContent = `${Math.round(totalPrice)} грн`;
    }

    const heroPrice = el('hero-box-price');
    if (heroPrice) {
      heroPrice.textContent = `${Math.round(totalPrice)} грн`;
    }

    const countDisplay = el('selected-items-count');
    if (countDisplay) {
      countDisplay.textContent = `${selectedCount} з ${totalItemsCount} ${totalItemsCount === 1 ? 'позиції' : (totalItemsCount < 5 ? 'позицій' : 'позицій')}`;
    }

    const deliveryFill = el('mobile-delivery-fill');
    if (deliveryFill) {
      const pct = Math.min(100, Math.max(0, Math.round((totalPrice / 2500) * 100)));
      deliveryFill.style.width = `${pct}%`;
    }

    const buyBtn = el('buy-box-btn');
    if (buyBtn && !state.isCheckingOut) {
      if (selectedCount === 0) {
        buyBtn.disabled = true;
        buyBtn.innerHTML = `<span>Оберіть товар</span>`;
        buyBtn.className = 'min-h-[44px] md:min-h-[46px] py-2.5 md:py-3 px-4 sm:px-8 rounded-[8px] bg-[#eef0f5] text-[#96999f] font-semibold text-sm sm:text-[15px] cursor-not-allowed transition-colors flex items-center justify-center gap-2 whitespace-nowrap';
      } else if (selectedCount === totalItemsCount) {
        buyBtn.disabled = false;
        buyBtn.innerHTML = `
          <svg class="w-5 h-5 fill-current flex-shrink-0" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"></path></svg>
          <span>Купити (${selectedCount} шт)<span class="hidden sm:inline"> • ${Math.round(totalPrice)} грн</span></span>
        `;
        buyBtn.className = 'min-h-[44px] md:min-h-[46px] py-2.5 md:py-3 px-4 sm:px-8 rounded-[8px] bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-sm sm:text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap';
      } else {
        buyBtn.disabled = false;
        buyBtn.innerHTML = `
          <svg class="w-5 h-5 fill-current flex-shrink-0" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"></path></svg>
          <span>Купити (${selectedCount}/${totalItemsCount})<span class="hidden sm:inline"> • ${Math.round(totalPrice)} грн</span></span>
        `;
        buyBtn.className = 'min-h-[44px] md:min-h-[46px] py-2.5 md:py-3 px-4 sm:px-8 rounded-[8px] bg-[#3960ff] hover:bg-[#2f54e0] active:bg-[#152566] text-white font-semibold text-sm sm:text-[15px] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap';
      }
    }

    const heroBuyBtn = el('hero-buy-box-btn');
    if (heroBuyBtn && !state.isCheckingOut) {
      if (selectedCount === 0) {
        heroBuyBtn.disabled = true;
        heroBuyBtn.innerHTML = `<span>Оберіть хоча б 1 товар</span>`;
        heroBuyBtn.className = 'py-3 px-5 rounded-lg bg-[#eef0f5] text-[#96999f] font-semibold text-xs sm:text-sm cursor-not-allowed transition-colors flex items-center justify-center gap-1.5';
      } else if (selectedCount === totalItemsCount) {
        heroBuyBtn.disabled = false;
        heroBuyBtn.innerHTML = `
          <svg class="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"></path></svg>
          <span>Купити весь бокс</span>
        `;
        heroBuyBtn.className = 'py-3 px-5 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer';
      } else {
        heroBuyBtn.disabled = false;
        heroBuyBtn.innerHTML = `
          <svg class="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"></path></svg>
          <span>Купити обрані (${selectedCount})</span>
        `;
        heroBuyBtn.className = 'py-3 px-5 rounded-lg bg-[#3960ff] hover:bg-[#2f54e0] text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer';
      }
    }
  }

  // OpenCart Multi-Add Queue Engine
  async function handleBuyBoxClick() {
    if (state.isCheckingOut || !state.boxData) {
      // If box is not generated yet, scroll to generator
      if (!state.boxData) {
        const submitBtn = (state.sport === 'running') ? el('step-7-submit') : el('other-sport-submit');
        if (submitBtn) {
          submitBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
      return;
    }

    const itemsToAdd = [];
    const slotNames = ['energy', 'hydration', 'gear', 'care_recovery'];
    slotNames.forEach((slot) => {
      const items = state.boxData.slots[slot] || [];
      items.forEach((item, idx) => {
        const key = `${slot}_${idx}`;
        if (state.selectedItems[key]) {
          const activeProduct = state.customSelections[key] || item.product;
          const finalProductId = state.variantSelections[key] || activeProduct.product_id;
          itemsToAdd.push({
            productId: finalProductId,
            quantity: item.quantity_recommended,
            name: activeProduct.name,
            price: activeProduct.price
          });
        }
      });
    });

    if (itemsToAdd.length === 0) {
      alert('Будь ласка, оберіть хоча б один товар для покупки.');
      return;
    }

    state.isCheckingOut = true;
    const buyBtn = el('buy-box-btn');
    const heroBuyBtn = el('hero-buy-box-btn');
    const checkoutStatusEl = el('checkout-status-message');
    if (checkoutStatusEl) {
      checkoutStatusEl.classList.remove('hidden', 'text-rose-600', 'text-emerald-600');
      checkoutStatusEl.classList.add('text-blue-700');
      checkoutStatusEl.textContent = 'Ініціалізація кошика магазину...';
    }

    try {
      if (buyBtn) {
        buyBtn.disabled = true;
        buyBtn.innerHTML = `
          <svg class="animate-spin -ml-1 mr-2 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          Додаємо бокс до кошика...
        `;
      }

      // Спроба пакетного додавання (1 атомарний HTTP POST-запит)
      const bulkResult = await addBulkProducts(itemsToAdd);

      if (!bulkResult.success) {
        // Плавний fallback на поштучне додавання якщо пакетний ендпоінт ще не підключено в OpenCart
        for (let i = 0; i < itemsToAdd.length; i++) {
          const it = itemsToAdd[i];
          if (buyBtn) {
            buyBtn.innerHTML = `
              <svg class="animate-spin -ml-1 mr-2 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
              </svg>
              Додаємо товар ${i + 1} з ${itemsToAdd.length}...
            `;
          }

          if (checkoutStatusEl) {
            checkoutStatusEl.textContent = `Додаємо до кошика: "${it.name}" (${i + 1}/${itemsToAdd.length})`;
          }

          const addResult = await addProductWithRetry(it.productId, it.quantity);

          if (!addResult.success) {
            const errorMsg = addResult.error || 'Помилка з’єднання з магазином';
            throw new Error(`Не вдалося додати товар "${it.name}" (ID ${it.productId}): ${errorMsg}`);
          }
        }
      }

      if (buyBtn) {
        buyBtn.innerHTML = `
          <svg class="w-5 h-5 text-white inline-block" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
          </svg>
          Всі товари додано! Переходимо...
        `;
      }

      if (checkoutStatusEl) {
        checkoutStatusEl.classList.remove('text-[#3960ff]');
        checkoutStatusEl.classList.add('text-[#008239]');
        if (bulkResult.simulated && isVercelDemoHost()) {
          checkoutStatusEl.textContent = `✅ Демо-режим: сформовано пакет із ${itemsToAdd.length} позицій для передачі в кошик raceexpert.com.ua.`;
        } else {
          checkoutStatusEl.textContent = `✅ Успішно додано ${itemsToAdd.length} позицій! Відкриваємо кошик магазину...`;
        }
      }

      if (bulkResult.simulated && isVercelDemoHost()) {
        setTimeout(() => {
          state.isCheckingOut = false;
          updateLiveTotal();
        }, 2000);
        return;
      }

      setTimeout(() => {
        const cartUrl = window.location.hostname.includes('raceexpert.com.ua')
          ? '/index.php?route=checkout/cart'
          : 'https://raceexpert.com.ua/index.php?route=checkout/cart';
        window.location.href = cartUrl;
      }, 1200);

    } catch (err) {
      console.error('Checkout error:', err);
      state.isCheckingOut = false;
      updateLiveTotal();

      if (checkoutStatusEl) {
        checkoutStatusEl.classList.remove('text-[#3960ff]', 'text-[#008239]');
        checkoutStatusEl.classList.add('text-rose-600');
        checkoutStatusEl.innerHTML = `⚠️ ${err.message}. Будь ласка, спробуйте ще раз або відкрийте товари на сайті.`;
      }
    }
  }

  function isVercelDemoHost() {
    return window.location.hostname.endsWith('.vercel.app') && !window.FORCE_LIVE_OPENCART;
  }

  function isDemoCheckoutHost() {
    const host = window.location.hostname;
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '185.25.119.96' ||
      host.endsWith('.vercel.app')
    ) && !window.FORCE_LIVE_OPENCART;
  }

  async function addBulkProducts(items) {
    if (isDemoCheckoutHost()) {
      await new Promise((r) => setTimeout(r, 200));
      return { success: true, simulated: true };
    }

    const endpoint = window.location.hostname.includes('raceexpert.com.ua')
      ? '/index.php?route=checkout/quiz_cart/add_bulk'
      : 'https://raceexpert.com.ua/index.php?route=checkout/quiz_cart/add_bulk';

    try {
      const payload = {
        items: items.map(it => ({
          product_id: it.productId,
          quantity: it.quantity
        }))
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify(payload),
        credentials: 'include'
      });

      if (!res.ok) {
        return { success: false, status: res.status, error: `HTTP ${res.status}` };
      }

      const json = await res.json();
      if (json && json.success) {
        return { success: true, data: json };
      }
      return { success: false, error: json.error || 'Не вдалося додати товари' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function addProductWithRetry(productId, quantity, maxRetries = 2) {
    if (isDemoCheckoutHost()) {
      await new Promise((r) => setTimeout(r, 200));
      return { success: true, simulated: true };
    }

    const endpoint = window.location.hostname.includes('raceexpert.com.ua')
      ? '/index.php?route=checkout/cart/add'
      : 'https://raceexpert.com.ua/index.php?route=checkout/cart/add';

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const formData = new URLSearchParams();
        formData.append('product_id', productId);
        formData.append('quantity', quantity);

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: formData,
          credentials: 'include'
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json.success) return { success: true };
        if (json.error) {
          if (json.error.option) {
            return { success: false, error: 'Необхідно обрати опцію товару (смак/розмір)' };
          }
          return { success: false, error: json.error };
        }
        return { success: true };
      } catch (err) {
        if (attempt === maxRetries) return { success: false, error: err.message };
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    return { success: false, error: 'Перевищено час очікування відповіді' };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
