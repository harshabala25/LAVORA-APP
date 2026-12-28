import re
from typing import Annotated, Literal, Self

from pydantic import AfterValidator, BaseModel, Field, ValidationError, model_validator

EMOJI = re.compile("[\U0001f000-\U0001faff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u200d]")
SCORE_RANGES = {"green": (8, 10), "yellow": (4, 7), "red": (1, 3)}

PlainText = Annotated[str, AfterValidator(lambda text: EMOJI.sub("", text).strip())]
Cost = Annotated[float, Field(ge=0, allow_inf_nan=False)]


class Diagnosis(BaseModel):
    identified: PlainText
    confidence: Literal["low", "medium", "high"]
    urgency: Literal["green", "yellow", "red", "unknown"]
    score: Annotated[int, Field(strict=True, ge=1, le=10)] | None
    explanation: PlainText
    cost_low_usd: Cost | None
    cost_high_usd: Cost | None
    next_step: PlainText
    structural_or_flood: bool

    @model_validator(mode="after")
    def check_consistency(self) -> Self:
        if self.urgency != "unknown":
            low, high = SCORE_RANGES[self.urgency]
            if self.score is None or not low <= self.score <= high:
                raise ValueError("score does not match urgency")
        if (self.cost_low_usd is None) != (self.cost_high_usd is None):
            raise ValueError("cost range is incomplete")
        if self.cost_low_usd is not None and self.cost_low_usd > self.cost_high_usd:
            raise ValueError("cost range is reversed")
        return self


def unknown_diagnosis() -> Diagnosis:
    return Diagnosis(
        identified="Unclear",
        confidence="low",
        urgency="unknown",
        score=None,
        explanation="This photo could not be judged reliably.",
        cost_low_usd=None,
        cost_high_usd=None,
        next_step="Take another photo, closer and in better light.",
        structural_or_flood=False,
    )


def parse_diagnosis(raw: str | None) -> Diagnosis:
    """Turn model output into a safe result. Anything doubtful becomes unknown."""
    try:
        result = Diagnosis.model_validate_json(raw or "")
    except ValidationError:
        return unknown_diagnosis()
    if result.confidence == "low" or result.urgency == "unknown":
        return unknown_diagnosis()
    return result
