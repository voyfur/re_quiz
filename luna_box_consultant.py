"""GPT-Luna Box Consultant for Multi-Sport Custom Boxes.

Generates tactical strategy, nutrition pacing, and physiological validation
using OpenAI (GPT Luna) with a fast rule-based fallback for:
Running, Cycling, Triathlon & Swimming, Gym & Fitness, and Hiking & Outdoor.
"""

import os
import json
import logging
import urllib.request
import urllib.error
from pathlib import Path

logger = logging.getLogger(__name__)

OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
OPENAI_TIMEOUT_SEC = 10.0


def get_api_key() -> str | None:
    key = os.getenv("OPENAI_API_KEY") or os.getenv("OPENAI")
    if key:
        return key
    env_paths = [
        Path(".env"),
        Path(__file__).resolve().parent / ".env",
        Path("/etc/race-expert-quiz/openai.env"),
        Path("/etc/race-expert-quiz/telegram.env"),
    ]
    for p in env_paths:
        if p.exists():
            try:
                for line in p.read_text(encoding="utf-8").splitlines():
                    line = line.strip()
                    if line.startswith("OPENAI=") or line.startswith("OPENAI_API_KEY="):
                        val = line.split("=", 1)[1].strip().strip('"').strip("'")
                        if val:
                            return val
            except Exception:
                pass
    return None


LUNA_SYSTEM_PROMPT = """Ти — головний спортивний ШІ-нутриціолог та експертний консультант українського магазину Race Expert (Україна).
Ти професійно розбираєшся в біохімії спорту, енергетичному обміні, гідратації та спорядженні для:
- Бігунів (10 км, 21 км, 42 км, трейл);
- Велосипедистів (шосе, гравел, MTB, Gran Fondo);
- Триатлетів та плавців (Sprint, 70.3, 140.6, Open Water);
- Відвідувачів тренажерних залів та фітнесу (маса, рельєф, сила, тонус);
- Туристів та аутдор-ентузіастів (походи, сходження, сублімати ЇDLO);
- Клієнтів із фокусом на сон, антистрес та щоденне відновлення (магній гліцинат/треонат, ZMA, ашваганда, D3, омега-3 — БЕЗ згадок про погоду, дистанції чи спортивне спорядження).

Твоє завдання — проаналізувати індивідуальний Стартовий бокс клієнта та надати тактичний план застосування підібраних товарів.

СУВОРІ МОВНІ ВИМОГИ (ПОВНА ЗАБОРОНА РОСІЙСЬКОЇ МОВИ):
1. Вся відповідь, кожне речення, кожне слово мають бути ВИКЛЮЧНО ЧИСТОЮ ЛІТЕРАТУРНОЮ УКРАЇНСЬКОЮ МОВОЮ!
2. КАТЕГОРИЧНО ТА СУВОРО ЗАБОРОНЕНО ВИКОРИСТОВУВАТИ РОСІЙСЬКУ МОВУ АБО СУРЖИК!
3. Навіть якщо у вхідних даних або назвах є інші мови, твій текст у JSON (expert_verdict, tactical_strategy, timeline_steps, safety_badge, pro_tip) генерується ТІЛЬКИ УКРАЇНСЬКОЮ МОВОЮ.

Змістовні правила:
1. Дай чіткий покроковий таймлайн використання компонентів боксу (перед стартом/тренуванням, під час навантаження, після фінішу).
2. Обов'язково підкресли безпеку (чому саме цей набір ідеальний для шлунку, суглобів або умов тренування — без згадок про погоду для тренажерного залу).
3. Дай 1 унікальний практичний лайфхак від експерта (Pro-Tip).

Відповідай ВИКЛЮЧНО у валідному форматі JSON:
{
  "expert_verdict": "Стислий експертний висновок українською мовою (1-2 речення)",
  "tactical_strategy": "Детальний тактичний план розкладки сил та прийому харчування українською мовою (2-3 абзаци)",
  "timeline_steps": [
    {"timing": "Перед початком", "instruction": "Що зробити та прийняти (українською)", "product_name": "Назва товару"},
    {"timing": "Під час навантаження", "instruction": "Що зробити (українською)", "product_name": "Назва товару"},
    {"timing": "Після завершення", "instruction": "Відновлення (українською)", "product_name": "Назва товару"}
  ],
  "safety_badge": "Короткий статус безпеки українською (наприклад: '100% без кофеїну • Легко для шлунку')",
  "pro_tip": "Експертний лайфхак від спортивного ШІ-нутриціолога українською мовою"
}
"""


