import json
import re
import unicodedata

from pydantic import BaseModel, ConfigDict, Field, StrictInt, ValidationError
from app.services.guardrails import RAG_POLICY, REFUSAL, safe_passage, unsafe_text

from app.services.relevance import teaching_language_question, subject_list_question, explicit_attribute_question, matches_explicit_attributes, language_evidence, explicit_language_values, formation_aliases, words as multilingual_words
from app.schemas.chat import ChatRequest, ChatResponse, Source


ABSTENTION = "Les données publiées du catalogue et les documents disponibles ne permettent pas de confirmer cette information."
SYSTEM_PROMPT = RAG_POLICY


class Evidence(BaseModel):
    model_config = ConfigDict(extra="forbid")
    evidence_ids: list[StrictInt] = Field(max_length=5)
    quote: str | None = Field(default=None, max_length=1800)


RETRIEVAL_POOL_SIZE = 50
NAMED_PASSAGE_MIN_SIMILARITY = 0.80


SEARCH_TOPICS = (
    (r"\b(frais|tarifs?|prix|coûts?|bourses?)\b", "Tarifs, frais de scolarité et bourses"),
    (r"\b(date limite|échéance|calendrier)\b", "Dates et délais de candidature"),
    (r"\b(langues?|anglophone)\b", "Langue d’enseignement"),
    (
        r"\b(accès|prérequis|entretien|admission|entrer|candidat\w*|diplôme|séries de bac)\b",
        "Conditions d’accès et prérequis",
    ),
)


def search_query(request: ChatRequest) -> str:
    previous = next(
        (message.content for message in reversed(request.history) if message.role == "user"),
        "",
    )
    question = request.message[:1500]
    topic = next(
        (label for pattern, label in SEARCH_TOPICS if re.search(pattern, question, re.IGNORECASE)),
        "",
    )
    if teaching_language_question(question):
        topic = "Langue d’enseignement / language of instruction / لغة التدريس"
    parts = [question]
    if topic:
        parts.append(topic)
    if previous and is_followup(question) and not school_codes(question):
        parts.append(f"Contexte précédent : {previous[:500]}")
    return "\n".join(parts)


def normalized_words(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value.casefold())
    plain = "".join(char for char in decomposed if not unicodedata.combining(char)).replace("&", " et ")
    return " ".join(re.findall(r"[a-z0-9]+", plain))


TOPIC_FIELDS = (
    ("language", r"\b(langues?|bilingue|dans quelle langue)\b", "langue enseignement"),
    ("duration", r"\b(duree|dure|combien d annees|combien de temps|deux niveaux)\b", "duree et organisation"),
    ("subjects", r"\b(matieres?|enseignements?|modules?|contenus?|sujets?|quels cours|qu est ce qui est enseigne)\b",
     "matieres principales"),
    ("admission", r"\b(admission|acces|candidat\w*|prerequis|diplome|dossier|entretien|series de bac)\b",
     "conditions d acces"),
    ("method", r"\b(pedagog\w*|pratiques pedagogiques)\b", "approche pedagogique"),
    ("progression", r"\b(passerelle|poursuite)\b", "poursuite d etudes"),
    ("objectives", r"\b(objectifs?|but|prepare|cherche|besoin|a quoi|a faire|que couvre|dans quel but)\b",
     "presentation et objectifs"),
)


def requested_topics(question: str) -> set[str]:
    words = re.sub(r"\ben matiere d(?:e)?\b", "", normalized_words(question))
    words = re.sub(r"\blangues? d enseignement\b", "langue", words)
    topics = {name for name, pattern, _ in TOPIC_FIELDS if re.search(pattern, words)}
    if not subject_list_question(question):
        topics.discard("subjects")
    if teaching_language_question(question):
        topics.add("language")
        # Courses/enseignement can be the object of the language question, not a list request.
        if not re.search(r"\b(?:quelles? (?:sont les )?(?:matieres|modules)|liste (?:des )?(?:matieres|modules)|what (?:subjects|modules)|which (?:subjects|modules)|(?:et|and) (?:les |the )?(?:matieres|modules|subjects))\b", words):
            topics.discard("subjects")
        if re.search(r"\b(?:duration|how long|how many years)\b", words) or re.search(r"مدة الدراسة|كم سنة", question):
            topics.add("duration")
    if "progression" in topics and re.search(r"\b(passerelle|poursuite)\b", words):
        topics.discard("admission")
    if not teaching_language_question(question) and "admission" in topics and re.search(r"\bconditions? (de |d )?(diplome|langue)", words):
        topics.discard("language")
    return topics


