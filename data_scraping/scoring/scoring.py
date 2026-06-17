"""
Compute the five product score dimensions from a compiled product_facts.json file.

Inputs are read from the JSON file rather than being hard-coded. The same
integer --product-id is used for all five *_id fields (product_rating_id,
product_value_id, product_evidence_id, product_safety_id, product_trust_id).

Usage:
    python scoring.py --input /data_scraping/scoring/product_facts.json \\
                      --output /data_scraping/scoring/scoring_output.json \\
                      --product-id 42

Field mapping (product_facts.json -> compute_* inputs):
    product_rating.overall_rating_value       -> rating_overall_rating_value
    product_rating.rating_max                 -> rating_max
    product_rating.rating_n                   -> rating_n
    product_values.overall_value_value        -> value_overall_rating_value
    product_values.value_max                  -> value_rating_max
    product_values.value_n                    -> value_rating_n
    product_evidence_reasons[*].reason_score  -> clinical_set / certificate_set / anecdotal_set
        (filtered by evidence_reason_flag in {clinical, certificate, anecdotal_review})
    product_safety_reasons[*].reason_score    -> safety_reasons_set
    product_trust_reasons[*].reason_score     -> trust_reasons_set

Singleton fields that are missing or null are passed as None to the compute_*
functions; absent reason lists are passed as []. The compute_* functions
already handle these cases.
"""

import argparse
import json
import math
import sys


# 1: RatingScore
def compute_rating_score(product_rating_id, overall_rating_value, rating_max, rating_n, rating_n_ref=20, rating_trust_sensitivity=3):

    # handle case where there are no ratings to avoid division by zero and log of zero
    if overall_rating_value == None or rating_n == None or rating_max == None:
        return {
            "rating_base_0_100": None,
            "rating_trust_w_unbounded": None,
            "rating_trust_w": None,
            "product_rating_0_100": None,
            "product_rating_id": product_rating_id
        }

    # compute base rating, trust weight unbounded, trust weight bounded
    rating_base_0_100 = int((overall_rating_value / rating_max) * 100)
    rating_trust_w_unbounded = (math.log10(rating_n + 1) / math.log10(rating_n_ref + 1)) * rating_trust_sensitivity
    rating_trust_w = 1 / (1 + math.exp(-(rating_trust_w_unbounded - 2)))

    # final product rating
    product_rating_0_100 = rating_trust_w * rating_base_0_100

    # return all components for transparency
    return {
        "rating_base_0_100": rating_base_0_100,
        "rating_trust_w_unbounded": rating_trust_w_unbounded,
        "rating_trust_w": rating_trust_w,
        "product_rating_0_100": product_rating_0_100,
        "product_rating_id": product_rating_id
    }

# 2: ValueScore
def compute_value_score(product_value_id,overall_rating_value, rating_max, rating_n, rating_n_ref=20, 
rating_trust_sensitivity=3):

    # handle case where there are no ratings to avoid division by zero and log of zero
    if overall_rating_value == None or rating_n == None or rating_max == None:
        return {
            "rating_base_0_100": None,
            "rating_trust_w_unbounded": None,
            "rating_trust_w": None,
            "product_rating_0_100": None,
            "product_value_id": product_value_id
        }

    # compute base rating, trust weight unbounded, trust weight bounded
    rating_base_0_100 = int((overall_rating_value / rating_max) * 100)
    rating_trust_w_unbounded = (math.log10(rating_n + 1) / math.log10(rating_n_ref + 1)) * rating_trust_sensitivity
    rating_trust_w = 1 / (1 + math.exp(-(rating_trust_w_unbounded - 2)))

    # final product rating
    product_rating_0_100 = rating_trust_w * rating_base_0_100

    # return all components for transparency
    return {
        "rating_base_0_100": rating_base_0_100,
        "rating_trust_w_unbounded": rating_trust_w_unbounded,
        "rating_trust_w": rating_trust_w,
        "product_rating_0_100": product_rating_0_100,
        "product_value_id": product_value_id
    }

