"""Exhaustive scenario sanity audit for all 5 sports in the Race Expert Box Builder."""

from itertools import product
from pathlib import Path
from unittest.mock import patch

from multi_sport_engine import generate_custom_sport_box, load_catalog
from runner_box_engine import _has_caffeine, _is_non_vegan, _sock_family_key, generate_runner_box
from luna_box_consultant import LUNA_SYSTEM_PROMPT, consult_luna_for_box


ROOT = Path(__file__).resolve().parent.parent


def _iter_items(box):
    for slot_name, items in box.get("slots", {}).items():
        for item in items:
            yield slot_name, item


def test_all_6_catalogs_clean():
    banned_markers = ("подарунок", "термін", "папай", "зубна паста", "для дітей", "magkidz", "абонемент")
    for sport in ["running", "cycling", "triathlon", "gym", "outdoor", "sleep"]:
        cat = load_catalog(sport)
        assert len(cat) > 0, f"Empty catalog for {sport}"
        for p in cat:
            assert "/image/catalog/products/" not in (p.get("image") or ""), (
                f"Broken placeholder image URL in {sport} catalog: {p['product_id']} {p['image']}"
            )
            nl = (p.get("name") or "").lower()
            for m in banned_markers:
                assert m not in nl, f"Banned item '{m}' in {sport} catalog: {p['product_id']} {p['name']}"
        if sport == "running":
            for p in cat:
                nl = (p.get("name") or "").lower()
                if p.get("sub_type") == "gel":
                    for bad in ("напій", "drink", "1000 г", "500 г", "330 мл"):
                        assert bad not in nl, (
                            f"Drink/powder misclassified as running gel: {p['product_id']} {p['name']}"
                        )
                if p.get("product_id") == 4912:
                    assert p.get("is_vegan") is False, f"Yogurt recovery 4912 must have is_vegan=False: {p['name']}"
                if p.get("slot") == "gear":
                    assert "склян" not in nl and "glass" not in nl, (
                        f"Fragile glass bottle leaked into running gear: {p['product_id']} {p['name']}"
                    )
                if "глютамін" in nl or "glutamine" in nl:
                    assert p.get("sub_type") != "recovery_drink", (
                        f"Glutamine misclassified as recovery_drink: {p['product_id']} {p['name']}"
                    )
        if sport == "gym":
            d3_map = {p["product_id"]: p for p in cat if p["product_id"] in (5715, 5176, 5175)}
            assert len(d3_map) == 3, f"Expected all 3 non-vegan gym IDs in gym_catalog, got {list(d3_map)}"
            for pid, p in d3_map.items():
                assert p.get("is_vegan") is False, f"Non-vegan gym item {pid} must have is_vegan=False: {p['name']}"
        if sport == "sleep":
            for p in cat:
                assert p.get("slot") != "gear", f"Gear item leaked into sleep catalog: {p['name']}"
                assert not _has_caffeine(p), f"Caffeinated item leaked into sleep catalog: {p['name']}"


