# Race Expert Quiz & Starter Box Builder

Інтелектуальний сервіс генерації персональних стартових та тренувальних боксів (Т-наборів) для інтернет-магазину [Race Expert](https://raceexpert.com.ua).

Сервіс покриває **6 ключових дисциплін**: **Біг, Велоспорт, Триатлон, Зал / Фітнес, Походи / ЇDLO, Сон та відновлення**.

* **Живий демо-стенд (Vercel):** https://race-expert-quiz.vercel.app
* **Повний посібник розробника (усі ендпоінти та налаштування):** [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md)

---

## 🚀 Ключові можливості системи

1. **Миттєвий алгоритмічний підбір (< 5 мс):**
   - Усі каталоги товарів та матриці сумісності попередньо валідовані та зберігаються в оптимізованому JSON-форматі.
   - Відсутнє блокуюче навантаження на базу даних OpenCart під час кожного кліку покупця.

2. **Захист від шлункового дискомфорту (Single Gel Brand Rule):**
   - Алгоритм бігових та мультиспортивних наборів закріплює єдиний базовий бренд гелів (Nutrend, SiS, Maurten, Precision Fuel або PowerBar) на всю дистанцію.
   - Запобігає небезпечному змішуванню різноосмолярних вуглеводних формул (наприклад, мальтодекстрин SiS проти ізомальтулози Nutrend).

3. **3-рівнева оптимізація під точний бюджет покупця:**
   - Пресети вартості: **Базовий / Економ, Оптимальний, Максимальний / Pro** та підтримка довільного бюджету покупця (Custom Number).
   - Розумний алгоритм балансування кількості та вартості: пріоритет віддається життєво необхідним позиціям харчування та гідратації, а спеціалізовані аксесуари захищені від випадкової заміни.

4. **Інтерактивний вибір товарів покупцем:**
   - На фінальному екрані покупець може гнучко знімати або повертати окремі товари за допомогою інтерактивних галочок `[✓ В кошик]`.
   - Загальна сума боксу перераховується на льоту на клієнті.

5. **Пакетне додавання в кошик OpenCart за 1 клік:**
   - Весь сформований бокс передається в кошик покупця одним атомарним POST-запитом без черги запитів та затримок.

---

## 📁 Структура репозиторію

```text
├── server.py                   # Легковаговий виробничий HTTP-сервер (Python 3.10+)
├── api/index.py                # Python Serverless обгортка для деплою на Vercel
├── runner_box_engine.py        # Алгоритмічний рушій підбору бігових боксів
├── multi_sport_engine.py       # Алгоритмічний рушій для велоспорту, триатлону, залу, походів та сну
├── stock_checker.py            # Модуль перевірки залишків товарів у MySQL OpenCart
├── luna_box_consultant.py      # ШІ-консультант Луна (GPT + детермінований локальний фолбек)
│
├── running_catalog.json        # Очищений каталог товарів для бігу (456 товарів)
├── cycling_catalog.json        # Каталог товарів для велоспорту (38 товарів)
├── triathlon_catalog.json      # Каталог товарів для триатлону (34 товари)
├── gym_catalog.json            # Каталог товарів для фітнесу та залу (43 товари)
├── outdoor_catalog.json        # Каталог сублімованого харчування та походів ЇDLO (32 товари)
├── sleep_catalog.json          # Каталог добавок для сну та відновлення (27 товарів, 0 мг кофеїну)
│
├── public/                     # Клієнтський інтерфейс
│   ├── runner_box.html         # Адаптивний UI (Tailwind CSS CDN, мобільна оптимізація)
│   └── runner_box.js           # Логіка форми, фільтрів, розрахунку та зв'язку з кошиком
│
├── integrations/               # Готові модулі інтеграції
│   └── opencart/               # PHP-контролер пакетного додавання в кошик OpenCart
│       └── catalog/controller/checkout/quiz_cart.php
│
├── Dockerfile                  # Production-образ (Python 3.12-slim)
├── docker-compose.yml          # Маніфест швидкого запуску контейнера
├── .env.example                # Шаблон змінних оточення з коментарями
├── requirements.txt            # Залежності середовища та тестів
└── tests/                      # Автоматизовані тести перевірки конфігурації та логіки
```

---

## 🛠️ Швидкий старт та розгортання

### Варіант 1: Запуск через Docker Compose (Рекомендовано)

1. Клонуйте репозиторій на сервер:
   ```bash
   git clone https://github.com/voyfur/re_quiz.git /var/www/raceexpert-quiz
   cd /var/www/raceexpert-quiz
   ```

2. Створіть файл оточення:
   ```bash
   cp .env.example .env
   ```

3. Запустіть сервіс у фоновому режимі:
   ```bash
   docker compose up -d
   ```

Сервіс автоматично запуститься на порту `8000` із перезапуском у разі збоїв (`restart: always`) та перевіркою працездатності (healthcheck).

---

### Варіант 2: Запуск через systemd (Native Linux Service)

Якщо на сервері не використовується Docker, сервіс можна запустити як штатну службу Linux:

1. Створіть юніт-файл `/etc/systemd/system/quiz.service`:
   ```ini
   [Unit]
   Description=Race Expert Quiz & Starter Box Builder
   After=network.target

   [Service]
   Type=simple
   User=www-data
   WorkingDirectory=/var/www/raceexpert-quiz
   EnvironmentFile=/var/www/raceexpert-quiz/.env
   ExecStart=/usr/bin/python3 /var/www/raceexpert-quiz/server.py
   Restart=always
   RestartSec=5

   [Install]
   WantedBy=multi-user.target
   ```

2. Активуйте та запустіть службу:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now quiz.service
   sudo systemctl status quiz.service
   ```

---

## 🌐 Налаштування Nginx Reverse Proxy (Основний домен магазину)

**Рекомендований маршрут:** `https://raceexpert.com.ua/quiz/`

Проксіювання запитів через Nginx основного домену забезпечує три критичні переваги:
1. **Єдиний домен (`Same-Origin`):** Квіз і OpenCart знаходяться в одному джерелі.
2. **Спільні Cookies сесії OpenCart (`OCSESSID`):** Коли покупець додає бокс у кошик, браузер автоматично передає активну сесійну куку OpenCart. Немає блокування сторонніх cookies сучасними браузерами (Safari ITP, Chrome Privacy Sandbox).
3. **Відсутність проблем із CORS:** Запити виконуються без додаткових заголовків і preflight-затримок OPTIONS.

### Конфігурація Nginx

Додайте цей блок усередину `server { ... }` основного сайту `/etc/nginx/sites-available/raceexpert.com.ua`:

```nginx
# Race Expert Quiz & Box Builder
location = /quiz {
    return 301 /quiz/;
}

location /quiz/ {
    proxy_pass http://127.0.0.1:8000/;
    proxy_http_version 1.1;
    
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    
    # Підтримка передачі cookies сесії OpenCart (OCSESSID)
    proxy_pass_header Set-Cookie;
    proxy_cookie_path / /;

    proxy_connect_timeout 10s;
    proxy_read_timeout 60s;
}
```

Після збереження перевірте конфігурацію та перезавантажте Nginx:
```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## 🛒 Інтеграція з кошиком OpenCart

У репозиторії підготовлено готовий PHP-контролер для OpenCart 2.3 / 3.x:
`integrations/opencart/catalog/controller/checkout/quiz_cart.php`

> **Важливе архітектурне зауваження:** Контролер розміщується саме в `catalog/controller/checkout/` (маршрут `checkout/quiz_cart/add_bulk`), а не в `api/`. В OpenCart обробник сесії для маршрутів з префіксом `api/` ігнорує сесійні cookies покупця (`OCSESSID`) та очікує системний токен. Розміщення в `checkout/` забезпечує 100% збереження кошика реального покупця у браузері.

### Встановлення контролера:
1. Скопіюйте файл у структуру каталогу магазину:
   ```bash
   cp /var/www/raceexpert-quiz/integrations/opencart/catalog/controller/checkout/quiz_cart.php \
      /var/www/raceexpert.com.ua/catalog/controller/checkout/quiz_cart.php
   ```

2. Контролер реєструє ендпоінт:
   `POST /index.php?route=checkout/quiz_cart/add_bulk`

3. **Підтримка OpenCart 4.x (опціонально):**
   Для OpenCart 4.x файл контролера розміщується у `extension/raceexpert/catalog/controller/checkout/quiz_cart.php` із простором імен `namespace Opencart\Catalog\Controller\Extension\Raceexpert\Checkout;` та успадкуванням `extends \Opencart\System\Engine\Controller`.

4. **Як це працює:**
   - Приймає JSON-масив товарів:
     ```json
     {
       "items": [
         {"product_id": 1940, "quantity": 4},
         {"product_id": 3110, "quantity": 1},
         {"product_id": 5422, "quantity": 2}
       ]
     }
     ```
   - Викликає нативний метод OpenCart `$this->cart->add($product_id, $quantity)` для кожної позиції.
   - Очищує закешовані методи доставки та оплати в сесії (`shipping_methods`, `payment_methods`), гарантуючи актуальний перерахунок кошика.
   - Повертає статус успіху, загальну кількість товарів та URL для переходу в кошик:
     ```json
     {
       "success": true,
       "added_items": 7,
       "total_items": 7,
       "redirect": "https://raceexpert.com.ua/index.php?route=checkout/cart"
     }
     ```

---

## 🔍 Перевірка роботи API через curl

### 1. Перевірка статусу працездатності (Healthcheck)
```bash
curl -f http://127.0.0.1:8000/api/health
```

### 2. Генерація боксу за видом спорту (`running`, `cycling`, `triathlon`, `gym`, `outdoor`, `sleep`)
```bash
curl -X POST http://127.0.0.1:8000/api/generate-sport-box \
  -H "Content-Type: application/json" \
  -d '{
    "sport": "running",
    "distance": "42k",
    "pace_target": "record",
    "weather": "hot",
    "stomach_type": "normal",
    "caffeine_preference": "boost",
    "body_concerns": ["cramps"],
    "gear_needed": ["belt"],
    "price_tier": "standard"
  }'