# 3: EvidenceScore
def compute_evidence_score( product_evidence_id, clinical_set, certificate_set, anecdotal_set, clinical_evidence_w=1.5, certificate_evidence_w=1.2, anecdotal_evidence_w=0.8):

    # helper function to compute sub-scores for each evidence type
    def _sub_score(evidence_set, weight):
        # if no evidence, return 0s
        if not evidence_set:
            return 0, 0, 0
        # compute average score, unbounded score, and bounded score for 0-100
        avg = sum(evidence_set) / len(evidence_set)
        unbounded = weight * avg * math.log10(1 + len(evidence_set))

        # sigmoid-like transformation to convert unbounded score to 0-100 range
        score_0_100 = int(((1 - math.exp(-unbounded)) / (1 + math.exp(-unbounded))) * 100)

        # return all components for transparency
        return avg, unbounded, score_0_100

    # compute sub-scores for each evidence type
    clinical_avg, clinical_unbounded, clinical_0_100 = _sub_score(clinical_set, clinical_evidence_w)
    certificate_avg, certificate_unbounded, certificate_0_100 = _sub_score(certificate_set, certificate_evidence_w)
    anecdotal_avg, anecdotal_unbounded, anecdotal_0_100 = _sub_score(anecdotal_set, anecdotal_evidence_w)

    # combine sub-scores into final evidence score (simple average of the 3 types)
    evidence_score_0_100 = int((clinical_0_100 + certificate_0_100 + anecdotal_0_100) / 3)

    # return all components for transparency
    return {
        "clinical_score_avg": clinical_avg,
        "clinical_score_unbounded": clinical_unbounded,
        "clinical_score_0_100": clinical_0_100,
        "certificate_score_avg": certificate_avg,
        "certificate_score_unbounded": certificate_unbounded,
        "certificate_score_0_100": certificate_0_100,
        "anecdotal_score_avg": anecdotal_avg,
        "anecdotal_score_unbounded": anecdotal_unbounded,
        "anecdotal_score_0_100": anecdotal_0_100,
        "evidence_score_0_100": evidence_score_0_100,
        "product_evidence_id": product_evidence_id
    }

# 4: SafetyScore
def compute_safety_score(product_safety_id, safety_reasons_set):

    # if no safety reasons, return 0s
    if not safety_reasons_set:
        return {
                "product_safety_id": product_safety_id,
                "safety_count": 0,
                "safety_score_linnorm": 0,
                "safety_score_linrew": 0,
                "safety_score_0_100": 0
                }

    # compute safety score using linear normalization and linear reward
    safety_count = len(safety_reasons_set)
    safety_score_linnorm = sum(safety_reasons_set) / safety_count
    safety_score_linrew = safety_score_linnorm * math.log10(safety_count + 2)

    # sigmoid-like transformation to convert unbounded score to 0-100 range, with a shift to center around 2 for better distribution
    safety_score_0_100 = int((1 / (1 + math.exp(-(safety_score_linrew - 2)))) * 100)

    # return all components for transparency
    return {
        "safety_count": safety_count,
        "safety_score_linnorm": safety_score_linnorm,
        "safety_score_linrew": safety_score_linrew,
        "safety_score_0_100": safety_score_0_100,
        "product_safety_id": product_safety_id
    }

# 5: TrustScore
def compute_trust_score(product_trust_id, trust_reasons_set):
    # if no trust reasons, return 0s
    if not trust_reasons_set:
        return {
                "product_trust_id": product_trust_id,
                "trust_count": 0,
                "trust_score_linnorm": 0,
                "trust_score_linrew": 0,
                "trust_score_0_100": 0
               }

    # compute trust score using linear normalization and linear reward
    trust_count = len(trust_reasons_set)
    trust_score_linnorm = sum(trust_reasons_set) / trust_count
    trust_score_linrew = trust_score_linnorm * math.log10(trust_count + 2)

    # sigmoid-like transformation to convert unbounded score to 0-100 range, with a shift to center around 2 for better distribution
    trust_score_0_100 = int((1 / (1 + math.exp(-(trust_score_linrew - 2)))) * 100)

    # return all components for transparency
    return {
        "trust_count": trust_count,
        "trust_score_linnorm": trust_score_linnorm,
        "trust_score_linrew": trust_score_linrew,
        "trust_score_0_100": trust_score_0_100,
        "product_trust_id": product_trust_id
    }


# ---------- input loading helpers ----------