def test_running_exhaustive_sanity():
    catalog = load_catalog("running")
    for distance, stomach, caff, gear, tier in product(
        ["10k", "21k", "42k", "trail"],
        ["normal", "sensitive", "vegan"],
        ["boost", "none"],
        [[], ["belt"], ["flask"], ["socks"], ["belt", "socks"]],
        ["economy", "standard", "premium"],
    ):
        box = generate_runner_box(
            {
                "distance": distance,
                "pace_target": "steady",
                "weather": "hot",
                "stomach_type": stomach,
                "caffeine_preference": caff,
                "body_concerns": ["cramps", "chafing", "joints", "recovery_shake"],
                "gear_needed": gear,
                "price_tier": tier,
            },
            catalog,
        )
        if not gear:
            assert box["slots"]["gear"] == [], f"Forced gear when gear_needed=[] ({distance}, {tier})"

        for slot_name, item in _iter_items(box):
            p = item["product"]
            name_l = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()

            if caff == "none":
                assert not _has_caffeine(p), f"Caffeine leaked into zero-caff running box: {p['name']}"
                for alt in item.get("alternatives", []):
                    assert not _has_caffeine(alt), f"Caffeine alt leaked into zero-caff running box: {alt['name']}"

            if stomach == "vegan" and slot_name != "gear":
                assert not _is_non_vegan(p), f"Non-vegan product leaked into vegan running box: {p['name']}"

            if "пляшка" in name_l and "soft" not in name_l and "м'як" not in name_l:
                assert "м'яка бігова фляга" not in instr_l, f"Rigid bottle labeled soft flask: {p['name']}"

            if "шкарпет" in name_l and item.get("available_sizes"):
                base_fam = _sock_family_key(p["name"])
                size_ids = {s["product_id"] for s in item["available_sizes"]}
                assert p["product_id"] in size_ids, f"Primary sock {p['product_id']} missing from its available_sizes"
                for s in item["available_sizes"]:
                    assert _sock_family_key(s["name"]) == base_fam, (
                        f"Sock size {s['name']} does not match primary model {p['name']}"
                    )

            if "мармелад" in item.get("reason_badge", "").lower():
                assert p.get("sub_type") in ("chew", "waffle"), (
                    f"Non-chew product labeled as chew: {p['name']} ({p.get('sub_type')})"
                )

            if p.get("sub_type") == "chew":
                for alt in item.get("alternatives", []):
                    assert alt.get("sub_type") == "chew", (
                        f"Non-chew alt leaked into chew slot: {alt['name']} ({alt.get('sub_type')})"
                    )

            if caff in ("moderate", "boost") and "кофеїн" in item.get("reason_badge", "").lower():
                for alt in item.get("alternatives", []):
                    assert _has_caffeine(alt), (
                        f"Non-caffeinated alt leaked into caffeinated gel slot: {alt['name']}"
                    )

            if slot_name == "gear" and "шкарпет" in name_l and "термо" not in name_l:
                for alt in item.get("alternatives", []):
                    assert "термошкарпет" not in alt["name"].lower(), (
                        f"Thermal sock alt leaked into hot weather running box: {alt['name']}"
                    )

            if distance == "trail" and slot_name == "energy":
                assert "на 7 км" not in instr_l and "на 14 км" not in instr_l, (
                    f"Road km timing leaked into trail box: {instr_l}"
                )

        if distance in ("21k", "42k", "trail"):
            rainy_box = generate_runner_box(
                {
                    "distance": distance,
                    "weather": "rainy",
                    "stomach_type": stomach,
                    "caffeine_preference": caff,
                    "body_concerns": [],
                    "gear_needed": gear,
                    "price_tier": tier,
                },
                catalog,
            )
            assert any(
                it["product"].get("sub_type") == "anti_chafe" for it in rainy_box["slots"]["care_recovery"]
            ), f"Rainy {distance} box missing anti_chafe protection"


def test_cycling_exhaustive_sanity():
    for dist, weather, saddle, caff, tier in product(
        ["short", "medium", "long"],
        ["moderate", "hot"],
        [True, False],
        ["boost", "none"],
        ["economy", "standard", "premium"],
    ):
        box = generate_custom_sport_box(
            "cycling",
            {
                "distance_format": dist,
                "weather": weather,
                "saddle_comfort": saddle,
                "caffeine_preference": caff,
                "price_tier": tier,
            },
        )
        for slot_name, item in _iter_items(box):
            p = item["product"]
            name_l = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()

            if caff == "none":
                assert not _has_caffeine(p), f"Caffeine leaked into cycling zero-caff box: {p['name']}"

            if any(w in name_l for w in ("батончик", "bar", "cookie", "печиво")):
                assert "випити" not in instr_l, f"Solid snack got 'drink' instruction: {p['name']}"

            if any(w in name_l for w in ("фляга", "пляшка", "bottle")):
                assert "одягти" not in instr_l, f"Bottle got 'wear' instruction: {p['name']}"

            if not saddle:
                assert "chamois" not in name_l, f"Chamois added when saddle_comfort=False: {p['name']}"
            elif "chamois" in name_l:
                assert "(her)" not in name_l, f"Women-specific Chamois (her) picked over original: {p['name']}"

            if slot_name == "gear":
                assert "шкарпет" not in name_l and "шейкер" not in name_l, (
                    f"Non-bottle gear leaked into cycling gear slot: {p['name']}"
                )
            if weather == "hot" and slot_name == "energy" and p.get("sub_type") in ("bar", "bake", "energy_bake", "chew"):
                assert "шоколад" not in name_l and "глазур" not in name_l, (
                    f"Chocolate glaze bar picked in hot weather cycling: {p['name']}"
                )