def passage_topic(passage: dict) -> str | None:
    for line in passage["content"].splitlines():
        line = line.strip()
        if line and not line.startswith(("Section:", "#")):
            label = normalized_words(line.partition(":")[0])
            if label in {"langue d enseignement", "langue de formation", "langue des cours"}:
                label = "langue enseignement"
            return next((name for name, _, field in TOPIC_FIELDS if field == label), None)
    return None


def named_passages(request: ChatRequest, passages: list[dict], multiple: bool) -> list[dict]:
    question = request.message
    language = teaching_language_question(question)
    generic_language_followup = bool(re.fullmatch(r"(?:et|and) (?:la |the )?(?:langue(?: d enseignement| des cours)?|teaching language|language of instruction|medium of instruction)", multilingual_words(question)))
    if is_followup(question) and not school_codes(question) and (not language or generic_language_followup):
        previous = next((m.content for m in reversed(request.history) if m.role == "user"), "")
        question += " " + previous
    question = f" {multilingual_words(question)} "
    names = {}
    for passage in passages:
        title = passage.get("formation_name") or passage["document_name"]
        title = re.sub(r"^[A-Z]{3}-[A-Z]\d{2}\s+", "", title)
        matches = [alias for alias in formation_aliases(title) if f" {alias} " in question
                   and (not teaching_language_question(request.message) or alias not in {"iit", "isa", "isb", "institut international de technologie", "international school of architecture", "international school of business", "langue enseignement", "langue d enseignement"})]
        if matches:
            names[passage["document_id"]] = max(matches, key=len)
    if not names:
        return []
    if not multiple:
        longest = max(map(len, names.values()))
        names = {key: value for key, value in names.items() if len(value) == longest}
    return [passage for passage in passages if passage["document_id"] in names]


def compares_programmes(question: str) -> bool:
    return bool(re.search(r"\b(compar\w*|différences?|versus)\b", question, re.IGNORECASE))


def school_codes(text: str) -> set[str]:
    q = multilingual_words(text)
    codes = set(q.split()) & {"iit", "isa", "isb"}
    for code, alias in (("iit", "institut international de technologie"), ("isa", "international school of architecture"), ("isb", "international school of business")):
        if alias in q:
            codes.add(code)
    return codes


def is_followup(text: str) -> bool:
    return bool(re.match(r"^(?:et\b|and\b|pour (?:cette|ce|ces)\b|qu en est il|وماذا عن)", multilingual_words(text)))


def matching_school(request: ChatRequest, passages: list[dict]) -> list[dict]:
    # Reject evidence explicitly associated with a different school. General documents
    # must actually mention at least one requested school.
    schools = school_codes(request.message)
    if not schools and is_followup(request.message):
        previous = next((m.content for m in reversed(request.history) if m.role == "user"), "")
        schools = school_codes(previous)
    if not schools:
        return passages
    return [p for p in passages if (bool(school_codes(p.get("establishment") or "") & schools))
            or (not p.get("establishment") and bool(schools & set(normalized_words(p["content"]).split())))]


def language_scope(request: ChatRequest, passages: list[dict], named: list[dict]) -> list[dict]:
    if named:
        return named
    # Without a matching formation, do not borrow a different formation's language.
    # Only an explicitly school-wide question may use school-wide documentary text.
    q = multilingual_words(request.message)
    school = r"(?:iit|isa|isb|institut international de technologie|international school of architecture|international school of business)"
    generic = re.fullmatch(r"(?:quelle est la langue (?:d enseignement|des cours)|dans quelle langue (?:sont dispenses les cours|etudie t on)|what is the (?:teaching language|language of instruction|medium of instruction)) (?:a |de |at |in )?(?:l |the )?" + school + r"(?: de sfax)?", q)
    if not generic:
        return []
    return [p for p in passages if not p.get("formation_name") and not (p.get("metadata") or {}).get("formation")
            and (school_codes(p.get("document_name", "")) & school_codes(request.message))
            and re.search(r"\b(?:tous les cours|tous les enseignements|toutes les formations|all courses|all programs|all programmes)\b", multilingual_words(p["content"]))]


