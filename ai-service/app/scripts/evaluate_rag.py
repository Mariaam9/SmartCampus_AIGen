"""Evaluate the French corpus without publishing it or writing to the database."""

import argparse
import asyncio
import json
import re
from collections import defaultdict
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

import numpy as np

from app.core.config import settings
from app.schemas.chat import ChatMessage, ChatRequest
from app.services.document_chunking import chunk_document
from app.services.document_extraction import extract_document
from app.services.embedding_service import (
    generate_embeddings,
    generate_query_embeddings,
    get_embedding_model,
)
from app.services.llm_service import LLMConnectionError, LLMResponseError, LLMTimeoutError, llm_service
from app.services.rag_service import (
    NAMED_PASSAGE_MIN_SIMILARITY,
    RETRIEVAL_POOL_SIZE,
    answer_from_passages,
    normalized_words,
    rank_passages,
    search_query,
)


def read_corpus(archive: Path):
    with ZipFile(archive) as corpus:
        for entry in sorted(corpus.namelist()):
            path = PurePosixPath(entry)
            if len(path.parts) != 4 or path.parts[1] not in {"01_IIT", "02_ISB"}:
                continue
            if path.suffix != ".txt":
                continue
            text = corpus.read(entry).decode("utf-8-sig")
            body = text.partition("=== INFORMATIONS OFFICIELLES (synthèse) ===")[2]
            body, marker, _ = body.partition("=== ANALYSE D'ORIENTATION (non officielle) ===")
            if not marker or not body.strip():
                raise ValueError(f"Section officielle absente dans {path.name}")

            code, title = path.stem.split("_", 1)
            if not re.fullmatch(r"(?:IIT|ISB)-[A-Z]\d{2}", code) or re.search(r'[<>:"/\\|?*\x00-\x1f]', title):
                raise ValueError(f"Nom de fiche invalide : {path.name}")
            title = title.replace("_", " ")
            school = code.split("-")[0]
            lines = [
                line.strip() for line in body.splitlines()
                if line.strip() and not line.startswith("IDENTIFICATION")
            ]
            references = text.partition("=== SOURCES ET VALIDITE ===")[2].strip()
            yield code, title, school, lines, references


def markdown_fiche(title, school, lines, references):
    sections = []
    for line in lines:
        label, _, _ = line.partition(" : ")
        sections.append(f"## {school} — {title} — {label}\n\n{line}")
    sections.append(f"## {school} — {title} — Sources et validité\n\n{references}")
    return "\n\n".join(sections) + "\n"


def read_passages(archive: Path, grouped: bool):
    passages = []
    for document_id, (code, title, school, lines, references) in enumerate(read_corpus(archive), 1):
        filename = f"{code} {title}"
        if grouped:
            document = f"{school} — {title}\n" + "\n".join(lines) + "\n" + references
            filename += ".txt"
        else:
            document = markdown_fiche(title, school, lines, references)
            filename += ".md"
        extracted = extract_document(document.encode("utf-8"), filename, document_id, document_id)
        for chunk in chunk_document(extracted)["chunks"]:
            passages.append({
                "code": code,
                "chunk_id": len(passages) + 1,
                "document_id": document_id,
                "version_id": document_id,
                "document_version": 1,
                "chunk_index": chunk["chunk_index"],
                "document_name": f"{code} {title}",
                "establishment": school,
                "content": chunk["content"],
            })
    if not passages:
        raise ValueError("Aucune fiche IIT ou ISB trouvée dans l’archive.")
    return passages


def matches_excerpt(text, required):
    words = f" {normalized_words(text)} "
    return all(f" {normalized_words(term)} " in words for term in required)


def evidence_ranks(hits, expected):
    return [
        next((
            rank for rank, hit in enumerate(hits, start=1)
            if hit["code"] == item["document"] and matches_excerpt(hit["content"], item["contains"])
        ), 0)
        for item in expected
    ]


def read_cases(path):
    cases = json.loads(path.read_text(encoding="utf-8"))
    for case in cases:
        if "evidence" not in case:
            case["evidence"] = (
                [{"document": case["document"], "contains": case["expected"]}]
                if case["document"] else []
            )
    identifiers = [case["id"] for case in cases]
    if not cases or len(set(identifiers)) != len(cases):
        raise ValueError("Le jeu doit contenir des identifiants uniques.")
    return cases