def test_triathlon_exhaustive_sanity():
    for fmt, wetsuit, caff, tier in product(
        ["sprint", "half", "full", "swim"],
        [True, False],
        ["boost", "none"],
        ["economy", "standard", "premium"],
    ):
        box = generate_custom_sport_box(
            "triathlon",
            {
                "format": fmt,
                "wetsuit_care": wetsuit,
                "caffeine_preference": caff,
                "price_tier": tier,
            },
        )
        for slot_name, item in _iter_items(box):
            p = item["product"]
            name_l = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()

            if caff == "none":
                assert not _has_caffeine(p), f"Caffeine leaked into triathlon zero-caff box: {p['name']}"

            if any(w in name_l for w in ("напій", "shake", "recovery", "regener")):
                assert "нанести на комір" not in instr_l, f"Drink placed in anti-chafe slot: {p['name']}"

            if fmt == "swim":
                assert "пояс" not in name_l, f"Triathlon belt added to swim-only box: {p['name']}"
                assert "t1" not in instr_l and "t2" not in instr_l and "вело" not in instr_l, (
                    f"Transition/bike text in swim-only box: {instr_l}"
                )

            if not any(w in name_l for w in ("табл", "tube", "tablet", "tabs")):
                assert "1 таб на 500 мл" not in instr_l, f"Tablet instruction on powder: {p['name']}"

            if not wetsuit:
                assert "triswim" not in name_l and "chamois" not in name_l, (
                    f"Wetsuit care leaked when wetsuit_care=False: {p['name']}"
                )
            elif fmt == "swim" and "chamois" in name_l:
                assert "eurostyle" not in name_l and "еurostyle" not in name_l, (
                    f"Menthol eurostyle Chamois picked for open water swim neck: {p['name']}"
                )
            if fmt == "full" and p.get("sub_type") == "hydration":
                if "1000 г" in name_l or "1505 г" in name_l:
                    assert item.get("quantity_recommended", 1) == 1, (
                        f"Bulk tub got quantity_recommended > 1 in full triathlon: {p['name']}"
                    )
            if fmt == "swim":
                badge_l = item.get("reason_badge", "").lower()
                assert "та на вело" not in badge_l and "мультинавантаження" not in badge_l, (
                    f"Dryland cycling wording leaked into swim badge: {item.get('reason_badge')}"
                )
                assert "та на вело" not in instr_l, (
                    f"Dryland cycling wording leaked into swim timing: {item.get('timing_instruction')}"
                )


