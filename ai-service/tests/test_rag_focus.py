import unittest
from unittest.mock import AsyncMock
from app.schemas.chat import ChatRequest
from app.services.rag_service import answer_from_passages

class FocusTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.passage = dict(chunk_id=1, document_id=2, version_id=2, document_version=1,
                            chunk_index=1, document_name='SmartCampus_Test_RAG_IIT', establishment='IIT', similarity=.96,
                            content="## Formations proposées par l'IIT\nLes formations enregistrées dans le catalogue IIT sont :\n- Génie Civil\n- Génie Informatique\n- Licence en Big Data\n- Licence en Cybersécurité")
    async def answer(self, question, passage=None, output='{"evidence_ids":[1]}'):
        return await answer_from_passages(ChatRequest(conversation_id=1,message=question), [passage or self.passage], AsyncMock(return_value=output), 'qwen3:1.7b')
    async def test_focused_existence(self):
        result = await self.answer("L'IIT propose-t-il une formation en Génie Informatique ?")
        self.assertEqual(result.response, 'Oui, l’IIT propose une formation en Génie Informatique. [1]')
        self.assertIn('Génie Civil', result.sources[0].excerpt)
        self.assertEqual(result.sources[0].document_id, 2)
    async def test_licences_only(self):
        result=await self.answer("Quelles licences sont proposées par l'IIT ?")
        self.assertIn('Licence en Big Data', result.response)
        self.assertNotIn('Génie Civil', result.response)
    async def test_wrong_school_never_affirmed(self):
        result=await self.answer("L'ISA propose-t-il une formation en Génie Informatique ?")
        self.assertEqual(result.status, 'insufficient_evidence')
    async def test_unlisted_never_affirmed(self):
        result=await self.answer("L'IIT propose-t-il une formation en Médecine ?")
        self.assertEqual(result.status, 'insufficient_evidence')
    async def test_full_list_retains_line_breaks(self):
        result=await self.answer('Quelles sont les formations proposées par IIT ?')
        self.assertIn('\n- Génie Civil',result.response)
    async def test_invented_quote_not_used(self):
        passage=dict(self.passage, document_name='Génie Civil', content='Langue enseignement : Français.')
        result=await self.answer('Quelle est la langue du Génie Civil ?', passage, '{"evidence_ids":[1],"quote":"Anglais"}')
        self.assertIn('Français',result.response)
        self.assertNotIn('Anglais',result.response)
    async def test_no_tariff_abstains(self):
        result=await self.answer('Quel est le prix exact des études à IIT ?')
        self.assertEqual(result.status,'insufficient_evidence')
        self.assertEqual(result.sources,[])
    async def test_invalid_ids_abstain(self):
        result=await self.answer('Quelles formations ?', output='{"evidence_ids":[99]}')
        self.assertEqual(result.status,'insufficient_evidence')
    async def test_quote_cannot_cut_conditions(self):
        passage=dict(self.passage, document_name='Génie Civil', content='Langue enseignement : Français.\nSauf pour les cours de langues.')
        result=await self.answer('Quelle est la langue du Génie Civil ?', passage, '{"evidence_ids":[1],"quote":"Langue enseignement : Français."}')
        self.assertIn('Sauf',result.response)