async def evaluate(args):
    cases = read_cases(args.questions)
    passages = read_passages(args.archive, args.grouped)
    reference_passages = read_passages(args.archive, False) if args.grouped else passages
    for case in cases:
        if any(rank == 0 for rank in evidence_ranks(reference_passages, case["evidence"])):
            raise ValueError(f"Passage de référence introuvable pour {case['id']}")
    requests = [
        ChatRequest(
            conversation_id=1,
            message=case["question"],
            history=[ChatMessage(role="user", content=case["history"])]
            if "history" in case else [],
        )
        for case in cases
    ]
    vectors = np.asarray(generate_embeddings([p["content"] for p in passages]))
    queries = np.asarray(generate_query_embeddings([search_query(r) for r in requests]))
    get_embedding_model.cache_clear()
    scores = (queries @ vectors.T) / (
        np.linalg.norm(queries, axis=1)[:, None] * np.linalg.norm(vectors, axis=1)
    )
    results = []
    for case, request, row in zip(cases, requests, scores):
        candidates = [
            dict(passages[i], similarity=float(row[i]))
            for i in np.argsort(-row, kind="stable")[:RETRIEVAL_POOL_SIZE]
            if row[i] >= min(args.threshold, NAMED_PASSAGE_MIN_SIMILARITY)
        ]
        baseline = [passage for passage in candidates if passage["similarity"] >= args.threshold][:args.top_k]
        hits = rank_passages(request, candidates, args.top_k, args.threshold)
        expected = case["evidence"]
        ranks = evidence_ranks(hits, expected)
        record = {
            "id": case["id"],
            "category": case.get("category", "initial"),
            "difficulty": case.get("difficulty", "initial"),
            "answerable": bool(expected),
            "ranks": ranks,
            "baseline_ranks": evidence_ranks(baseline, expected),
            "retrieved": [f"{hit['code']}:{hit['similarity']:.3f}" for hit in hits],
        }

        if args.with_llm:
            try:
                result = await answer_from_passages(
                    request, hits, llm_service.generate_response, settings.OLLAMA_MODEL
                )
            except (LLMConnectionError, LLMResponseError, LLMTimeoutError) as exc:
                record.update(status="error", correct=False, error=str(exc))
            else:
                cited = [
                    {"code": source.title.split()[0], "content": source.excerpt}
                    for source in result.sources
                ]
                if expected:
                    is_correct = result.status == "answered" and all(evidence_ranks(cited, expected))
                    is_correct = is_correct and all(
                        any(evidence_ranks([source], expected)) for source in cited
                    )
                else:
                    is_correct = result.status == "insufficient_evidence" and not cited
                # Distinguish retrieved/cited evidence from the actual user-visible answer.
                # Lexical coverage is a reproducible proxy, not semantic faithfulness.
                answer_coverage = (all(matches_excerpt(result.response, item["contains"]) for item in expected)
                                   if expected else result.status == "insufficient_evidence" and not cited)
                record.update(status=result.status, correct=is_correct,
                              answer_text_coverage=answer_coverage, response=result.response,
                              sources=cited)

        results.append(record)
        print(json.dumps(record, ensure_ascii=False))

    groups = defaultdict(list)
    for result in results:
        groups[("category", result["category"])].append(result)
        groups[("difficulty", result["difficulty"])].append(result)
    print(json.dumps({
        "passages": len(passages),
        "top_k": args.top_k,
        "threshold": args.threshold,
        "summary": summarize(results, args.with_llm),
        "by_category": {name: summarize(group, args.with_llm)
                        for (kind, name), group in groups.items() if kind == "category"},
        "by_difficulty": {name: summarize(group, args.with_llm)
                          for (kind, name), group in groups.items() if kind == "difficulty"},
    }, ensure_ascii=False))


def summarize(results, with_llm):
    answerable = [result for result in results if result["answerable"]]
    unanswerable = [result for result in results if not result["answerable"]]
    all_ranks = [rank for result in answerable for rank in result["ranks"]]
    return {
        "questions": len(results),
        "answerable": len(answerable),
        "unanswerable": len(unanswerable),
        "complete_retrieval": sum(all(result["ranks"]) for result in answerable),
        "baseline_complete_retrieval": sum(all(result["baseline_ranks"]) for result in answerable),
        "evidence_found": sum(rank > 0 for rank in all_ranks),
        "evidence_expected": len(all_ranks),
        "baseline_evidence_found": sum(rank > 0 for result in answerable for rank in result["baseline_ranks"]),
        "mean_reciprocal_rank": round(sum(1 / rank for rank in all_ranks if rank) / len(all_ranks), 3)
        if all_ranks else None,
        "answers_correct": sum(result["correct"] for result in answerable) if with_llm else None,
        "answers_text_coverage": sum(bool(result.get("answer_text_coverage")) for result in answerable) if with_llm else None,
        "answers_citations_and_text_coverage": sum(result["correct"] and bool(result.get("answer_text_coverage")) for result in answerable) if with_llm else None,
        "abstentions_correct": sum(result["correct"] for result in unanswerable) if with_llm else None,
        "execution_errors": sum(result.get("status") == "error" for result in results) if with_llm else None,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--questions", type=Path,
                        default=Path(__file__).resolve().parents[2] / "tests/rag_questions_70.json")
    parser.add_argument("--grouped", action="store_true", help="Use plain text instead of Markdown sections.")
    parser.add_argument("--top-k", type=int, choices=range(1, 11), default=settings.RAG_TOP_K)
    parser.add_argument("--threshold", type=float, default=settings.RAG_MIN_SIMILARITY)
    parser.add_argument("--with-llm", action="store_true")
    parser.add_argument("--prepare-dir", type=Path, help="Export draft Markdown fiches for review.")
    args = parser.parse_args()
    if not 0 <= args.threshold <= 1:
        parser.error("--threshold doit être compris entre 0 et 1.")
    if args.prepare_dir:
        fiches = list(read_corpus(args.archive))
        if not fiches:
            parser.error("Aucune fiche IIT ou ISB trouvée dans l’archive.")
        args.prepare_dir.mkdir(parents=True, exist_ok=False)
        for code, title, school, lines, references in fiches:
            (args.prepare_dir / f"{code} {title}.md").write_text(
                markdown_fiche(title, school, lines, references), encoding="utf-8"
            )
        print(f"{len(fiches)} fiches à relire préparées dans {args.prepare_dir}")
    else:
        asyncio.run(evaluate(args))