def test_gym_exhaustive_sanity():
    for goal, boost, dietary, tier in product(
        ["mass", "lean", "tone", "strength"],
        ["caffeine", "beta_alanine", "none"],
        ["standard", "vegan"],
        ["economy", "standard", "premium"],
    ):
        box = generate_custom_sport_box(
            "gym",
            {
                "goal": goal,
                "pre_workout_boost": boost,
                "dietary": dietary,
                "price_tier": tier,
            },
        )
        for slot_name, item in _iter_items(box):
            p = item["product"]
            name_l = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()

            if boost in ("none", "beta_alanine"):
                assert not _has_caffeine(p), f"Caffeine leaked into gym {boost} box: {p['name']}"

            if any(w in name_l for w in ("d-3", "d3", "вітамін d", "vitamin d")):
                assert "до сну" not in instr_l, f"Vitamin D3 recommended before sleep: {p['name']}"

            if goal == "tone":
                assert p.get("sub_type") not in ("fat_burner", "cla", "l_carnitine", "testosterone_booster"), (
                    f"Fat burner / test booster leaked into gym tone box: {p['name']}"
                )
            if goal == "mass":
                assert p.get("sub_type") != "testosterone_booster", (
                    f"Testosterone booster leaked into gym mass box: {p['name']}"
                )
            if dietary == "vegan" and slot_name != "gear":
                assert not _is_non_vegan(p), f"Non-vegan product leaked into vegan gym box: {p['name']}"

    # Tight budget optimization must not swap ZMA to D3 with sleep instructions,
    # and trimmed pack quantities must keep badge text synchronized with quantity_recommended.
    tight_gym = generate_custom_sport_box(
        "gym",
        {"goal": "mass", "pre_workout_boost": "none", "custom_budget": 1800},
    )
    for _, item in _iter_items(tight_gym):
        p = item["product"]
        nl = p["name"].lower()
        if any(w in nl for w in ("d-3", "d3", "вітамін d", "vitamin d")):
            assert "до сну" not in item.get("timing_instruction", "").lower()
        qty = item.get("quantity_recommended", 1)
        badge = item.get("reason_badge", "")
        if "набір" in badge:
            assert f"набір {qty} шт" in badge, (
                f"Stale pack count in gym badge ({badge}) vs quantity_recommended={qty}"
            )

    vegan_gym = generate_custom_sport_box(
        "gym",
        {"goal": "health", "pre_workout_boost": "none", "dietary": "vegan", "price_tier": "premium"},
    )
    for _, item in _iter_items(vegan_gym):
        assert item["product"]["product_id"] not in (5715, 5176, 5175), (
            f"Non-vegan item leaked into vegan gym box: {item['product']['name']}"
        )


def test_outdoor_exhaustive_sanity():
    non_vegan_markers = (
        "бануш", "крем-суп", "індич", "ялович", "куряч",
        "курк", "джерки", "креветк", "по-флотськи", "пломбір",
    )
    for duration, weather, dietary, tier in product(
        ["1day", "weekend", "expedition"],
        ["warm", "cold"],
        ["standard", "vegan"],
        ["economy", "standard", "premium"],
    ):
        box = generate_custom_sport_box(
            "outdoor",
            {
                "duration": duration,
                "weather": weather,
                "dietary": dietary,
                "price_tier": tier,
            },
        )
        for slot_name, item in _iter_items(box):
            p = item["product"]
            name_l = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()

            if "кава" in name_l or "coffee" in name_l:
                assert "водно-сольового балансу" not in instr_l, f"Coffee mislabeled as electrolytes: {p['name']}"

            if weather == "warm":
                assert "термошкарпет" not in name_l, f"Thermal socks added in warm summer hike: {p['name']}"

            if dietary == "vegan":
                assert not any(m in name_l for m in non_vegan_markers), (
                    f"Non-vegan food leaked into vegan outdoor box: {p['name']}"
                )

            assert "після фінішу" not in instr_l, f"Race finish wording in hiking box: {instr_l}"
            if duration == "1day":
                assert "в таборі" not in instr_l, f"Camp wording leaked into 1day hike: {instr_l}"
            if "шкарпет" in name_l and item.get("quantity_recommended", 1) == 1:
                assert "(1 пар)" not in item.get("reason_badge", ""), "Typo '1 пар' in badge"
                assert "2-га суха пара" not in instr_l, "Mentioned 2nd dry pair when only 1 pair in box"
            if slot_name == "hydration" and p.get("sub_type") == "electrolyte_tablets":
                assert not _has_caffeine(p), f"Caffeinated electrolyte picked by default in outdoor: {p['name']}"

        # No duplicate product_id in same slot (e.g. expedition + vegan)
        for slot_name, items in box["slots"].items():
            pids = [it["product"]["product_id"] for it in items]
            assert len(pids) == len(set(pids)), f"Duplicate product_ids in outdoor {slot_name}: {pids}"

        if duration == "expedition":
            for it in box["slots"].get("energy", []):
                p = it["product"]
                nl = p["name"].lower()
                badge_l = it.get("reason_badge", "").lower()
                if p.get("sub_type") == "energy_snack" and "fizi" in nl:
                    assert "вечеря" not in badge_l, f"Fizi bar labeled as dinner: {it['reason_badge']}"
                    assert "їdlo" not in badge_l and "їдло" not in badge_l, (
                        f"Fizi bar labeled as ЇDLO: {it['reason_badge']}"
                    )
                if "горіх" not in nl and "родзин" not in nl:
                    assert "горіхи з родзинками" not in badge_l, (
                        f"Non-nut meal got nut-and-raisin badge: {p['name']} -> {it['reason_badge']}"
                    )