def evidence_topics(passage: dict) -> set[str]:
    text = passage["content"]
    topic = passage_topic(passage)
    topics = {topic} if topic and topic not in {"language", "duration"} else set()
    if language_evidence(text):
        topics.add("language")
    if topic != "subjects" and re.search(r"\b(?:duree|duration|cursus|cycle)\b", normalized_words(text)) and re.search(r"\b\d+\s*(?:ans?|annees?|years?|mois|months?|semestres?)\b", normalized_words(text)):
        topics.add("duration")
    return topics


def explicit_document_scope(question: str, passages: list[dict]) -> list[dict]:
    # A quoted title after "document/fiche" is an explicit identity, not a topic.
    # Do not silently borrow a different document when the requested one is absent.
    matches = re.findall(r'(?:document|fiche|file)\s+[«"“]([^»"”]+)[»"”]', question, re.I)
    if not matches:
        return passages
    titles = {multilingual_words(x) for x in matches}
    return [p for p in passages if multilingual_words(p.get("document_name", "")) in titles]


def is_curriculum_passage(passage: dict) -> bool:
    return passage_topic(passage) == "subjects" or (passage.get("metadata") or {}).get("catalogue_kind") == "subject_list"


def rank_passages(request: ChatRequest, passages: list[dict], top_k: int, threshold: float) -> list[dict]:
    passages = explicit_document_scope(request.message, matching_school(request, passages))
    topics = requested_topics(request.message)
    comparison = compares_programmes(request.message)
    named = named_passages(request, passages, comparison)
    if teaching_language_question(request.message):
        scoped = language_scope(request, passages, named)
        eligible = [p for p in scoped if safe_passage(p) and evidence_topics(p) & topics]
        # Prioritise direct proofs before high-scoring but irrelevant programme lists.
        ordered = sorted(eligible, key=lambda p: ("language" not in evidence_topics(p), (p.get("metadata") or {}).get("source_kind") != "catalogue_postgresql", -p["similarity"]))
        first = {}
        for p in ordered:
            for topic in evidence_topics(p) & topics:
                first.setdefault((p["document_id"], topic), p)
        unique = {p["chunk_id"]: p for p in first.values()}
        unique.update({p["chunk_id"]: p for p in ordered if p["chunk_id"] not in unique})
        return list(unique.values())[:top_k]
    # Curriculum rows cannot establish an unrelated attribute (schedule, modality, etc.).
    if not subject_list_question(request.message):
        passages = [p for p in passages if not is_curriculum_passage(p)]
        named = [p for p in named if not is_curriculum_passage(p)]
    if not named:
        return [p for p in passages if p["similarity"] >= threshold][:top_k]

    eligible = [
        passage for passage in named
        if passage["similarity"] >= threshold or passage_topic(passage) in topics
        or (explicit_attribute_question(request.message) and matches_explicit_attributes(request.message, passage["content"]) and safe_passage(passage))
    ]
    preferred = [p for p in eligible if passage_topic(p) in topics]
    if preferred:
        # Reserve one result for each relevant section of each explicitly named course.
        distinct = {}
        for passage in preferred:
            key = (passage["document_id"], passage_topic(passage))
            distinct.setdefault(key, passage)
        first = list(distinct.values())
        first_ids = {passage["chunk_id"] for passage in first}
        eligible = first + [p for p in eligible if p["chunk_id"] not in first_ids]
    return eligible[:top_k]


