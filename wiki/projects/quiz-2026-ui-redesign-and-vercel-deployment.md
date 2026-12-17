---
schema_version: 2
id: "document.quiz-2026-ui-redesign-and-vercel-deployment"
type: "document"
title: "Оновлення дизайну 2026 (desktop + mobile), деплой на Vercel та UI-архів для розробника"
description: "Адаптація верстки квіз-конструктора під фінальний дизайн product-overview-demo (`new-ui-2026`), безсерверний деплой на Vercel (`race-expert-quiz`) та передача архіву `raceexpert-quiz-ui-2026-12-15.zip`."
tags: ["project:quiz-product-set-generator", "domain:web-design", "capability:ui-design", "topic:deployment", "topic:frontend", "workflow:implementation", "language:uk"]
source: {"raw_path": "raw/sources/2026-12-15-ui-redesign-vercel-demo-and-handoff.md"}
dates: {"added_at": "2026-12-15T23:15:00+02:00", "updated_at": "2026-12-15T23:15:00+02:00"}
relations: [{"type": "applies-to", "target": "project.quiz-product-set-generator"}, {"type": "references", "target": "document.quiz-developer-deployment-and-opencart-integration-guide"}, {"type": "references", "target": "document.quiz-multi-sport-complete-pack-architecture"}]
aliases: ["Race Expert 2026 Quiz UI", "Vercel Quiz Demo Deployment", "raceexpert-quiz-ui handoff"]
status: "active"
---

# Оновлення дизайну 2026, деплой на Vercel та UI-архів

## 1. Узгодження верстки з `product-overview-demo` (Desktop + Mobile)

Фронтенд квізу ([public/runner_box.html](../../public/runner_box.html), [public/runner_box.js](../../public/runner_box.js)) приведено у відповідність до фінального референсу (`https://n8n.raceexpert-tools.net.ua/re-products-demo/product-overview-demo/` та `/mobile/`):

* **Токени стилю:** шрифт `Inter`, світла основа `#feffff`, акцент `#3960ff` (`#2f54e0` hover, `#152566` active), м'який фон `#edf5ff`, сервісні поверхні `#eef0f5` / `#eef1f6`, плоскі картки з рамкою `#d5dae3` / `#b6b9c1`.
* **Desktop (`>=768px`):** промо-смужка доставки + утилітна панель `#eef0f5` + липка шапка (`80px`), хлібні крихти, ширина контейнера `1280px`, 4-колонковий футер із банером підписки `#edf5ff` та `On-line забіги`.
* **Mobile (`<768px`):** шапка відкріплена при скролі (`position: relative`), 2-рядна розкладка (гамбургер `#mobile-menu-toggle` + висувне меню `#mobile-nav-drawer`, центрований логотип + зірки, пошук), смужка безкоштовної доставки `#mobile-delivery-track` розташована **під шапкою**, нижній фіксований док `#sticky-bar` із відступом футера `.re-has-mobile-dock` та згортаємі акордеони `.re-footer-acc`.
* **ШІ-картка Луни (`#luna-card`):** оформлена у стилі «Короткий огляд ШІ» (`.re-ai-panel` із темним заголовком `#0f172a → #1e293b`, бейджем `#2557ff`, адаптивним перенесенням `#luna-safety-badge` і чат-бульбашкою `#f2f5fb`).
* **Адаптація карток товарів у результатах (`.item-card`):** на вузьких екранах (`390px`) блок ціни відділяється охайним нижнім рядком без накладання на назву чи рольовий бейдж.

---

## 2. Архітектура деплою на Vercel (`race-expert-quiz`)

* **Live Production URL:** `https://race-expert-quiz.vercel.app/` (Team: `aiautomation-9862`, Preview захищено SSO, Production публічний з заголовком `X-Robots-Tag: noindex, nofollow`).
* **Python Serverless entrypoint ([api/index.py](../../api/index.py)):** обгортає `QuizHTTPHandler` із кореневого `server.py` через `importlib.util.spec_from_file_location` (щоб уникнути колізії з `test-quiz-sandbox/server.py`) та відновлює шлях `/api/*` з параметра `?__route=:path*`.
* **Роутинг та ізоляція ([vercel.json](../../vercel.json), [.vercelignore](../../.vercelignore)):** маршрути `/`, `/index.html`, `/quiz.html`, `/runner-box`, `/box`, `/sport-box` ведуть на `/runner_box.html`; `.env*`, `tests/`, `raw/`, `wiki/`, `handoff/` та застарілі бандли виключено з бандла та CDN.
* **Демо-режим кошика на Vercel:** `isVercelDemoHost()` / `isDemoCheckoutHost()` у `public/runner_box.js` симулюють пакетне додавання без CORS-помилок для демонстрації, зберігаючи `window.FORCE_LIVE_OPENCART` для тестів.
* **Відомий нюанс середовища:** live MySQL-перевірка наявності (`stock_checker.py`) на Vercel працює в реальному часі, тоді як поточний ключ `OPENAI` повертає HTTP `401`, тому `/api/luna-consult-box` коректно працює через `luna_expert_template` fallback.

---

## 3. UI-пакет передачі розробнику

* **Архів:** `handoff/raceexpert-quiz-ui-2026-12-15.zip` (`37 755` байт, виключено з Vercel).
* **Склад (`raceexpert-quiz-ui/`):** `runner_box.html` (відносний шлях `./runner_box.js`), `runner_box.js`, `README.md`.
* **Перевірки після фінальних правок:** `pytest` (12 таргетованих тестів сервер/Vercel/E2E) — пройдено; `node tests/browser_e2e_test.cjs http://127.0.0.1:8000` — пройдено без JS-помилок; Chrome `1440×900` та `390×844` — 0 помилок консолі та 0 горизонтального переповнення; live Vercel smoke check — `ok`.