def test_sleep_exhaustive_sanity():
    for focus, dietary, tier in product(
        ["deep_sleep", "antistress", "muscle_recovery"],
        ["standard", "vegan"],
        ["economy", "standard", "premium"],
    ):
        box = generate_custom_sport_box(
            "sleep",
            {"focus": focus, "dietary": dietary, "price_tier": tier},
        )
        assert box["sport"] == "sleep"
        assert box["slots"]["gear"] == [], f"Sleep box must never include gear/socks: {box['slots']['gear']}"
        assert len(box["slots"]["energy"]) >= 1
        assert len(box["slots"]["care_recovery"]) >= 1

        for _, item in _iter_items(box):
            p = item["product"]
            nl = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()
            assert not _has_caffeine(p), f"Caffeine leaked into sleep box: {p['name']}"
            if dietary == "vegan":
                assert p.get("is_vegan") is not False and not _is_non_vegan(p), (
                    f"Non-vegan item in vegan sleep box: {p['name']}"
                )
            if any(w in nl for w in ("d-3", "d3", "вітамін d", "vitamin d")):
                assert "вранці" in instr_l and "до сну" not in instr_l, (
                    f"Vitamin D3 timing must be morning in sleep box: {instr_l}"
                )

    for tier in ("economy", "standard", "premium"):
        muscle_sleep = generate_custom_sport_box(
            "sleep", {"focus": "muscle_recovery", "dietary": "standard", "price_tier": tier}
        )
        assert any(
            it["product"].get("sub_type") == "zma" for it in muscle_sleep["slots"].get("energy", [])
        ), f"Sleep muscle_recovery ({tier}) box must prioritize ZMA over generic magnesium"


