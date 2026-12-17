import json
import unittest
from collections import Counter
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.schemas.chat import ChatRequest
from app.services.rag_service import rank_passages, requested_topics


class RagQuestionSetTests(unittest.TestCase):
    def test_distribution_and_evidence_requirements(self):
        path = Path(__file__).with_name("rag_questions_70.json")
        questions = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(len({case["id"] for case in questions}), 70)
        self.assertEqual(Counter(case["category"] for case in questions), {
            "factuelle": 18, "comprehension": 14, "multi_passages": 10,
            "formation": 10, "reglement": 8, "sans_reponse": 10,
        })
        self.assertEqual(Counter(case["difficulty"] for case in questions), {
            "facile": 28, "moyenne": 25, "difficile": 17,
        })
        for case in questions:
            if case["category"] == "sans_reponse":
                self.assertFalse(case["evidence"])
            elif case["category"] == "multi_passages":
                self.assertGreaterEqual(len(case["evidence"]), 2)
            else:
                self.assertEqual(len(case["evidence"]), 1)


class RagApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.request = {
            "conversation_id": 1,
            "message": "Et la langue d’enseignement ?",
            "history": [{"role": "user", "content": "Parlons du Génie Civil à l’IIT."}],
        }
        self.passage = {
            "chunk_id": 14,
            "document_id": 5,
            "version_id": 7,
            "document_version": 2,
            "chunk_index": 0,
            "document_name": "Génie Civil",
            "establishment": "IIT",
            "content": "Langue d’enseignement : Français.",
            "metadata": {"page": 2},
            "similarity": 0.9,
        }

    def test_answer_contains_only_validated_evidence(self):
        model = AsyncMock(return_value=json.dumps({
            "evidence_ids": [1]
        }))
        with patch("app.api.routes.generate_query_embedding", return_value=[1]) as embed, \
             patch("app.api.routes.search_similar_chunks", return_value=[self.passage]), \
             patch("app.api.routes.published_formation_identities", return_value=[(10,"Génie Civil","IIT")]), \
             patch("app.api.routes.llm_service.generate_response", model):
            response = self.client.post("/api/v1/chat", json=self.request)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "answered")
        self.assertEqual(body["sources"][0]["version_id"], 7)
        self.assertEqual(body["sources"][0]["page"], 2)
        self.assertIn("français", body["response"].casefold())
        self.assertIn("Génie Civil", embed.call_args.args[0])
        self.assertIn("historique", model.call_args.args[0][1]["content"])

    def test_abstains_without_retrieval(self):
        with patch("app.api.routes.retrieve_chat_passages", return_value=[]), \
             patch("app.api.routes.llm_service.generate_response", new_callable=AsyncMock) as model:
            response = self.client.post("/api/v1/chat", json=self.request)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "insufficient_evidence")
        self.assertEqual(response.json()["sources"], [])
        model.assert_not_awaited()

    def test_catalogue_duration_uses_scoped_published_evidence(self):
        request = dict(self.request, message="Quelle est la durée du Génie Civil à l’IIT ?", history=[])
        passage = dict(self.passage, content="Durée : 3 ans", metadata={
            "source_kind": "catalogue_postgresql",
            "catalogue_kind": "duration",
            "formation": "Génie Civil",
        })
        with patch("app.api.routes.generate_query_embedding", return_value=[1]), \
             patch("app.api.routes.search_similar_chunks", return_value=[passage]) as search, \
             patch("app.api.routes.llm_service.generate_response", new_callable=AsyncMock) as model:
            response = self.client.post("/api/v1/chat", json=request)
        self.assertEqual(response.status_code, 200)
        self.assertIn("3 ans", response.json()["response"])
        self.assertEqual(response.json()["sources"][0]["document_id"], passage["document_id"])
        self.assertEqual(search.call_count, 1)
        self.assertEqual(search.call_args.kwargs["catalogue_school"], "IIT")
        model.assert_not_awaited()

    def test_catalogue_query_falls_back_to_documentary_retrieval(self):
        request = dict(self.request, message="Quelle est la durée du Génie Civil à l’IIT ?", history=[])
        passage = dict(self.passage, content="DUREE ET ORGANISATION : 3 ans.")
        model = AsyncMock(return_value='{"evidence_ids":[1]}')
        with patch("app.api.routes.generate_query_embedding", return_value=[1]), \
             patch("app.api.routes.search_similar_chunks", side_effect=[[], [passage]]) as search, \
             patch("app.api.routes.llm_service.generate_response", model):
            response = self.client.post("/api/v1/chat", json=request)
        self.assertEqual(response.status_code, 200)
        self.assertIn("3 ans", response.json()["response"])
        self.assertEqual(search.call_count, 2)
        self.assertNotIn("catalogue_school", search.call_args.kwargs)
        model.assert_awaited_once()

    def test_tariff_requires_a_confirmed_amount_for_the_requested_year(self):
        request = dict(
            self.request, message="Quel est le prix exact en 2026-2027 ?", history=[]
        )
        passage = dict(self.passage, content="Année universitaire : non confirmé pour 2026-2027.")
        with patch("app.api.routes.retrieve_chat_passages", return_value=[passage]), \
             patch("app.api.routes.llm_service.generate_response", new_callable=AsyncMock) as model:
            response = self.client.post("/api/v1/chat", json=request)
        self.assertEqual(response.json()["status"], "insufficient_evidence")
        model.assert_not_awaited()

    def test_explicit_formation_excludes_other_formation(self):
        other = dict(
            self.passage, document_id=8, chunk_id=15,
            document_name="Génie Mécanique", content="Langue d’enseignement : Anglais.",
        )
        model = AsyncMock(return_value='{"evidence_ids":[1]}')
        with patch("app.api.routes.retrieve_chat_passages", return_value=[other, self.passage]), \
             patch("app.api.routes.llm_service.generate_response", model):
            response = self.client.post("/api/v1/chat", json=self.request)
        self.assertEqual(response.json()["sources"][0]["document_id"], 5)
        self.assertNotIn("Mécanique", model.call_args.args[0][1]["content"])

    def test_rank_prioritizes_complementary_sections_of_named_formation(self):
        request = ChatRequest(
            conversation_id=1,
            message="Quelle est la durée du Génie Civil et dans quelle langue y étudie-t-on ?",
        )
        passages = [
            dict(self.passage, chunk_id=1, content="MATIERES PRINCIPALES : Construction.", similarity=0.94),
            dict(self.passage, chunk_id=2, content="LANGUE_ENSEIGNEMENT : Français.", similarity=0.86),
            dict(self.passage, chunk_id=3, content="DUREE ET ORGANISATION : 2 ans.", similarity=0.84),
        ]
        ranked = rank_passages(request, passages, top_k=2, threshold=0.875)
        self.assertEqual([passage["chunk_id"] for passage in ranked], [2, 3])

    def test_objective_question_does_not_treat_en_matiere_as_course_content(self):
        topics = requested_topics("À quoi prépare le Génie Civil en matière d’infrastructures ?")
        self.assertEqual(topics, {"objectives"})

    def test_language_and_duration_do_not_request_course_content(self):
        topics = requested_topics("Compare la langue d’enseignement et la durée de ces formations.")
        self.assertEqual(topics, {"language", "duration"})

    def test_comparison_can_return_four_citations(self):
        request = dict(self.request, message="Compare le MBA et la Gestion.", history=[])
        passages = [
            dict(self.passage, chunk_id=1, document_id=1, document_name="MBA", content="Anglais."),
            dict(self.passage, chunk_id=2, document_id=1, document_name="MBA", content="2 ans."),
            dict(self.passage, chunk_id=3, document_id=2, document_name="Gestion", content="Français."),
            dict(self.passage, chunk_id=4, document_id=2, document_name="Gestion", content="3 ans."),
        ]
        model = AsyncMock(return_value='{"evidence_ids":[1,2,3,4]}')
        with patch("app.api.routes.retrieve_chat_passages", return_value=passages), \
             patch("app.api.routes.llm_service.generate_response", model):
            response = self.client.post("/api/v1/chat", json=request)
        self.assertEqual(len(response.json()["sources"]), 4)

    def test_multi_part_answer_keeps_all_explicit_sections(self):
        request = dict(
            self.request,
            message="Quelle est la durée de Business et dans quelle langue y étudie-t-on ?",
            history=[],
        )
        passages = [
            dict(self.passage, chunk_id=1, document_name="Business", content="LANGUE_ENSEIGNEMENT : Anglais."),
            dict(self.passage, chunk_id=2, document_name="Business", content="DUREE ET ORGANISATION : 3 ans."),
            dict(self.passage, chunk_id=3, document_name="Business", content="MATIERES PRINCIPALES : Économie."),
        ]
        model = AsyncMock(return_value='{"evidence_ids":[1]}')
        with patch("app.api.routes.retrieve_chat_passages", return_value=passages), \
             patch("app.api.routes.llm_service.generate_response", model):
            response = self.client.post("/api/v1/chat", json=request)
        body = response.json()
        self.assertEqual(len(body["sources"]), 2)
        self.assertIn("3 ans", body["response"])
        self.assertNotIn("Économie", model.call_args.args[0][1]["content"])

    def test_discards_invented_source_or_free_text(self):
        for output in ['{"evidence_ids":[15]}', 'La langue est l’anglais.']:
            with self.subTest(output=output):
                model = AsyncMock(return_value=output)
                with patch("app.api.routes.retrieve_chat_passages", return_value=[self.passage]), \
                     patch("app.api.routes.llm_service.generate_response", model):
                    response = self.client.post("/api/v1/chat", json=self.request)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["status"], "insufficient_evidence")
                self.assertEqual(response.json()["sources"], [])

    def test_infrastructure_failure_is_not_an_abstention(self):
        with patch("app.api.routes.retrieve_chat_passages", side_effect=RuntimeError), \
             self.assertLogs("app.api.routes", level="ERROR"):
            response = self.client.post("/api/v1/chat", json=self.request)
        self.assertEqual(response.status_code, 503)
