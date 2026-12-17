import unittest
from unittest.mock import AsyncMock
from app.schemas.chat import ChatRequest
from app.services.rag_service import answer_from_passages, rank_passages, requested_topics
from app.services.catalogue_rag import hints
from app.services.relevance import teaching_language_question

QUESTION = "Quelle est la langue d’enseignement du cycle ingénieur en génie civil à l’IIT de Sfax ?"

class RelevanceTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.base = dict(chunk_id=1, document_id=2, version_id=3, document_version=1, chunk_index=0,
                         document_name='Génie Civil', formation_name='Génie Civil', establishment='IIT', similarity=.92)
    def p(self, content, **kw):
        return dict(self.base, content=content, **kw) if not set(kw)&set(self.base) else {**self.base, 'content':content, **kw}
    async def run_case(self, passages, question=QUESTION, raw='{"evidence_ids":[1]}', history=None):
        generate = AsyncMock(return_value=raw)
        response=await answer_from_passages(ChatRequest(conversation_id=1, message=question, history=history or []), passages, generate, 'qwen3:1.7b')
        return response,generate
    async def test_reproduction_curriculum_delf_ielts(self):
        r,g=await self.run_case([self.p('MATIERES PRINCIPALES :\n- Préparation à la certification DELF I\n- Préparation à la certification IELTS I\n- Béton armé')])
        self.assertEqual(r.status,'insufficient_evidence'); self.assertEqual(r.sources,[]); g.assert_not_awaited()
    async def test_explicit_proof_and_wrong_section(self):
        r,g=await self.run_case([self.p('MATIERES PRINCIPALES : DELF et IELTS'),self.p('Langue d’enseignement : Français.',chunk_id=2,chunk_index=1)])
        self.assertEqual(r.status,'answered');self.assertIn('Français',r.response);self.assertNotIn('DELF',g.await_args.args[0][1]['content'])
    async def test_missing_language_value(self):
        for text in ['Langue d’enseignement : non confirmée pour le moment.', 'Langue d’enseignement : préparation au DELF en français.', 'Cours de français et anglais.', 'Langue d’enseignement : non précisée (français ou anglais).']:
            with self.subTest(text=text):
                r,g=await self.run_case([self.p(text)]);self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_wrong_formation_even_same_school(self):
        r,g=await self.run_case([self.p('Langue d’enseignement : Anglais.',formation_name='Génie Mécanique',document_name='Génie Mécanique')]);self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_wrong_school_even_same_formation(self):
        r,g=await self.run_case([self.p('Langue d’enseignement : Anglais.',establishment='ISA')]);self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_followup_scope(self):
        r,g=await self.run_case([self.p('Langue enseignement : Français.',establishment='ISA'),self.p('Langue enseignement : Français.')],question='Et la langue d’enseignement ?',history=[{'role':'user','content':'Parlons du Génie Civil à IIT.'}]);self.assertEqual(r.status,'answered');self.assertEqual(r.sources[0].establishment,'IIT')
    async def test_french_english_arabic(self):
        for q in ['Les cours de génie civil sont-ils en français ou en anglais ?', 'What is the teaching language of Civil Engineering at IIT?', 'ما هي لغة التدريس في الهندسة المدنية في IIT؟']:
            with self.subTest(q=q):
                self.assertTrue(teaching_language_question(q));self.assertIn('language',requested_topics(q));self.assertIsNone(hints(ChatRequest(conversation_id=1,message=q)))
                r,_=await self.run_case([self.p('Langue enseignement : Français.')],question=q);self.assertEqual(r.status,'answered')
    async def test_free_prose_explicit_language(self):
        for text in ['Les cours sont dispensés en français.', 'Courses are taught in English.', 'لغة التدريس هي الفرنسية.']:
            r,_=await self.run_case([self.p(text)]);self.assertEqual(r.status,'answered',text)
    async def test_no_silent_partial_language_and_duration(self):
        r,g=await self.run_case([self.p('Langue enseignement : Français.')],question='Quelle est la langue et la durée du Génie Civil à IIT ?');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_complete_language_and_duration(self):
        r,_=await self.run_case([self.p('LANGUE_ENSEIGNEMENT : Français.'),self.p('DUREE ET ORGANISATION : 3 ans.',chunk_id=2,chunk_index=1)],question='Quelle est la langue et la durée du Génie Civil à IIT ?');self.assertEqual(r.status,'answered');self.assertEqual(len(r.sources),2)
    async def test_language_and_tariff_not_silently_substituted(self):
        r,g=await self.run_case([self.p('Langue enseignement : Français.')],question='Quelle est la langue d’enseignement et quels sont les frais du Génie Civil IIT ?');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_ranking_filters_wrong_topic(self):
        req=ChatRequest(conversation_id=1,message=QUESTION)
        ranked=rank_passages(req,[self.p('MATIERES PRINCIPALES : DELF',similarity=.99),self.p('Langue enseignement : Français.',chunk_id=2,similarity=.85)],1,.9)
        self.assertEqual([p['chunk_id'] for p in ranked],[2])
    async def test_preserves_qualifier(self):
        r,_=await self.run_case([self.p('Langue enseignement : Français.\nSauf pour les cours de langues.')]);self.assertIn('Sauf',r.response)
    async def test_stage_duration_not_degree_duration(self):
        r,g=await self.run_case([self.p('DUREE ET ORGANISATION : 3 ans.')],question='Quelle est la durée du stage du Génie Civil à IIT ?');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_new_formation_does_not_inherit_old_formation(self):
        r,g=await self.run_case([self.p('Langue enseignement : Français.')],question='Et la langue de Génie Mécanique ?',history=[{'role':'user','content':'Parlons du Génie Civil à IIT.'}]);self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_no_silent_partial_language_and_subjects(self):
        r,g=await self.run_case([self.p('Langue enseignement : Français.')],question='Quelle est la langue d’enseignement et les matières du Génie Civil IIT ?');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()

    async def test_exact_local_question(self):
        q="quelle est la langue d'enseignement en Génie Civil?"
        self.assertTrue(teaching_language_question(q))
        r,g=await self.run_case([self.p('MATIERES PRINCIPALES : DELF, IELTS, Béton armé')],question=q)
        self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
        r,g=await self.run_case([self.p('Les cours sont dispensés en français.')],question=q)
        self.assertEqual(r.status,'answered');self.assertIn('français',r.response)
        self.assertEqual(g.await_args.args[0][0]['role'],'system')
        self.assertIn('hors sujet',g.await_args.args[0][0]['content'])