def test_ui_and_luna_consistency():
    js_text = (ROOT / "public" / "runner_box.js").read_text(encoding="utf-8")
    html_text = (ROOT / "public" / "runner_box.html").read_text(encoding="utf-8")
    assert "'trail':" in js_text or '"trail":' in js_text
    assert "туристок-боксу" not in js_text
    assert 'data-field="${stepCfg.field}"' in js_text
    assert "field: 'caffeine_preference'" in js_text
    assert "field: 'dietary'" in js_text
    assert "field: 'weather'" in js_text
    assert "syncRunningDistanceUI" in js_text
    assert "within_budget" in js_text
    assert "Замінити варіант" in js_text
    assert 'data-sport="sleep"' in html_text
    assert "luna-timeline-heading" in html_text
    assert "beta_alanine" in js_text
    assert "item-brand-label" in js_text and "item-unit-price" in js_text
    assert "querySelector('.text-\\\\[11px\\\\]')" not in js_text
    assert 'src="runner_box.js"' in html_text and 'src="/runner_box.js"' not in html_text
    assert "const API_BASE = window.location.pathname.startsWith('/quiz') ? '/quiz' : '';" in js_text
    assert "${API_BASE}/api/generate-sport-box" in js_text
    assert "${API_BASE}/api/luna-consult-box" in js_text
    assert "Порада спортивного ШІ-нутриціолога" in html_text and "Луни" not in html_text
    assert "resultEl.getBoundingClientRect()" in js_text

    assert "без згадок про погоду для тренажерного залу" in LUNA_SYSTEM_PROMPT

    with patch("luna_box_consultant.get_api_key", return_value=None):
        swim_fallback = consult_luna_for_box({"sport": "triathlon", "format": "swim", "wetsuit_care": False, "caffeine_preference": "none"}, {}, "uk")
        swim_str = str(swim_fallback["data"]).lower()
        assert "t1" not in swim_str and "t2" not in swim_str and "вело" not in swim_str
        assert "triswim" not in swim_str and "кофеїновий" not in swim_str

        cyc_no_cream = consult_luna_for_box({"sport": "cycling", "saddle_comfort": False, "caffeine_preference": "none"}, {}, "uk")
        assert "chamois" not in str(cyc_no_cream["data"]).lower()

        gym_tone_none = consult_luna_for_box({"sport": "gym", "goal": "tone", "pre_workout_boost": "none", "dietary": "vegan"}, {}, "uk")
        gym_str = str(gym_tone_none["data"]).lower()
        assert "передтренувальний" not in gym_str and "креатин" not in gym_str and "виноградний" not in gym_str

        out_1day_veg = consult_luna_for_box({"sport": "outdoor", "duration": "1day", "weather": "warm", "dietary": "vegan"}, {}, "uk")
        out_str = str(out_1day_veg["data"]).lower()
        assert "таборі" not in out_str and "сніданок" not in out_str and "джерк" not in out_str and "термошкарпет" not in out_str

        sleep_box = generate_custom_sport_box("sleep", {"focus": "deep_sleep", "dietary": "vegan", "price_tier": "standard"})
        sleep_luna = consult_luna_for_box({"sport": "sleep", "focus": "deep_sleep", "dietary": "vegan"}, sleep_box, "uk")
        sleep_str = str(sleep_luna["data"]).lower()
        assert "0 мг кофеїну" in sleep_str and "омега-3" not in sleep_str and "погода" not in sleep_str

        # Round 2 Luna consistency checks
        sleep_econ = generate_custom_sport_box("sleep", {"focus": "deep_sleep", "dietary": "standard", "price_tier": "economy"})
        sleep_econ_luna = consult_luna_for_box({"sport": "sleep", "focus": "deep_sleep", "price_tier": "economy"}, sleep_econ, "uk")
        sleep_econ_str = str(sleep_econ_luna["data"]).lower()
        sleep_names = " ".join(it["product"]["name"].lower() for _, it in _iter_items(sleep_econ))
        if "ашваганд" not in sleep_names:
            assert "ашваганд" not in sleep_econ_str, "Luna mentioned Ashwagandha when sleep economy box has tea"
        if "k2" not in sleep_names:
            assert "k2" not in sleep_econ_str, "Luna mentioned K2 when sleep box only has plain D3"

        gym_box = generate_custom_sport_box("gym", {"goal": "mass", "pre_workout_boost": "none", "price_tier": "standard"})
        gym_luna = consult_luna_for_box({"sport": "gym", "goal": "mass", "pre_workout_boost": "none"}, gym_box, "uk")
        assert "у шейкері) у шейкері" not in str(gym_luna["data"]).lower()

        cyc_box = generate_custom_sport_box(
            "cycling", {"distance_format": "short", "weather": "hot", "saddle_comfort": False, "caffeine_preference": "none", "price_tier": "economy"}
        )
        cyc_luna = consult_luna_for_box({"sport": "cycling", "distance_format": "short", "weather": "hot", "saddle_comfort": False}, cyc_box, "uk")
        cyc_names = " ".join(it["product"]["name"].lower() for _, it in _iter_items(cyc_box))
        if "магн" not in cyc_names:
            assert "магній" not in str(cyc_luna["data"]).lower(), "Luna told cyclist to drink magnesium when box has recovery snack"

        run_box = generate_runner_box(
            {"distance": "21k", "weather": "moderate", "stomach_type": "normal", "caffeine_preference": "none", "body_concerns": ["recovery_shake"], "gear_needed": [], "price_tier": "standard"},
            load_catalog("running"),
        )
        run_luna = consult_luna_for_box({"sport": "running", "distance": "21k", "body_concerns": ["recovery_shake"]}, run_box, "uk")
        assert ", відновлювальний" not in str(run_luna["data"]).lower()