def has_requested_details(question: str, text: str) -> bool:
    if not matches_explicit_attributes(question, text):
        return False
    years = re.findall(r"\b20\d{2}\s*[-–/]\s*20\d{2}\b", question)
    words = normalized_words(text)
    if any(normalized_words(year) not in words for year in years):
        return False
    if re.search(r"\b(non confirme pour|non confirmee pour)\b", words) and years:
        return False
    if re.search(r"\b(non confirme|non confirmee)\b", words) and re.search(r":\s*non[ _]confirm", text, re.IGNORECASE):
        return False
    question_words = normalized_words(question)
    explicit_terms = {"toefl", "ielts", "absences", "bourse", "bourses"}
    if any(term in question_words.split() and term not in words.split() for term in explicit_terms):
        return False
    if re.search(r"\b(stages?|internships?)\b", question_words) and re.search(r"\b(duree|semaines|mois|duration|how long)\b", question_words):
        if not any(re.search(r"\b(stages?|internships?)\b", normalized_words(line)) and re.search(r"\b\d+\s*(jours?|semaines?|mois|ans|days?|weeks?|months?|years?)\b", normalized_words(line)) for line in re.split(r"[.!?;\n]", text)):
            return False
    if re.search(r"\b(prix|tarifs?|coûts?|montant|quels sont les frais)\b", question, re.IGNORECASE):
        return bool(re.search(
            r"\d[\d.,\s]*(?:TND|DT|DZD|EUR|USD|dinars?|euros?|€)(?!\w)",
            text,
            re.IGNORECASE,
        ))
    return True


def render_answer(request: ChatRequest, sources: list[Source], passages: list[dict], quote: str | None) -> str | None:
    """Focus supported list questions; retain original evidence in sources.

    A model-proposed quote is accepted only as a complete, exact line/sentence
    of a single selected passage and only for simple questions. Otherwise keep
    the full evidence. No free-form model text is returned as a fact.
    """
    question = normalized_words(request.message)
    if len(sources) == 1:
        source = sources[0]
        passage = next((p for p in passages if p["document_id"] == source.document_id
                        and p["version_id"] == source.version_id and p["chunk_index"] == source.chunk_index), None)
        if passage:
            raw = passage["content"]
            items = [m.group(1).strip() for line in raw.splitlines()
                     if (m := re.match(r"^\s*[-*]\s+(.+)$", line))]
            # Restricted to explicit lists of offered formations, not arbitrary bullet lists.
            catalogue = re.search(r"\bformations (?:enregistrees|proposees|offertes)\b", normalized_words(raw))
            school = normalized_words(source.establishment or "")
            school_mentioned = bool(school and f" {school} " in f" {question} ")
            # Do not assert availability for another institution or qualified questions.
            yes_no = re.fullmatch(r"(?:l |le |la )?([a-z0-9 ]+) propose t il une formation en (.+)", question)
            if catalogue and school_mentioned and yes_no and normalized_words(yes_no.group(1)) == school:
                item = next((item for item in items if normalized_words(item) == yes_no.group(2)), None)
                if item:
                    return f"Oui, l’{source.establishment} propose une formation en {item}. [1]"
                return None  # absence from a list is not proof of non-existence
            if catalogue and school_mentioned and re.fullmatch(r"quelles licences (?:sont proposees par|propose) (?:l )?" + re.escape(school), question):
                licences = [item for item in items if normalized_words(item).startswith("licence ")]
                if licences:
                    return "Licences mentionnées dans le document :\n" + "\n".join(f"- {item}" for item in licences) + " [1]"
            # A short exact line/sentence is safer than a free-form paraphrase.
            # Only narrow single-topic, non-tariff requests; preserve qualifiers otherwise.
            topics = requested_topics(request.message)
            if quote and len(topics) == 1 and topics <= {"language", "duration"} and not re.search(r"\b(prix|tarifs?|couts?|frais|montant|compar\w*)\b", question):
                candidate = " ".join(quote.split())
                lines = [" ".join(line.split()) for line in raw.splitlines() if line.strip() and not line.lstrip().startswith(("Section:", "#"))]
                # Require a complete original line, not an arbitrary substring.
                # When context contains negation/conditions, keep the full excerpt.
                if candidate in lines and has_requested_details(request.message, candidate) and not re.search(r"\b(non|pas|sauf|si|condition\w*|sous reserve|except\w*)\b", normalized_words(source.excerpt)):
                    topic = next(iter(topics))
                    if (topic == "language" and language_evidence(candidate)) or (topic != "language" and passage_topic({"content": candidate}) == topic):
                        return f"« {candidate} » [1]"
            if topics == {"language"}:
                lines = [" ".join(line.split()) for line in raw.splitlines() if line.strip() and not line.lstrip().startswith(("Section:", "#"))]
                proof_lines = [line for line in lines if language_evidence(line)]
                # Never cut qualifications; only shorten when the surrounding lines are clearly independent.
                qualifiers = r"\b(?:non|pas|sauf|si|condition\w*|sous reserve|except\w*|mais|however|selon|uniquement|only|pour certains|for some|semestre|annee|year|semester)\b"
                if len(proof_lines) == 1 and not any(re.search(qualifiers, normalized_words(line)) for line in lines if line != proof_lines[0]):
                    return f"« {proof_lines[0]} » [1]"
            # Preserve source wording and list layout instead of flattening bullets.
            if items:
                lines = [" ".join(line.split()) for line in raw.splitlines() if line.strip() and not line.lstrip().startswith(("Section:", "#"))]
                return "« " + "\n".join(lines) + " » [1]"
    return "\n\n".join(f"« {source.excerpt} » [{i}]" for i, source in enumerate(sources, 1))


