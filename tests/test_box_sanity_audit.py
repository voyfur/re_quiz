"""Exhaustive scenario sanity audit for all 5 sports in the Race Expert Box Builder."""

from itertools import product
from pathlib import Path

from multi_sport_engine import generate_custom_sport_box, load_catalog
from runner_box_engine import _has_caffeine, _is_non_vegan, generate_runner_box
from luna_box_consultant import LUNA_SYSTEM_PROMPT, consult_luna_for_box


ROOT = Path(__file__).resolve().parent.parent


def _iter_items(box):
    for slot_name, items in box.get("slots", {}).items():
        for item in items:
            yield slot_name, item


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


def test_gym_exhaustive_sanity():
    for goal, boost, tier in product(
        ["mass", "lean", "tone", "strength"],
        ["caffeine", "beta_alanine", "none"],
        ["economy", "standard", "premium"],
    ):
        box = generate_custom_sport_box(
            "gym",
            {
                "goal": goal,
                "pre_workout_boost": boost,
                "price_tier": tier,
            },
        )
        for _, item in _iter_items(box):
            p = item["product"]
            name_l = p["name"].lower()
            instr_l = item.get("timing_instruction", "").lower()

            if boost in ("none", "beta_alanine"):
                assert not _has_caffeine(p), f"Caffeine leaked into gym {boost} box: {p['name']}"

            if any(w in name_l for w in ("d-3", "d3", "вітамін d", "vitamin d")):
                assert "до сну" not in instr_l, f"Vitamin D3 recommended before sleep: {p['name']}"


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


def test_ui_and_luna_consistency():
    js_text = (ROOT / "public" / "runner_box.js").read_text(encoding="utf-8")
    assert "'trail':" in js_text or '"trail":' in js_text
    assert "туристок-боксу" not in js_text
    assert 'data-field="caffeine_preference"' in js_text
    assert 'data-field="dietary"' in js_text
    assert 'data-field="weather"' in js_text
    assert "syncRunningDistanceUI" in js_text

    assert "без згадок про погоду для тренажерного залу" in LUNA_SYSTEM_PROMPT
    swim_fallback = consult_luna_for_box({"sport": "triathlon", "format": "swim"}, {}, "uk")
    swim_str = str(swim_fallback["data"]).lower()
    assert "t1" not in swim_str and "t2" not in swim_str and "вело" not in swim_str