def test_round3_budget_and_vegan_sanity():
    import re

    run_cat = load_catalog("running")
    budget_cases = [
        ("running", generate_runner_box({
            "distance": "42k", "pace_target": "record", "weather": "cold",
            "stomach_type": "normal", "caffeine_preference": "boost",
            "body_concerns": ["cramps", "chafing", "joints", "recovery_shake"],
            "gear_needed": ["socks", "belt", "flask"], "custom_budget": 2000,
        }, run_cat)),
        ("cycling", generate_custom_sport_box("cycling", {
            "distance_format": "long", "weather": "moderate",
            "saddle_comfort": False, "caffeine_preference": "none", "custom_budget": 1500,
        })),
        ("triathlon", generate_custom_sport_box("triathlon", {
            "format": "half", "wetsuit_care": True, "caffeine_preference": "boost", "custom_budget": 2500,
        })),
        ("gym", generate_custom_sport_box("gym", {
            "goal": "tone", "pre_workout_boost": "none", "dietary": "standard", "custom_budget": 1500,
        })),
        ("outdoor", generate_custom_sport_box("outdoor", {
            "duration": "expedition", "weather": "warm", "dietary": "standard", "custom_budget": 2500,
        })),
        ("sleep", generate_custom_sport_box("sleep", {
            "focus": "muscle_recovery", "dietary": "vegan", "custom_budget": 1200,
        })),
    ]

    for sport, box in budget_cases:
        for slot_name, item in _iter_items(box):
            pid = item["product"]["product_id"]
            alt_ids = [a["product_id"] for a in item.get("alternatives", [])]
            assert pid not in alt_ids, f"Self-duplicate {pid} in {sport}.{slot_name} alternatives"

            if sport == "running" and item["product"].get("sub_type") == "running_socks":
                nl = item["product"]["name"].lower()
                if "термо" not in nl:
                    assert "термошкарпет" not in item.get("timing_instruction", "").lower(), (
                        f"Plain running sock got thermo timing after budget downgrade: {item['product']['name']}"
                    )
                if item.get("available_sizes"):
                    fam = _sock_family_key(item["product"]["name"])
                    assert all(_sock_family_key(s["name"]) == fam for s in item["available_sizes"])

            if sport == "outdoor":
                qty = item.get("quantity_recommended", 1)
                badge = item.get("reason_badge", "")
                m = re.search(r"(\d+)\s+(?:упаков|порц|ампул|дн|шт)", badge)
                if m:
                    assert int(m.group(1)) == qty, f"Outdoor badge count mismatch: '{badge}' vs qty={qty}"
                if item["product"].get("sub_type") == "energy_snack" and "горіх" not in item["product"]["name"].lower():
                    assert "горіхи з родзинками" not in item.get("timing_instruction", "").lower()

        if sport == "outdoor":
            for slot_name, items in box["slots"].items():
                pids = [it["product"]["product_id"] for it in items]
                assert len(pids) == len(set(pids)), f"Duplicate product_ids in outdoor budget {slot_name}: {pids}"

    # Triathlon half budget=2500 Luna must not advise missing cream if budget dropped it
    tri_budget_box = budget_cases[2][1]
    with patch("luna_box_consultant.get_api_key", return_value=None):
        tri_luna = consult_luna_for_box(
            {"sport": "triathlon", "format": "half", "wetsuit_care": True, "caffeine_preference": "boost"},
            tri_budget_box,
            "uk",
        )
    tri_has_chamois = any(
        it["product"].get("sub_type") in ("anti_chafe", "anti_chafe_cream", "chamois_cream")
        for _, it in _iter_items(tri_budget_box)
    )
    if not tri_has_chamois:
        assert "захисним кремом" not in str(tri_luna["data"]).lower()

    # Vegan boxes (including alternatives) must exclude dairy yogurt and gelatin softgels
    veg_run = generate_runner_box({
        "distance": "21k", "weather": "hot", "stomach_type": "vegan",
        "caffeine_preference": "boost", "body_concerns": ["recovery_shake", "joints"],
        "gear_needed": ["belt", "socks"], "price_tier": "premium",
    }, run_cat)
    veg_gym = generate_custom_sport_box("gym", {
        "goal": "lean", "pre_workout_boost": "beta_alanine", "dietary": "vegan", "price_tier": "premium",
    })
    for label, box in [("veg_run", veg_run), ("veg_gym", veg_gym)]:
        for slot_name, item in _iter_items(box):
            if slot_name == "gear":
                continue
            for cand in [item["product"]] + item.get("alternatives", []):
                nl = cand["name"].lower()
                for marker in ("йогурт", "yogurt", "softgel", "софтгел"):
                    assert marker not in nl, f"Non-vegan '{marker}' leaked in {label}.{slot_name}: {cand['name']}"

    # Outdoor warm expedition vegan must not include meltable chocolate glaze
    out_warm_veg = generate_custom_sport_box("outdoor", {
        "duration": "expedition", "weather": "warm", "dietary": "vegan", "price_tier": "premium",
    })
    for _, item in _iter_items(out_warm_veg):
        assert "глазур" not in item["product"]["name"].lower(), (
            f"Chocolate glaze bar included in warm outdoor box: {item['product']['name']}"
        )

    # Strict Pass 3 sub_type preservation & hot-weather / timing checks on ultra-low budgets
    cyc_tight = generate_custom_sport_box("cycling", {
        "distance_format": "short", "weather": "hot", "saddle_comfort": True,
        "caffeine_preference": "none", "custom_budget": 1000,
    })
    assert any("chamois" in it["product"]["name"].lower() for it in cyc_tight["slots"]["care_recovery"]), (
        "Tight budget swapped cycling Chamois cream to non-cream item"
    )
    for it in cyc_tight["slots"]["energy"]:
        assert "глазур" not in it["product"]["name"].lower(), (
            f"Tight budget swapped hot cycling fuel to chocolate glaze: {it['product']['name']}"
        )

    gym_beta_tight = generate_custom_sport_box("gym", {
        "goal": "lean", "pre_workout_boost": "beta_alanine", "dietary": "vegan", "custom_budget": 2000,
    })
    assert any(it["product"].get("sub_type") == "beta_alanine" for it in gym_beta_tight["slots"]["energy"]), (
        "Tight budget swapped gym beta_alanine to non-beta_alanine item"
    )

    gym_mass_tight = generate_custom_sport_box("gym", {
        "goal": "mass", "pre_workout_boost": "caffeine", "dietary": "standard", "custom_budget": 1800,
    })
    for it in gym_mass_tight["slots"]["energy"]:
        if it["product"].get("sub_type") == "energy_shot" and it.get("quantity_recommended") == 4:
            assert "курс 4 шт" in it.get("timing_instruction", "").lower(), (
                f"Stale shot course count in timing: {it.get('timing_instruction')}"
            )

    tri_swim_tight = generate_custom_sport_box("triathlon", {
        "format": "swim", "wetsuit_care": True, "caffeine_preference": "none", "custom_budget": 1500,
    })
    for it in tri_swim_tight["slots"]["energy"]:
        if it.get("quantity_recommended") == 1:
            assert "1 гель на дистанції" not in it.get("timing_instruction", "").lower(), (
                f"Trimmed 1x swim gel still describes 3-gel schedule: {it.get('timing_instruction')}"
            )
