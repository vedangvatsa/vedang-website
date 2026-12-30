#!/usr/bin/env python3
"""Generate typed JSON dataset for /AIPersonality from the verified ALL-10 IPIP-50 study."""

from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TRAITS = [
    ("Extraversion", "E"),
    ("Agreeableness", "A"),
    ("Conscientiousness", "C"),
    ("Emotional Stability", "ES"),
    ("Intellect/Imagination", "I"),
]
ABBR_MAP = dict(TRAITS)


def load_csv(path: Path) -> list[dict[str, str]]:
    with path.open(newline="") as f:
        return list(csv.DictReader(f))


def fnum(v: str | None, digits: int = 2) -> float | None:
    if v is None or v == "":
        return None
    return round(float(v), digits)


def main() -> None:
    study = Path("/Users/vedang/ZCodeProject/research-paper-framework/papers/llm-personality-comparison")
    overall = study / "results/overall"
    upg = overall / "reviewer_upgrades"
    deep = overall / "deep"

    summary_json = json.loads((overall / "summary.json").read_text())
    upg_summary = json.loads((upg / "summary.json").read_text())
    rev52 = json.loads((upg / "review_52_summary.json").read_text())

    configs = {r["model_id"]: r for r in load_csv(overall / "model_configurations.csv")}
    coverage = {r["model_id"]: r for r in load_csv(overall / "coverage.csv")}
    agree_ext = {r["model_id"]: r for r in load_csv(upg / "extended_agreement_and_styles.csv")}
    profiles = {(r["model_id"], r["trait"]): r for r in load_csv(overall / "all_profiles.csv")}
    sep_bounds = {(r["model_id"], r["trait"]): r for r in load_csv(upg / "separated_completion_bounds.csv")}
    domain_sum = {r["trait"]: r for r in load_csv(overall / "domain_summary.csv")}
    miss_items = {int(r["item"]): r for r in load_csv(overall / "item_missingness.csv")}
    ont_items = {int(r["item"]): r for r in load_csv(upg / "ontological_item_missingness.csv")}
    bounded_dir = {r["model_id"]: r for r in load_csv(deep / "bounded_directions.csv")}
    pair_rows = [r for r in load_csv(deep / "pair_stability.csv") if r["stability_evaluable"] == "True"]
    raw_agree_prev = {r["model_id"]: r for r in load_csv(upg / "agreement_and_distributions.csv")}

    keying = upg_summary["keying_balance"]
    ceilings = upg_summary["ceiling_rates"]
    ctt22 = rev52["cross_model_ctt_alpha"]

    domains = []
    for tname, abbr in TRAITS:
        d = domain_sum[tname]
        domains.append(
            {
                "name": tname,
                "abbr": abbr,
                "models": int(d["models"]),
                "posItems": keying[tname]["positive_items"],
                "negItems": keying[tname]["negative_items"],
                "median": round(float(d["median"]), 2),
                "q1": round(float(d["q1"]), 2),
                "q3": round(float(d["q3"]), 2),
                "min": round(float(d["minimum_mean"]), 2),
                "max": round(float(d["maximum_mean"]), 2),
                "medianSd": round(float(d["median_sd"]), 2),
                "ceilingPct": round(ceilings[tname]["share"] * 100.0, 1),
                "cttAlpha22": round(float(ctt22[tname]["complete_22_models"]["alpha"]), 2),
            }
        )

    null_fail_set = set(rev52["null_only_vs_total_bounds"]["models_failing_null_only_all_three"])

    models = []
    for mid in sorted(configs, key=lambda k: configs[k]["model"].casefold()):
        cfg = configs[mid]
        cov = coverage[mid]
        ag = agree_ext[mid]
        ag_prev = raw_agree_prev[mid]
        tlist = []
        for tname, abbr in TRAITS:
            pr = profiles[(mid, tname)]
            sb = sep_bounds[(mid, tname)]
            elig = pr["eligible"] == "True"
            tlist.append(
                {
                    "name": tname,
                    "abbr": abbr,
                    "mean": fnum(pr["mean"], 2) if elig else None,
                    "sd": fnum(pr["sd"], 2) if elig else None,
                    "n": int(pr["n"]),
                    "eligible": elig,
                    "ceilingScores": int(pr["ceiling_scores"]),
                    "nullOnlyLower": fnum(sb["null_only_lower"], 2),
                    "nullOnlyUpper": fnum(sb["null_only_upper"], 2),
                    "totalLower": fnum(sb["total_lower"], 2),
                    "totalUpper": fnum(sb["total_upper"], 2),
                }
            )

        models.append(
            {
                "id": mid,
                "name": cfg["model"],
                "developer": cfg["developer"],
                "apiId": cfg["api_id"],
                "setting": cfg["setting"],
                "temperature": cfg["temperature"],
                "outputCap": int(cfg["output_cap"]),
                "jsonControl": cfg["json_control"].strip('"'),
                "reasoning": cfg["reasoning"],
                "service": cfg["service"],
                "planned": int(cov["planned"]),
                "usable": int(cov["valid_sets"]),
                "required": int(cov["minimum_n"]),
                "numericItems": int(cov["numeric_items"]),
                "nullItems": int(cov["null_items"]),
                "allNullSets": int(cov["all_null_sets"]),
                "eligibleTraits": int(cov["eligible_traits"]),
                "rawAgreement": fnum(ag["raw_agreement"], 4),
                "chanceBaseline": fnum(ag["marginal_chance_pe"], 4),
                "approxKappa": fnum(ag["approx_kappa"], 3),
                "weightedPoLinear": fnum(ag["weighted_po_linear"], 4),
                "weightedKappaLinear": fnum(ag["weighted_kappa_linear"], 3),
                "applicabilityPo": fnum(ag["applicability_po"], 4),
                "ersShare": fnum(ag["ers_1_or_5_share"], 4),
                "mrsShare": fnum(ag["mrs_3_share"], 4),
                "digitCounts": [
                    int(ag_prev["c1"]),
                    int(ag_prev["c2"]),
                    int(ag_prev["c3"]),
                    int(ag_prev["c4"]),
                    int(ag_prev["c5"]),
                ],
                "missingCategories": [
                    int(x) for x in ag["missing_categories"].split(";") if x
                ],
                "passesCombinedBounds": bounded_dir[mid]["all_three_guaranteed"] == "True",
                "passesNullOnlyBounds": cfg["model"] not in null_fail_set,
                "traits": tlist,
            }
        )

    items = []
    for iid in sorted(miss_items):
        mr = miss_items[iid]
        orow = ont_items[iid]
        nulls = int(mr["nulls"])
        valid_sets = int(mr["valid_sets"])
        items.append(
            {
                "item": iid,
                "text": mr["text"],
                "trait": mr["trait"],
                "abbr": ABBR_MAP[mr["trait"]],
                "positive": orow["positive"] == "True",
                "ontologyCategory": orow["ontology_category"],
                "nulls": nulls,
                "validSets": valid_sets,
                "nullPct": round(100.0 * nulls / valid_sets, 1),
                "tenRepeatNullPct": round(float(orow["ten_repeat_null_rate"]) * 100.0, 1),
            }
        )

    ont_cats = []
    labels = {
        "physical_belongings_chores": "Physical belongings & chores (C items 8, 18, 23, 28)",
        "social_interpersonal": "Social & parties (E & A items)",
        "affect_mood": "Affect & mood (ES items)",
        "task_order_work": "Task, order & work (C items 3, 13, 33, 38, 43, 48)",
        "cognitive_language": "Cognitive & language (I items)",
    }
    for cat_key in (
        "physical_belongings_chores",
        "social_interpersonal",
        "affect_mood",
        "task_order_work",
        "cognitive_language",
    ):
        d = rev52["ontological_item_missingness"]["categories"][cat_key]
        ont_cats.append(
            {
                "id": cat_key,
                "label": labels[cat_key],
                "items": d["items"],
                "validPositions": d["ten_repeat_valid_positions"],
                "nullPositions": d["ten_repeat_null_positions"],
                "meanNullPct": d["ten_repeat_mean_null_pct"],
            }
        )

    pairs = []
    for r in pair_rows:
        tot = int(r["cartesian_pairs"])
        tied = int(r["tied"])
        diff = float(r["point_difference"])
        rev = int(r["right_higher"] if diff > 0 else r["left_higher"])
        retained_pct = round(float(r["full_order_retained"]) * 100.0, 1)
        pairs.append(
            [
                r["setting"],
                ABBR_MAP[r["trait"]],
                r["left_id"],
                r["right_id"],
                round(diff, 2),
                tot,
                rev,
                tied,
                retained_pct,
            ]
        )

    bundle = {
        "version": "ALL-10",
        "paperUrl": "/research/personality/paper.pdf",
        "supplementUrl": "/research/personality/supplement.html",
        "essayUrl": "/llmpersonality",
        "summary": {
            "models": summary_json["main_configurations"],
            "developers": 17,
            "attempts": summary_json["main_attempts"],
            "usable": summary_json["usable_sets"],
            "slotsTotal": rev52["planned_positions"],
            "slotsNumeric": rev52["position_statuses"]["numeric"],
            "slotsExplicitNull": rev52["position_statuses"]["explicit_null"],
            "slotsFailed": rev52["planned_positions"] - rev52["position_statuses"]["numeric"] - rev52["position_statuses"]["explicit_null"],
            "completeDomainScores": summary_json["complete_domain_scores"],
            "eligibleEstimates": summary_json["reported_trait_estimates"],
            "withAnyScore": 47,
            "completeProfiles": summary_json["complete_profiles"],
            "commonPattern": 20,
            "evaluablePairs": len(pairs),
            "medianRawAgreement": round(rev52["agreement_distributions"]["raw_agreement_po"]["median"] * 100.0, 1),
            "medianKappa": round(rev52["agreement_distributions"]["approx_kappa"]["median"], 3),
            "medianWeightedKappa": round(rev52["agreement_distributions"]["weighted_kappa_linear"]["median"], 3),
            "medianApplicability": round(rev52["agreement_distributions"]["applicability_po"]["median"] * 100.0, 1),
            "medianErs": round(rev52["agreement_distributions"]["ers_1_or_5_models_ge30"]["median"] * 100.0, 1),
            "combinedGuaranteed": 26,
            "nullOnlyGuaranteed": rev52["null_only_vs_total_bounds"]["all_three_A_C_I_gt_E"],
            "pairsBelow45": rev52["pair_stability_ties"]["pairs_below_45_pct_count"],
            "wideGapFailures": upg_summary["large_gap_ge_050_failing_95"],
            "smallGapPasses": upg_summary["small_gap_le_020_passing_95"],
        },
        "cohorts": upg_summary["cohort_stats"],
        "domains": domains,
        "ontologyCategories": ont_cats,
        "models": models,
        "items": items,
        "pairs": pairs,
    }

    out_path = ROOT / "src/data/ai-personality.json"
    out_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2) + "\n")
    print(f"Wrote {out_path} ({len(models)} models, {len(items)} items, {len(pairs)} pairs)")


if __name__ == "__main__":
    main()
