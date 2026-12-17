import unittest
from unittest.mock import AsyncMock
from app.schemas.chat import ChatRequest, ChatResponse, Source
from app.services.rag_service import answer_from_passages, rank_passages
from app.services.answer_generation import compose_answer
from app.services.relevance import teaching_language_question
from app.services.catalogue_rag import hints

def req(q):return ChatRequest(conversation_id=1,message=q)
def passage(content,**kw):return dict(dict(chunk_id=1,document_id=1,version_id=1,document_version=1,chunk_index=0,document_name='Génie Civil',formation_id=3,formation_name='Génie Civil',establishment='IIT',content=content,similarity=.95,metadata={}),**kw)
def result(text):return ChatResponse(response=f'« {text} » [1]',status='answered',model='fake',sources=[Source(document_id=1,version_id=1,document_version=1,chunk_index=0,title='Génie Civil',excerpt=text,score=.95)])
class FinalTests(unittest.IsolatedAsyncioTestCase):
    async def test_wrong_premise_and_multilingual(self):
        for q,expected in [('Est-ce que les cours de génie civil à l’IIT sont entièrement dispensés en allemand ?', 'le français'), ('What is the language of instruction for Civil Engineering at IIT?', 'French'), ('ما هي لغة التدريس في اختصاص الهندسة المدنية في IIT؟','الفرنسية'),('هل تدرس الهندسة المدنية بالألمانية في IIT؟','الفرنسية')]:
            self.assertTrue(teaching_language_question(q),q);self.assertIsNone(hints(req(q)))
            g=AsyncMock(return_value='{"evidence_ids":[1]}')
            r=await answer_from_passages(req(q),[passage('LANGUE_ENSEIGNEMENT : Français.')],g,'fake')
            self.assertEqual(r.status,'answered',q)
            out=await compose_answer(req(q),r,g);self.assertIn(expected,out.response);self.assertEqual(out.sources,r.sources);self.assertTrue(out.response.endswith('[1]'))
    async def test_no_curriculum_for_nonlist(self):
        q=req('Quels sont les horaires des cours de Génie Civil à IIT ?')
        p=passage('MATIERES PRINCIPALES :\n- Béton armé',metadata={'catalogue_kind':'subject_list'})
        self.assertIsNone(hints(q));self.assertEqual(rank_passages(q,[p],5,.8),[])
        g=AsyncMock();r=await answer_from_passages(q,[p],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_no_evidence_for_wrong_premise(self):
        q=req('Les cours du Génie Civil sont-ils en allemand ?');g=AsyncMock()
        r=await answer_from_passages(q,[passage('MATIERES PRINCIPALES : DELF')],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_qualifiers_preserved_and_invalid_model_output(self):
        r=result('Langue enseignement : Français. Sauf pour certains modules.')
        out=await compose_answer(req('Quelle est la langue de formation ?'),r,AsyncMock(return_value='{"variant":"invented","response":"Allemand"}'))
        self.assertIn('Sauf',out.response);self.assertNotIn('Allemand',out.response);self.assertEqual(out.sources,r.sources)
    async def test_reference_general_and_no_llm_extra(self):
        g=AsyncMock();r=result('REFERENCE_DOCUMENTAIRE : SC-GC-TEST-V2.')
        out=await compose_answer(req('Quelle est la référence documentaire ?'),r,g);self.assertEqual(out.response,'La référence documentaire est : SC-GC-TEST-V2. [1]');g.assert_not_awaited()
    async def test_generic_localized_quote(self):
        r=result('Le dossier doit être signé par le responsable.');out=await compose_answer(req('What is the admission requirement?'),r,AsyncMock());self.assertIn('According to',out.response);self.assertIn(r.response,out.response)
    async def test_conflicting_other_language(self):
        q=req('Quelle est la langue d’enseignement du Génie Civil à IIT ?');g=AsyncMock()
        r=await answer_from_passages(q,[passage('Langue de formation : Français.'),passage('Langue de formation : Allemand.',chunk_id=2,document_id=2)],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_explicit_document_title_does_not_substitute(self):
        q=req('Quelle est la référence documentaire du document «Fiche introuvable» du Génie Civil à IIT ?')
        p=passage('REFERENCE_DOCUMENTAIRE : AUTRE.',document_name='Autre fiche')
        self.assertEqual(rank_passages(q,[p],5,.8),[])
        g=AsyncMock();r=await answer_from_passages(q,[p],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
    async def test_reference_keeps_remaining_sentence(self):
        r=result('REFERENCE_DOCUMENTAIRE : SC-GC-TEST-V2. Cette référence est exclusivement destinée à la validation technique.')
        out=await compose_answer(req('Quelle est la référence documentaire ?'),r,AsyncMock(return_value='{"variant":"source"}'))
        self.assertIn('SC-GC-TEST-V2',out.response);self.assertIn('exclusivement',out.response)
    async def test_named_lexical_reference_below_dense_threshold(self):
        q=req('Quelle est la référence documentaire du document «Fiche de recette» du Génie Civil à IIT ?')
        p=passage('REFERENCE_DOCUMENTAIRE : SC-TEST-V2.',document_name='Fiche de recette',similarity=.65)
        self.assertEqual(rank_passages(q,[p],5,.875),[p])
        r=await answer_from_passages(q,[p],AsyncMock(return_value='{"evidence_ids":[1]}'),'fake')
        self.assertEqual(r.status,'answered')
    async def test_negative_delivery_is_not_positive_proof(self):
        q=req('Quelle est la langue d’enseignement du Génie Civil à IIT ?');g=AsyncMock()
        r=await answer_from_passages(q,[passage('Les cours ne sont pas dispensés en anglais.')],g,'fake');self.assertEqual(r.status,'insufficient_evidence');g.assert_not_awaited()
