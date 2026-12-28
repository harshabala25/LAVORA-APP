import json

import pytest

from app.diagnosis import parse_diagnosis

GOOD = {
    "identified": "Tire",
    "confidence": "high",
    "urgency": "green",
    "score": 9,
    "explanation": "Even tread.",
    "cost_low_usd": 0,
    "cost_high_usd": 0,
    "next_step": "Check the tire age.",
    "structural_or_flood": False,
}


def parse(**changes):
    return parse_diagnosis(json.dumps(GOOD | changes))


@pytest.mark.parametrize(
    ("urgency", "score"),
    [("green", 8), ("green", 10), ("yellow", 4), ("yellow", 7), ("red", 1), ("red", 3)],
)
def test_keeps_scores_inside_their_range(urgency, score):
    result = parse(urgency=urgency, score=score)
    assert (result.urgency, result.score) == (urgency, score)


@pytest.mark.parametrize(
    "changes",
    [
        {"score": 7},
        {"score": 11},
        {"score": 8.5},
        {"score": None},
        {"urgency": "yellow", "score": 8},
        {"urgency": "red", "score": 4},
        {"urgency": "purple"},
        {"confidence": "low"},
        {"cost_low_usd": 500, "cost_high_usd": 100},
        {"cost_low_usd": -1},
        {"cost_high_usd": None},
    ],
)
def test_doubtful_results_become_unknown(changes):
    result = parse(**changes)
    assert (result.urgency, result.score) == ("unknown", None)


@pytest.mark.parametrize("raw", [None, "", "not json", "{}", "[]"])
def test_invalid_output_becomes_unknown(raw):
    assert parse_diagnosis(raw).urgency == "unknown"


def test_removes_emojis():
    assert parse(explanation="Looks fine \U0001f44d\u2705").explanation == "Looks fine"