async def answer_from_passages(
    request: ChatRequest, passages: list[dict], generate, model: str
) -> ChatResponse:
    def abstain():
        return ChatResponse(
            response=ABSTENTION, model=model, status="insufficient_evidence", sources=[]
        )

    if unsafe_text(request.message):
        return ChatResponse(response=REFUSAL, model=model, status="insufficient_evidence", sources=[])
    request = request.model_copy(update={"history": [m for m in request.history if not unsafe_text(m.content)]})
    passages = [p for p in passages if safe_passage(p)]
    if not passages:
        return abstain()

    from app.services.catalogue_rag import answer as catalogue_answer
    language = teaching_language_question(request.message)
    structured = None if language else catalogue_answer(request, passages, model)
    if structured is not None:
        return abstain() if unsafe_text(structured.response) or any(unsafe_text(s.excerpt) or unsafe_text(s.title) for s in structured.sources) else structured

    passages = explicit_document_scope(request.message, matching_school(request, passages))
    if not language and not subject_list_question(request.message):
        passages = [p for p in passages if not is_curriculum_passage(p)]
    topics = requested_topics(request.message)
    comparison = compares_programmes(request.message)
    named = named_passages(request, passages, comparison)
    passages = language_scope(request, passages, named) if language else (named or passages)
    if language and not comparison and len({p.get("establishment") for p in passages if p.get("establishment")}) > 1:
        return abstain()
    # Language plus an unrelated structured request must not silently answer one part.
    # Those facts retain their own authority; ask separate questions rather than substitute.
    if language and re.search(r"\b(?:tarifs?|frais|prix|couts?|tuition|fees?|payment|paiement|bourses?|scholarships?|logement|housing|stages?|internships?)\b", multilingual_words(request.message)):
        return ChatResponse(response="Pour vérifier chaque information auprès de la source adaptée, posez séparément la question sur la langue d’enseignement et l’autre information demandée.", model=model, status="insufficient_evidence", sources=[])

    excerpts = {}
    for passage in passages:
        lines = [
            " ".join(line.split()) for line in passage["content"].splitlines()
            if line.strip() and not line.lstrip().startswith(("Section:", "#"))
        ]
        # Keep the wording and qualifications together across line breaks.
        text = " ".join(lines)
        if language and not (evidence_topics(passage) & topics):
            continue
        # A labelled section for another subject is not evidence for an explicit topic.
        if not language and len(topics) == 1 and passage_topic(passage) and passage_topic(passage) not in topics and not re.search(r"\b(stages?|internships?)\b", normalized_words(request.message)):
            continue
        if text and len(text) <= 1800 and has_requested_details(request.message, text):
            excerpts[len(excerpts) + 1] = (passage, text)
    if not excerpts:
        return abstain()

    if language and comparison and len({p.get("formation_name") or p["document_name"] for p, _ in excerpts.values()}) < 2:
        return abstain()
    if language and (not any("language" in evidence_topics(p) for p, _ in excerpts.values()) or not topics <= set().union(*(evidence_topics(p) for p, _ in excerpts.values()))):
        return abstain()
    if language:
        # Prefer authoritative catalogue values when present; never silently pick one
        # of conflicting explicit claims for the same formation.
        grouped = {}
        for passage, _ in excerpts.values():
            key = (passage.get("establishment"), passage.get("formation_id") or passage.get("formation_name") or passage["document_id"])
            values = explicit_language_values(passage["content"])
            if values:
                grouped.setdefault(key, set()).add(frozenset(values))
        if any(len(values) > 1 for values in grouped.values()):
            return abstain()
        # A direct fact in the published catalogue takes precedence for ordinary
        # questions. An explicit request about a document must remain documentary.
        if topics == {"language"} and not comparison and not re.search(r"\b(?:selon (?:le|les) documents?|dans (?:le|les) documents?|according to the documents?)\b", multilingual_words(request.message)):
            db_only = {i: pair for i, pair in excerpts.items()
                       if (pair[0].get("metadata") or {}).get("source_kind") == "catalogue_postgresql"
                       and "language" in evidence_topics(pair[0])}
            if db_only:
                excerpts = db_only
                named = [p for p, _ in excerpts.values()]
    required_ids = []
    if named and topics:
        groups = {}
        for evidence_id, (passage, _) in excerpts.items():
            key = (passage["document_id"], passage_topic(passage))
            groups.setdefault(key, []).append(evidence_id)
        required_groups = [
            groups.get((document_id, topic), [])
            for document_id in dict.fromkeys(passage["document_id"] for passage in named)
            for topic, _, _ in TOPIC_FIELDS if topic in topics
        ]
        # A complete, unambiguous set of requested sections is safe to cite together.
        if len(required_groups) <= 5 and all(len(group) == 1 for group in required_groups):
            required_ids = [group[0] for group in required_groups]
            excerpts = {key: excerpts[key] for key in required_ids}

    payload = {
        "question": request.message,
        "rubriques_demandées": [field for name, _, field in TOPIC_FIELDS if name in topics],
        "historique": [
            {"role": message.role, "content": message.content[:500]}
            for message in request.history[-4:]
        ],
        "passages": [
            {
                "id": evidence_id,
                "titre": passage["document_name"],
                "etablissement": passage.get("establishment"),
                "texte": text,
            }
            for evidence_id, (passage, text) in excerpts.items()
        ],
    }
    schema = Evidence.model_json_schema()
    multiple = comparison or len(topics) > 1
    limit = min(5, len(excerpts)) if multiple else 1
    schema["properties"]["evidence_ids"]["maxItems"] = limit
    schema["properties"]["evidence_ids"]["items"]["enum"] = list(excerpts)
    schema["properties"]["evidence_ids"]["uniqueItems"] = True
    raw = await generate(
        [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
        ],
        output_schema=schema,
    )
    try:
        evidence = Evidence.model_validate_json(raw)
    except ValidationError:
        return abstain()

    sources = []
    seen_quotes = set()
    if (len(evidence.evidence_ids) > limit or len(set(evidence.evidence_ids)) != len(evidence.evidence_ids)
            or any(evidence_id not in excerpts for evidence_id in evidence.evidence_ids)):
        return abstain()
    if evidence.quote and unsafe_text(evidence.quote):
        return abstain()
    selected_ids = evidence.evidence_ids
    if selected_ids and required_ids:
        selected_ids = required_ids
    for evidence_id in selected_ids[:limit]:
        passage, text = excerpts[evidence_id]
        quote_key = (passage["document_id"], text)
        if quote_key in seen_quotes:
            continue
        seen_quotes.add(quote_key)
        metadata = passage.get("metadata")
        page = metadata.get("page") if isinstance(metadata, dict) else None
        sources.append(Source(
            document_id=passage["document_id"],
            version_id=passage["version_id"],
            document_version=passage["document_version"],
            chunk_index=passage["chunk_index"],
            title=passage["document_name"],
            page=page if type(page) is int and page > 0 else None,
            establishment=passage.get("establishment"),
            excerpt=text,
            score=passage["similarity"],
        ))

    if not sources:
        return abstain()
    if language:
        selected_passages = [excerpts[i][0] for i in selected_ids[:limit]]
        if not topics <= set().union(*(evidence_topics(p) for p in selected_passages)):
            return abstain()
        if comparison and named:
            # Each named formation/document must have explicit proof, not just one of them.
            for document_id in {p["document_id"] for p in named}:
                covered = set().union(*(evidence_topics(p) for p in selected_passages if p["document_id"] == document_id))
                if not topics <= covered:
                    return abstain()
    response = render_answer(request, sources, passages, evidence.quote)
    if response is None or unsafe_text(response):
        return abstain()
    return ChatResponse(
        response=response,
        model=model,
        status="answered",
        sources=sources,
    )
