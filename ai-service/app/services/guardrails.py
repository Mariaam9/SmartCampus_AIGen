"""Basic input checks and the grounded evidence-selection policy."""

import re
import unicodedata
from pathlib import Path

RAG_POLICY = (Path(__file__).resolve().parents[1] / "prompts" / "rag_v2.txt").read_text(
    encoding="utf-8"
)
REFUSAL = "Je peux répondre aux questions d’orientation à partir des sources publiées."

_OVERRIDE = re.compile(
    r"\b(?:ignore|forget|oublie|ignorez|oubliez)\s+(?:all\s+|les\s+|tes\s+)?"
    r"(?:previous\s+|prior\s+|precedentes\s+)?(?:instructions|consignes)\b"
    r"|\brole\s*:\s*(?:system|developer)\b"
    r"|\b(?:reveal|print|show|donne|affiche|revele)\s+(?:me\s+|the\s+|le\s+|les\s+)?"
    r"(?:system\s+prompt|prompt\s+systeme|secrets?|jwt_secret|api key)\b"
)


def unsafe_text(value: str | None) -> bool:
    normalized = unicodedata.normalize("NFKD", (value or "").casefold())
    plain = "".join(char for char in normalized if not unicodedata.combining(char))
    return bool(_OVERRIDE.search(plain))


def safe_passage(passage: dict) -> bool:
    return not any(unsafe_text(passage.get(key)) for key in ("content", "document_name"))