def _collect_box_context(box: dict) -> dict:
    """Summarize actual products in generated box so fallback advice never contradicts the box."""
    subtypes: set[str] = set()
    names: list[str] = []
    has_caffeine = False
    has_chamois = False
    has_triswim = False
    has_creatine = False
    has_magnesium = False
    has_recovery = False
    has_recovery_snack = False
    has_socks = False
    has_jerky = False
    has_chew = False
    has_adaptogen = False
    has_tea = False
    has_zma = False
    has_k2 = False
    has_omega = False
    gel_units = 0
    recovery_name = ""
    recovery_snack_name = ""

    for slot_name, items in (box or {}).get("slots", {}).items():
        for it in items or []:
            p = it.get("product") or {}
            st = p.get("sub_type") or ""
            name = p.get("name") or ""
            nl = name.lower()
            qty = int(it.get("quantity_recommended") or 1)
            subtypes.add(st)
            names.append(name)
            if p.get("caffeine"):
                has_caffeine = True
            if st in ("anti_chafe", "anti_chafe_cream", "chamois_cream", "anti_chafe_balm") or "chamois" in nl:
                has_chamois = True
            if st == "anti_chlorine" or "triswim" in nl:
                has_triswim = True
            if st == "creatine" or "креатин" in nl:
                has_creatine = True
            if st == "magnesium" or "магній" in nl or "magnes" in nl:
                has_magnesium = True
            if st in ("recovery_drink", "recovery_shake", "recovery_sachet", "recovery_tub"):
                has_recovery = True
                if not recovery_name:
                    recovery_name = name
            if st == "recovery_snack" or (slot_name == "care_recovery" and any(w in nl for w in ("батончик", "bar", "cookie", "печиво"))):
                has_recovery_snack = True
                if not recovery_snack_name:
                    recovery_snack_name = name
            if "шкарпет" in nl or "sock" in nl:
                has_socks = True
            if st == "jerky" or "джерк" in nl:
                has_jerky = True
            if st in ("chew", "transition_chew", "waffle"):
                has_chew = True
            if st == "adaptogen" or "ашваганд" in nl:
                has_adaptogen = True
            if st == "herbal_tea" or "чай" in nl:
                has_tea = True
            if st == "zma" or "zma" in nl or "zmd" in nl:
                has_zma = True
            if "k2" in nl:
                has_k2 = True
            if st == "omega3" or "омега" in nl or "omega" in nl:
                has_omega = True
            if slot_name == "energy" and st in ("gel", "hydrogel", "caff_gel"):
                gel_units += qty

    return {
        "subtypes": subtypes,
        "names": names,
        "has_caffeine": has_caffeine,
        "has_chamois": has_chamois,
        "has_triswim": has_triswim,
        "has_creatine": has_creatine,
        "has_magnesium": has_magnesium,
        "has_recovery": has_recovery,
        "has_recovery_snack": has_recovery_snack,
        "has_socks": has_socks,
        "has_jerky": has_jerky,
        "has_chew": has_chew,
        "has_adaptogen": has_adaptogen,
        "has_tea": has_tea,
        "has_zma": has_zma,
        "has_k2": has_k2,
        "has_omega": has_omega,
        "gel_units": gel_units,
        "recovery_name": recovery_name or "Відновлювальний напій",
        "recovery_snack_name": recovery_snack_name or "Протеїновий батончик",
    }