def _load_facts(path):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"error: input file not found: {path}", file=sys.stderr)
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"error: malformed JSON in {path}: {e}", file=sys.stderr)
        sys.exit(1)
    except OSError as e:
        print(f"error: could not read {path}: {e}", file=sys.stderr)
        sys.exit(1)


def _section_dict(facts, key):
    """Return the named section as a dict. Singleton tables may be stored as a
    1-element list; unwrap it. Missing or null sections become {}."""
    value = facts.get(key)
    if value is None:
        return {}
    if isinstance(value, list):
        return value[0] if value and isinstance(value[0], dict) else {}
    if isinstance(value, dict):
        return value
    return {}


def _reason_scores(rows, flag_field=None, flag_value=None):
    """Collect reason_score values from a list of rows. Optionally filter by flag.
    Returns [] if rows is missing, null, or not a list."""
    out = []
    if not isinstance(rows, list):
        return out
    for row in rows:
        if not isinstance(row, dict):
            continue
        if flag_field is not None and row.get(flag_field) != flag_value:
            continue
        score = row.get("reason_score")
        if score is None:
            continue
        out.append(score)
    return out


# ---------- orchestration ----------

def main():
    parser = argparse.ArgumentParser(
        description="Compute product scores from a compiled product_facts.json file."
    )
    parser.add_argument("--input", required=True,
                        help="Path to product_facts.json")
    parser.add_argument("--output", default="scoring_output.json",
                        help="Path for the output JSON file (default: scoring_output.json)")
    parser.add_argument("--product-id", required=True, type=int,
                        help="Single integer ID used for all 5 *_id fields")
    args = parser.parse_args()

    facts = _load_facts(args.input)
    if not isinstance(facts, dict):
        print(f"error: top-level JSON in {args.input} must be an object", file=sys.stderr)
        sys.exit(1)

    # 1. RatingScore inputs (from product_facts.json -> product_rating)
    product_rating = _section_dict(facts, "product_rating")
    rating_overall_rating_value = product_rating.get("overall_rating_value")
    rating_max = product_rating.get("rating_max")
    rating_n = product_rating.get("rating_n")

    # 2. ValueScore inputs (from product_facts.json -> product_values)
    product_values = _section_dict(facts, "product_values")
    value_overall_rating_value = product_values.get("overall_value_value")
    value_rating_max = product_values.get("value_max")
    value_rating_n = product_values.get("value_n")

    # 3. EvidenceScore inputs (from product_facts.json -> product_evidence_reasons)
    evidence_reasons = facts.get("product_evidence_reasons")
    clinical_set = _reason_scores(evidence_reasons, "evidence_reason_flag", "clinical")
    certificate_set = _reason_scores(evidence_reasons, "evidence_reason_flag", "certificate")
    anecdotal_set = _reason_scores(evidence_reasons, "evidence_reason_flag", "anecdotal_review")

    # 4. SafetyScore inputs (from product_facts.json -> product_safety_reasons)
    safety_reasons_set = _reason_scores(facts.get("product_safety_reasons"))

    # 5. TrustScore inputs (from product_facts.json -> product_trust_reasons)
    trust_reasons_set = _reason_scores(facts.get("product_trust_reasons"))

    # IDs (single ID for all five tables)
    product_rating_id = args.product_id
    product_value_id = args.product_id
    product_evidence_id = args.product_id
    product_safety_id = args.product_id
    product_trust_id = args.product_id

    # COMPUTE ALL SCORES
    rating = compute_rating_score(product_rating_id, rating_overall_rating_value, rating_max, rating_n)
    value = compute_value_score(product_value_id, value_overall_rating_value, value_rating_max, value_rating_n)
    evidence = compute_evidence_score(product_evidence_id, clinical_set, certificate_set, anecdotal_set)
    safety = compute_safety_score(product_safety_id, safety_reasons_set)
    trust = compute_trust_score(product_trust_id, trust_reasons_set)

    # BUILD JSON OUTPUT (matches excel table structure for DB insertion)

    # determine best evidence level
    evidence_level_scores = {"clinical": evidence["clinical_score_0_100"], "certificate": evidence["certificate_score_0_100"], "anecdotal": evidence["anecdotal_score_0_100"]}
    evidence_best_level_flag = max(evidence_level_scores, key=evidence_level_scores.get)

    output = {

        "product_rating": {

            "helpers": {
                "overall_rating_value": rating_overall_rating_value,
                "rating_max": rating_max,
            },

            "data_inserts": {
                "rating_base_0_100": rating["rating_base_0_100"],
                "rating_n_ref": 20,
                "rating_n": rating_n,
                "rating_trust_w_unbounded": rating["rating_trust_w_unbounded"],
                "rating_trust_sensitivity": 3,
                "rating_trust_w": rating["rating_trust_w"],
                "product_rating_0_100": int(rating["product_rating_0_100"]) if rating["product_rating_0_100"] != None else None,
                "product_rating_id": rating["product_rating_id"],
            },

        },

        "product_value": {

            "helpers": {
                "overall_rating_value": value_overall_rating_value,
                "rating_max": value_rating_max,
            },

            "data_inserts": {
                "rating_base_0_100": value["rating_base_0_100"],
                "rating_n": value_rating_n,
                "rating_n_ref": 20,
                "rating_trust_w_unbounded": value["rating_trust_w_unbounded"],
                "rating_trust_sensitivity": 3,
                "rating_trust_w": value["rating_trust_w"],
                "product_rating_0_100": int(value["product_rating_0_100"]) if value["product_rating_0_100"] != None else None,
                "product_value_id": value["product_value_id"],
            },

        },

        "product_evidence": {

            "helpers": {
                "anecdotal_evidences_set": anecdotal_set,
                "certificate_evidences_set": certificate_set,
                "clinical_evidences_set": clinical_set,
                "anecdotal_evidences_count": len(anecdotal_set),
                "certificate_evidences_count": len(certificate_set),
                "clinical_evidences_count": len(clinical_set),
                "evidence_count": len(clinical_set) + len(certificate_set) + len(anecdotal_set),
                "evidence_best_level_flag": evidence_best_level_flag,
            },

            "data_inserts": {
                "anecdotal_evidence_w": 0.8,
                "certificate_evidence_w": 1.2,
                "clinical_evidence_w": 1.5,
                "anecdotal_score_avg": evidence["anecdotal_score_avg"],
                "certificate_score_avg": evidence["certificate_score_avg"],
                "clinical_score_avg": evidence["clinical_score_avg"],
                "anecdotal_score_unbounded": evidence["anecdotal_score_unbounded"],
                "certificate_score_unbounded": evidence["certificate_score_unbounded"],
                "clinical_score_unbounded": evidence["clinical_score_unbounded"],
                "anecdotal_score_0_100": int(evidence["anecdotal_score_0_100"]) if evidence["anecdotal_score_0_100"] != None else None,
                "certificate_score_0_100": int(evidence["certificate_score_0_100"]) if evidence["certificate_score_0_100"] != None else None,
                "clinical_score_0_100": int(evidence["clinical_score_0_100"]) if evidence["clinical_score_0_100"] != None else None,
                "evidence_score_0_100": int(evidence["evidence_score_0_100"]) if evidence["evidence_score_0_100"] != None else None,
                "product_evidence_id": evidence["product_evidence_id"],
            }
        },

        "product_safety": {

            "helpers": {
                "safety_reasons_set": safety_reasons_set,
            },

            "data_inserts": {
                "safety_count": safety["safety_count"],
                "safety_score_linnorm": safety["safety_score_linnorm"],
                "safety_score_linrew": safety["safety_score_linrew"],
                "safety_score_0_100": int(safety["safety_score_0_100"]) if safety["safety_score_0_100"] != None else None,
                "product_safety_id": safety["product_safety_id"],
            }

        },

        "product_trust": {

            "helpers": {
                "trust_reasons_set": trust_reasons_set,
            },

            "data_inserts": {
                "trust_count": trust["trust_count"],
                "trust_score_linnorm": trust["trust_score_linnorm"],
                "trust_score_linrew": trust["trust_score_linrew"],
                "trust_score_0_100": int(trust["trust_score_0_100"]) if trust["trust_score_0_100"] != None else None,
                "product_trust_id": trust["product_trust_id"],
            }

        },

    }

    # write JSON file
    try:
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)
    except OSError as e:
        print(f"error: could not write output to {args.output}: {e}", file=sys.stderr)
        sys.exit(1)

    # print to console
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