```

### 3. Запит консультації ШІ Луни
```bash
curl -X POST http://127.0.0.1:8000/api/luna-consult-box \
  -H "Content-Type: application/json" \
  -d '{
    "locale": "uk",
    "user_inputs": {"sport": "cycling", "distance_format": "long", "weather": "moderate"},
    "generated_box": {"sport": "cycling", "total_base_price": 3485}
  }'
```

### 4. Тест пакетного додавання в кошик OpenCart
```bash
curl -X POST https://raceexpert.com.ua/index.php?route=checkout/quiz_cart/add_bulk \
  -H "Content-Type: application/json" \
  -H "Cookie: OCSESSID=your_opencart_session_id" \
  -d '{
    "items": [
      {"product_id": 1940, "quantity": 2}
    ]
  }'
```

---

## 🧪 Автоматизоване тестування

Репозиторій покритий повним набором автоматичних тестів (`pytest`):
- аудит матриці та здорового глузду для всіх **6 видів спорту** (`tests/test_box_sanity_audit.py`), плюс по 50 сценаріїв для кожної з базових дисциплін та 20 персон бігунів;
- тести цілісності каталогів (`630` позицій сумарно), конкурентного навантаження та Headless Chrome UI E2E;
- тести Docker-середовища, змінних оточення та контролера OpenCart.

Запуск основного локального набору тестів (без Docker та live OpenAI):
```bash
pytest -v --ignore=tests/test_e2e_docker_container.py --ignore=tests/test_php_opencart_execution.py --ignore=tests/test_e2e_live_server_customer_journey.py --ignore=tests/test_live_services_e2e.py
```