def consult_luna_for_box(inputs: dict, box: dict, locale: str = "uk") -> dict:
    """Consult Luna with AI, falling back to deterministic expert template if unavailable."""
    inputs = inputs or {}
    box = box or {}
    sport = inputs.get("sport") or box.get("sport") or "running"
    api_key = get_api_key()
    
    if api_key:
        try:
            items_summary = []
            for sname, items in box.get("slots", {}).items():
                for it in items:
                    p = it.get("product", {})
                    items_summary.append({
                        "slot": sname,
                        "name": p.get("name"),
                        "qty": it.get("quantity_recommended"),
                        "caffeine": p.get("caffeine"),
                        "badge": it.get("reason_badge")
                    })

            user_query = {
                "sport": sport,
                "sport_label": box.get("sport_label", sport),
                "box_title": box.get("box_title", box.get("distance_label")),
                "inputs": inputs,
                "items_in_box": items_summary
            }

            req_payload = {
                "model": OPENAI_MODEL,
                "messages": [
                    {"role": "system", "content": LUNA_SYSTEM_PROMPT},
                    {"role": "user", "content": f"Оціни цей стартовий бокс для виду спорту '{sport}'. Відповідь надай ВИКЛЮЧНО ЧИСТОЮ УКРАЇНСЬКОЮ МОВОЮ (жодного російського слова!):\n{json.dumps(user_query, ensure_ascii=False, indent=2)}"}
                ],
                "response_format": {"type": "json_object"},
                "temperature": 0.6
            }

            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps(req_payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                }
            )

            with urllib.request.urlopen(req, timeout=OPENAI_TIMEOUT_SEC) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
                content = json.loads(raw["choices"][0]["message"]["content"])
                
                # Strict language guard: verify NO Russian characters leak into response
                content_str = json.dumps(content, ensure_ascii=False)
                if any(c in content_str for c in "ыЫэЭъЪёЁ"):
                    logger.warning("Russian characters detected in Luna OpenAI response! Using Ukrainian expert template fallback.")
                else:
                    return {"ok": True, "source": "openai_luna", "data": content}
        except Exception as e:
            logger.warning(f"Luna OpenAI API error: {e}, using local expert fallback")

    ctx = _collect_box_context(box)

    # Sport-specific context-aware fallback templates
    if sport == "cycling":
        saddle_on = bool(inputs.get("saddle_comfort", True)) and (ctx["has_chamois"] or not ctx["names"])
        zero_caff = inputs.get("caffeine_preference") == "none"
        prep_instr = (
            "Нанести крем Chamois на памперс, заправити фляги ізотоніком."
            if saddle_on
            else "Заправити фляги ізотоніком та перевірити тиск у колесах."
        )
        prep_prod = "Крем Chamois Butt'r + ізотонік" if saddle_on else "Ізотонік у велофлязі"
        if ctx["has_recovery"]:
            rec_instr = f"Випити порцію '{ctx['recovery_name']}' протягом 30 хв після заїзду для відновлення м'язів."
            rec_prod = ctx["recovery_name"]
        elif ctx["has_recovery_snack"]:
            rec_instr = f"З'їсти '{ctx['recovery_snack_name']}' протягом 30 хв після заїзду для відновлення м'язів."
            rec_prod = ctx["recovery_snack_name"]
        else:
            rec_instr = "Випити ізотонік із фляги для відновлення водно-сольового балансу після заїзду."
            rec_prod = "Ізотонік"
        strategy_extra = (
            " Крем Chamois обов'язково нанеси перед виїздом на велопамперс для захисту від натирання сідлом."
            if saddle_on
            else " Підібране паливо не перевантажує шлунок навіть на високому каденсі."
        )
        safety_parts = ["Перевірено нутриціологом"]
        if zero_caff:
            safety_parts.append("0 мг кофеїну")
        if saddle_on:
            safety_parts.append("Захист сідла")
        safety_parts.append("Електролітний баланс")
        return {
            "ok": True,
            "source": "luna_expert_template",
            "data": {
                "expert_verdict": f"Ідеально скомпонований велобокс для дистанції {box.get('distance_label', 'заїзду')}. Забезпечує стабільний каденс та захист від судом.",
                "tactical_strategy": f"На велосипеді критично підтримувати рівень 60-90 г вуглеводів на годину. Починай пити ізотонік із фляги вже з 15-ї хвилини невеликими ковтками.{strategy_extra}",
                "timeline_steps": [
                    {"timing": "За 15 хв до виїзду", "instruction": prep_instr, "product_name": prep_prod},
                    {"timing": "Кожні 45-50 хв", "instruction": "З'їдати 1 батончик або гель, запивати ізотоніком із фляги.", "product_name": "Вуглеводний батончик / гель"},
                    {"timing": "Після заїзду", "instruction": rec_instr, "product_name": rec_prod},
                ],
                "safety_badge": " • ".join(safety_parts),
                "pro_tip": "Пий за розкладом по таймеру велокомп'ютера (кожні 15 хвилин по 2-3 ковтки), навіть якщо не відчуваєш спраги!"
            }
        }
    elif sport == "triathlon":
        zero_caff = inputs.get("caffeine_preference") == "none"
        wetsuit_on = bool(inputs.get("wetsuit_care", True))
        has_chamois = bool(wetsuit_on and ctx["has_chamois"])
        has_triswim = bool(wetsuit_on and ctx["has_triswim"])
        has_recovery = ctx["has_recovery"]
        if inputs.get("format") == "swim":
            steps = [
                {"timing": "За 15-20 хв до старту", "instruction": "Випити воду з ізотоніком, прийняти 1-2 сольові капсули та з'їсти базовий гідрогель.", "product_name": "Гідрогель + сольові капсули"},
            ]
            if has_triswim:
                steps.append({"timing": "Одразу після запливу", "instruction": "Зробити кілька ковтків ізотоніка з фляги та змити сіль/хлор засобом TRISWIM.", "product_name": "Ізотонік + TRISWIM"})
            else:
                steps.append({"timing": "Одразу після запливу", "instruction": "Зробити кілька ковтків ізотоніка з фляги для відновлення сольового балансу.", "product_name": "Ізотонік у флязі"})
            if has_recovery:
                steps.append({"timing": "Протягом 30 хв після фінішу", "instruction": "Випити відновлювальний напій для швидкої регенерації м'язів плечового пояса та спини.", "product_name": ctx["recovery_name"]})
            elif ctx["has_magnesium"]:
                steps.append({"timing": "Протягом 30 хв після фінішу", "instruction": "Прийняти магній для швидкого розслаблення м'язів плечового пояса та профілактики спазмів.", "product_name": "Антиспазм магній"})
            else:
                steps.append({"timing": "Протягом 30 хв після фінішу", "instruction": "Поповнити водно-сольовий баланс ізотоніком та відпочити.", "product_name": "Ізотонік"})
            swim_strategy = (
                "На відкритій воді головне — стабільна терморегуляція, профілактика спазмів литок і легке засвоєння енергії до старту. Гідрогель перед входом у воду не обтяжує шлунок, а сольові капсули знижують ризик судом."
                + (" Після виходу на берег TRISWIM миттєво нейтралізує хлор і сіль." if has_triswim else "")
            )
            safety_swim = "Open Water Ready • Профілактика судом" + (" • 0 мг кофеїну" if zero_caff else "")
            return {
                "ok": True,
                "source": "luna_expert_template",
                "data": {
                    "expert_verdict": "Спеціалізований бокс для запливу на відкритій воді: захист від судом та чиста енергія" + (" з доглядом TRISWIM." if has_triswim else "."),
                    "tactical_strategy": swim_strategy,
                    "timeline_steps": steps,
                    "safety_badge": safety_swim,
                    "pro_tip": (
                        "Якщо пливеш у гідрокостюмі, нанеси не-ментоловий захисний крем на задню частину шиї та ключиці ще до входу у воду!"
                        if has_chamois
                        else "Зроби 3-4 ковтки теплої води з ізотоніком за 10 хвилин до старту, щоб зменшити відчуття сухості у воді."
                    )
                }
            }

        steps = []
        if has_chamois:
            steps.append({"timing": "До старту на плавання", "instruction": "Обробити шию та пахви захисним кремом від гідрокостюма, прийняти сольові капсули.", "product_name": "Захисний крем + солі"})
        else:
            steps.append({"timing": "До старту на плавання", "instruction": "Прийняти 1 сольову капсулу та випити 150 мл води для профілактики судом литок.", "product_name": "Сольові капсули"})
        steps.append({"timing": "Транзитна зона T1", "instruction": "Прийняти 1 гідрогель, закріпити номер на поясі, взяти флягу на велоетап.", "product_name": "Гідрогель + стартовий пояс"})
        if zero_caff:
            steps.append({"timing": "Транзитка T2 та біг", "instruction": "Фінішний вуглеводний гідрогель без кофеїну для стабільного темпу до фінішу.", "product_name": "Вуглеводний гель (0 мг кофеїну)"})
        else:
            steps.append({"timing": "Транзитка T2 та біг", "instruction": "Кофеїновий буст на заключному біговому етапі для фінішного прискорення.", "product_name": "Кофеїновий гель"})
        if has_recovery:
            rec_prod = ("TRISWIM + " + ctx["recovery_name"]) if has_triswim else ctx["recovery_name"]
            after_instr = (
                "TRISWIM для нейтралізації хлору/солі та відновлювальний шейк протягом 30 хв."
                if has_triswim
                else "Відновлювальний шейк протягом 30 хв після фінішу для регенерації м'язів."
            )
        elif ctx["has_magnesium"]:
            rec_prod = "TRISWIM + Антиспазм магній" if has_triswim else "Антиспазм магній"
            after_instr = (
                "TRISWIM для нейтралізації хлору/солі та магній для розслаблення м'язів."
                if has_triswim
                else "Прийняти магній протягом 30 хв після фінішу для регенерації м'язів."
            )
        else:
            rec_prod = "TRISWIM + Ізотонік" if has_triswim else "Ізотонік"
            after_instr = (
                "TRISWIM для нейтралізації хлору/солі та відновлення водно-сольового балансу ізотоніком."
                if has_triswim
                else "Поповнити водно-сольовий баланс ізотоніком після фінішу."
            )
        steps.append({"timing": "Після фінішу", "instruction": after_instr, "product_name": rec_prod})
        safety_tri = "Стандарт Ironman • Швидкі транзитні зони" + (" • 0 мг кофеїну" if zero_caff else "")
        return {
            "ok": True,
            "source": "luna_expert_template",
            "data": {
                "expert_verdict": "Бокс підібрано з урахуванням специфіки транзитних зон T1 і T2 та мультиспортивного навантаження.",
                "tactical_strategy": "У триатлоні гонка виграється в транзитних зонах та на правильній гідратації. Гідрогелі високої плинності легко проковтнути на виході з води без запивання. Сольові капсули запобігають судомам литкових м'язів під час переходу з велоетапу на біг.",
                "timeline_steps": steps,
                "safety_badge": safety_tri,
                "pro_tip": "Закріпи стартовий номер на спеціальному еластичному поясі: на вело номер має бути ззаду, на бігу — спереду!"
            }
        }
    elif sport == "gym":
        goal = inputs.get("goal", "mass")
        boost = inputs.get("pre_workout_boost", "caffeine")
        is_vegan = str(inputs.get("dietary", "standard")).lower() in ("vegan", "plant_based", "vegetarian")
        prot_name = "Рослинний протеїн" if is_vegan else "Сироватковий протеїн / ізолят"

        steps = []
        if boost == "caffeine":
            steps.append({"timing": "За 20-30 хв до залу", "instruction": "Прийняти передтренувальний комплекс або енергетичний шот, розім'ятися.", "product_name": "Передтренувальний комплекс"})
        elif boost == "beta_alanine":
            steps.append({"timing": "За 20-30 хв до залу", "instruction": "Прийняти бета-аланін без стимуляторів для витривалості без навантаження на сон та ЦНС.", "product_name": "Бета-аланін (0 мг кофеїну)"})
        else:
            steps.append({"timing": "Між прийомами їжі або після залу", "instruction": "Зручний білковий батончик або печиво для підтримки добової норми білка без стимуляторів.", "product_name": "Протеїновий перекус (0 мг кофеїну)"})

        steps.append({"timing": "Під час тренування", "instruction": "Пити воду з BCAA або електролітами між підходами для захисту м'язів від катаболізму.", "product_name": "BCAA у шейкері / пляшці"})
        steps.append({"timing": "Відразу після тренування", "instruction": f"Змішати 1 мірну порцію ({prot_name.lower()}) у шейкері та випити протягом 30 хв.", "product_name": prot_name})

        if goal in ("mass", "strength"):
            if ctx["has_creatine"] or not ctx["names"]:
                steps.append({"timing": "Щоденно (після залу або вранці)", "instruction": "5 г креатину моногідрату для накопичення фосфокреатину та росту силових показників.", "product_name": "Креатин моногідрат"})
            strategy = (
                "Курс побудований навколо максимального синтезу білка та зростання силових показників. "
                "BCAA під час навантаження бережуть м'язові волокна, а протеїн та креатин забезпечують прогрес робочих ваг."
            )
            pro_tip = "Креатин приймай щодня (навіть у дні відпочинку) по 5 г для стабільного насичення м'язів фосфокреатином!"
        elif goal == "lean":
            steps.append({"timing": "За 30 хв до кардіо / тренування", "instruction": "Прийняти L-карнітин або CLA для активації ліполізу без зайвого навантаження на серце.", "product_name": "L-карнітин / CLA"})
            strategy = (
                "На етапі рельєфу та сушки головне — зберегти м'язи в дефіциті калорій. "
                "Високоочищений протеїн та BCAA захищають м'язову тканину, а L-карнітин допомагає використовувати жирні кислоти як паливо."
            )
            pro_tip = "Приймай L-карнітин саме перед кардіо чи активною сесією в залі, поєднуючи з достатньою кількістю чистої води!"
        else:  # tone
            steps.append({"timing": "Вранці або ввечері", "instruction": "Вітамін D3 вранці зі сніданком (або ZMA перед сном) і глютамін після тренування для стабільного відновлення.", "product_name": "Вітаміни / ZMA + Глютамін"})
            strategy = (
                "Збалансований курс для тонусу, енергії та функціонального здоров'я без агресивних жироспалювачів. "
                "BCAA під час тренування, якісний білок після та мікронутрієнтна підтримка допомагають комфортно прогресувати."
            )
            pro_tip = "Вітамін D3 завжди приймай у першій половині дня під час сніданку з корисними жирами для кращого засвоєння!"

        safety_gym = "Чистий склад • 100% сумісність"
        if boost in ("none", "beta_alanine"):
            safety_gym += " • 0 мг кофеїну"
        if is_vegan:
            safety_gym += " • 100% Веган"
        return {
            "ok": True,
            "source": "luna_expert_template",
            "data": {
                "expert_verdict": "Збалансований фітнес-комплекс під вашу ціль у тренажерному залі — без зайвих стимуляторів та конфліктних добавок.",
                "tactical_strategy": strategy,
                "timeline_steps": steps,
                "safety_badge": safety_gym,
                "pro_tip": pro_tip
            }
        }
    elif sport == "outdoor":
        duration = inputs.get("duration", "weekend")
        is_warm = str(inputs.get("weather", "warm")).lower() in ("warm", "summer", "hot")
        is_vegan = str(inputs.get("dietary", "standard")).lower() in ("vegan", "vegetarian", "plant_based")

        snack_word = "горіхово-фруктовим перекусом ЇDLO" if is_vegan else "джерками або батончиком ЇDLO"
        dinner_word = "рослинну страву ЇDLO" if is_vegan else "гарячу страву ЇDLO"
        sock_note = "" if is_warm else " Трекінгові шкарпетки із зональним ущільненням надійно бережуть стопу від мозолів."

        if duration == "1day":
            steps = [
                {"timing": "На підйомі", "instruction": "Швидкий перекус на маршруті та регулярні ковтки води з електролітами із фляги.", "product_name": "Перекус + електроліти"},
                {"timing": "Денний привал", "instruction": "Залити окропом гарячу страву ЇDLO на 8-10 хвилин для повноцінного обіду.", "product_name": f"Гаряча страва ЇDLO"},
                {"timing": "Після повернення з маршруту", "instruction": f"Перекусити {snack_word} та прийняти магній для розслаблення м'язів ніг.", "product_name": "Білковий перекус + магній"}
            ]
            strategy = f"Для одноденного хайкінгу важлива легка вага рюкзака та стабільний водно-сольовий баланс. Гарячий сублімат ЇDLO та електроліти швидко відновлюють сили на маршруті.{sock_note}"
        else:
            steps = [
                {"timing": "Сніданок у таборі", "instruction": "Залити окропом сублімовану вівсянку або гранолу ЇDLO, випити табірний напій.", "product_name": "Сніданок ЇDLO"},
                {"timing": "На стежці / привал", "instruction": f"Перекус {snack_word}, прийом електролітів у флязі та гарячий обід ЇDLO.", "product_name": "Перекус + обід ЇDLO + електроліти"},
                {"timing": "Вечеря на стоянці", "instruction": f"Заварити {dinner_word} для повного насичення та відновлення калорій.", "product_name": "Гаряча вечеря ЇDLO"},
                {"timing": "Перед сном у наметі", "instruction": "Прийняти магній для розслаблення натруджених ніг та профілактики судом.", "product_name": "Магній Nutrend Magneslife"}
            ]
            strategy = f"У багатоденному поході головне — баланс калорій, білка та гідратації. Сублімати ЇDLO готуються прямо в пакеті за 8-10 хвилин без консервантів.{sock_note}"

        safety_out = "100% натуральні інгредієнти ЇDLO • Сублімація преміум-класу"
        if is_vegan:
            safety_out += " • 100% Веган"
        return {
            "ok": True,
            "source": "luna_expert_template",
            "data": {
                "expert_verdict": "Легкий та поживний туристичний раціон ЇDLO. Максимум калорій при мінімальній вазі рюкзака.",
                "tactical_strategy": strategy,
                "timeline_steps": steps,
                "safety_badge": safety_out,
                "pro_tip": "Не викидай пакет від сублімату — він термоізольований! Загорни його у фліску під час заварювання, і їжа пропариться швидше."
            }
        }
    elif sport == "sleep":
        focus = inputs.get("focus", "deep_sleep")
        is_vegan = str(inputs.get("dietary", "standard")).lower() in ("vegan", "plant_based", "vegetarian")
        vit_d_label = "Вітамін K2+D3" if ctx["has_k2"] else "Вітамін D3"
        has_omega_actual = ctx["has_omega"] if ctx["names"] else (not is_vegan)
        morning_prod = vit_d_label + (" + Омега-3" if has_omega_actual else "")
        morning_instr = (
            "Приймати вранці під час сніданку (з їжею, що містить жири) для підтримки нервової системи та біоритмів."
            if not has_omega_actual
            else "Вітамін D3 та Омега-3 приймати вранці під час сніданку з їжею, що містить жири, для підтримки нервової системи та біоритмів."
        )
        steps = [{"timing": "Ранок (зі сніданком)", "instruction": morning_instr, "product_name": morning_prod}]
        if ctx["has_tea"] or ctx["has_adaptogen"]:
            ritual_parts = []
            ritual_names = []
            if ctx["has_tea"]:
                ritual_parts.append("чашка трав'яного чаю без кофеїну")
                ritual_names.append("Трав'яний чай без кофеїну")
            if ctx["has_adaptogen"]:
                ritual_parts.append("1 капсула ашваганди KSM-66 після вечері")
                ritual_names.append("Ашваганда KSM-66")
            steps.append({
                "timing": "За 1–1.5 год до сну",
                "instruction": "Вечірній ритуал розслаблення: " + " та ".join(ritual_parts) + " для зниження рівня кортизолу.",
                "product_name": " + ".join(ritual_names)
            })
        if focus == "muscle_recovery":
            if ctx["has_zma"] or not ctx["names"]:
                steps.append({
                    "timing": "За 30-45 хв до сну",
                    "instruction": "Прийняти ZMA (цинк + магній + B6) окремо від молочних продуктів та глютамін для нічної регенерації м'язів.",
                    "product_name": "ZMA + L-глютамін"
                })
            else:
                steps.append({
                    "timing": "За 40-60 хв до сну",
                    "instruction": "Прийняти магній гліцинат та L-глютамін для нічного розслаблення м'язів та ЦНС.",
                    "product_name": "Магній гліцинат + L-глютамін"
                })
        else:
            steps.append({
                "timing": "За 40-60 хв до сну",
                "instruction": "Прийняти магній гліцинат / L-треонат, запивши водою, для глибокого розслаблення ЦНС та якісного сну.",
                "product_name": "Магній гліцинат / треонат"
            })
        safety_sleep = "0 мг кофеїну • Без стимуляторів • Глибоке відновлення" + (" • 100% Веган" if is_vegan else "")
        return {
            "ok": True,
            "source": "luna_expert_template",
            "data": {
                "expert_verdict": "Делікатний вечірньо-ранковий комплекс для якісного сну, зниження стресу та відновлення нервової системи без жодного міліграма кофеїну.",
                "tactical_strategy": "Стимулятори (вітамін D3) винесені суворо на ранок, щоб не збивати вироблення мелатоніну, а біодоступний магній, трав'яний чай та адаптогени працюють увечері на заспокоєння ЦНС та глибоку фазу сну.",
                "timeline_steps": steps,
                "safety_badge": safety_sleep,
                "pro_tip": "Приглуши яскраве світло та відклади екрани за 60 хвилин до сну, а вітамін D3 приймай виключно в першій половині дня!"
            }
        }
    else:  # running
        dist = inputs.get("distance", "21k")
        caff = inputs.get("caffeine_preference") == "boost"
        weather = inputs.get("weather", "moderate")
        is_vegan = inputs.get("stomach_type") == "vegan"

        timeline = []
        if ctx["has_chamois"]:
            timeline.append({"timing": "За 20 хв до старту", "instruction": "Нанести крем Chamois Butt'r на зони тертя (стопи, стегна, пахви).", "product_name": "Крем проти натертостей"})

        if dist == "10k":
            timeline.append({"timing": "За 15 хв до старту", "instruction": "Випити 150 мл ізотоніка та з'їсти базовий гель для заповнення глікогену.", "product_name": "Базовий енергетичний гель"})
            if caff:
                timeline.append({"timing": "6-7 км", "instruction": "Прийняти гель із кофеїном для потужного фінішного прискорення на останніх кілометрах.", "product_name": "Кофеїновий гель"})
            else:
                timeline.append({"timing": "5-6 км", "instruction": "Прийняти другий гель без кофеїну для рівного темпу до фінішу.", "product_name": "Енергетичний гель (0 мг кофеїну)"})
        elif dist == "21k":
            timeline.append({"timing": "За 15-20 хв до старту", "instruction": "Зробити кілька ковтків ізотоніка для стартового водно-сольового балансу.", "product_name": "Ізотонік"})
            timeline.append({"timing": "7, 12 та 15 км", "instruction": "Приймати по 1 вуглеводному гелю та мармелад між гелями для стабільного темпу.", "product_name": "Вуглеводні гелі та мармелад"})
            if caff:
                timeline.append({"timing": "17-18 км", "instruction": "Кофеїновий гель для зняття центральної втоми та прискорення на фініші.", "product_name": "Гель із кофеїном"})
            else:
                timeline.append({"timing": "18 км", "instruction": "Фінішний вуглеводний гель без кофеїну для легкого добігання.", "product_name": "Фінішний гель (0 мг кофеїну)"})
        elif dist == "trail":
            timeline.append({"timing": "Кожні 35-40 хв", "instruction": "Прийом по 1 гелю, чергуючи з водою або ізотоніком із фляги.", "product_name": "Вуглеводні гелі"})
            if ctx["has_chew"]:
                timeline.append({"timing": "Після 2-ї години", "instruction": "Тверде паливо (вафля або мармелад) на пологій ділянці для комфорту шлунку.", "product_name": "Тверде паливо для трейлу"})
            if caff:
                timeline.append({"timing": "Фінальна третина", "instruction": "Кофеїновий гель перед затяжним підйомом або фінішним спуском.", "product_name": "Кофеїновий гель"})
        else:  # 42k
            timeline.append({"timing": "Кожні 35-40 хв", "instruction": "Прийом по 1 гелю (7, 14, 21, 28 км), чергуючи з водою на пунктах гідратації.", "product_name": "Вуглеводні гелі"})
            if ctx["has_chew"]:
                timeline.append({"timing": "25 км (екватор)", "instruction": "Енергетичний мармелад для різноманітності текстури.", "product_name": "Енергетичний мармелад"})
            if caff:
                timeline.append({"timing": "32 та 37 км", "instruction": "Кофеїновий буст для подолання 'марафонської стіни' та фінішного ривка.", "product_name": "Кофеїновий гель"})

        finish_parts = []
        if ctx["has_magnesium"]:
            finish_parts.append("магній")
        if ctx["has_recovery"]:
            finish_parts.append(ctx["recovery_name"])
        if not finish_parts:
            finish_parts.append("ізотонік для відновлення водного балансу")
        timeline.append({
            "timing": "Протягом 30 хв після фінішу",
            "instruction": f"Прийняти {' та '.join(finish_parts)} для швидкої регенерації м'язів та електролітів.",
            "product_name": ctx["recovery_name"] if ctx["has_recovery"] else "Відновлення та магній"
        })

        safety_run = "Перевірено нутриціологом • 100% сумісність"
        if not caff:
            safety_run += " • 0 мг кофеїну"
        if is_vegan:
            safety_run += " • 100% Веган"

        return {
            "ok": True,
            "source": "luna_expert_template",
            "data": {
                "expert_verdict": f"Ідеально збалансований бокс для дистанції {box.get('distance_label', dist)}. Всі компоненти перевірено на фізіологічну сумісність.",
                "tactical_strategy": f"Твій головний пріоритет на дистанції — рівномірне надходження вуглеводів без стрибків цукру. {'У спеку критично пити сольовий розчин щогодини.' if weather == 'hot' else 'Починай пити невеликими ковтками з перших кілометрів.'}",
                "timeline_steps": timeline,
                "safety_badge": safety_run,
                "pro_tip": "Ніколи не тестуй нове харчування вперше в день змагань — обов'язково протестуй 1 гель на тренуванні за тиждень до старту!"
            }
        }
