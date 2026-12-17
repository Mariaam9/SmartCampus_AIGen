import unittest
from decimal import Decimal
from app.services.catalogue_indexer import build_snapshots, make_chunks, unchanged
from app.services.catalogue_rag import hints, select, answer
from app.schemas.chat import ChatRequest, ChatMessage


def snapshots(amount=10712):
    return build_snapshots(
        [{'id':1,'code':'ISB','nom':'Business school','description':None},{'id':2,'code':'ISA','nom':'Architecture','description':None}],
        [{'id':10,'school_id':1,'nom':'Licence in Business Administration','niveau':'Licence','duree':'3 ans'},
         {'id':20,'school_id':2,'nom':'Architecture','niveau':'Architecture','duree':'6 ans'}],
        [{'id':2,'formation_id':20,'nom':'Architecture'}],
        [{'id':3,'specialite_id':2,'nom':'Architecture 1','annee':1}],
        [{'id':4,'programme_id':3,'code':'A1','nom':'Dessin','credits':None,'semestre':1}],[],[],
        [{'id':5,'formation_id':10,'libelle':'Scolarité ISB 2026-2027 — année 1 (TTC/an)','montant':Decimal(amount),'modalitesPaiement':'Devise et articulation exacte à confirmer.'},
         {'id':6,'formation_id':10,'libelle':'Scolarité ISB 2026-2027 — année 2 (TTC/an)','montant':Decimal(11248),'modalitesPaiement':'Devise et articulation exacte à confirmer.'}])


def passages():
    out=[]
    for i,s in enumerate(snapshots(),1):
        for c in make_chunks(s,i,i)['chunks']:
            out.append(dict(document_id=i,version_id=i,document_version=1,chunk_id=len(out)+1,chunk_index=c['chunk_index'],document_name=s.title,content=c['content'],metadata=c['metadata'],establishment=s.sections[0]['provenance']['school'],similarity=.9))
    return out


def request(q,history=None):return ChatRequest(conversation_id=1,message=q,history=[ChatMessage(role='user',content=history)] if history else [])

class IndexTests(unittest.TestCase):
    def test_stable_digest(self):self.assertEqual([x.digest for x in snapshots()],[x.digest for x in snapshots()])
    def test_changed_tariff_only_changes_formation(self):
        a={x.key:x.digest for x in snapshots()};b={x.key:x.digest for x in snapshots(10713)}
        self.assertEqual([k for k in a if a[k]!=b[k]],['formation:10'])
    def test_provenance_and_missing_values(self):
        p=next(p for p in passages() if p['metadata']['catalogue_kind']=='subjects')
        self.assertEqual(p['metadata']['catalogue_refs']['matieres'],[4]);self.assertNotIn('Crédits :',p['content'])
        self.assertEqual(p['metadata']['year'],1)
    def test_index_is_contiguous(self):
        for i,s in enumerate(snapshots(),1):
            chunks=make_chunks(s,i,i)['chunks'];self.assertEqual([c['chunk_index'] for c in chunks],list(range(len(chunks))))
    def test_unchanged_requires_valid_vectors(self):
        s=snapshots()[0];r=dict(hash=s.digest,status='ACTIF',publication='PUBLIE',processing='TERMINE',vectors=2,chunks=2)
        self.assertTrue(unchanged(r,s));self.assertFalse(unchanged(dict(r,vectors=1),s));self.assertFalse(unchanged(dict(r,publication='ARCHIVE'),s))
    def test_tariff_no_currency_invented(self):
        r=answer(request('Quels sont les frais de première année de Business Administration ISB 2026-2027 ?'),passages(),'qwen3:1.7b')
        self.assertIn('10712',r.response);self.assertIn('Devise à confirmer',r.response);self.assertNotIn('11248',r.response)
    def test_followup_year(self):
        r=answer(request('Et en deuxième année ?','Quels sont les frais de première année de Business Administration ISB 2026-2027 ?'),passages(),'qwen3:1.7b')
        self.assertIn('11248',r.response);self.assertNotIn('10712',r.response)
    def test_missing_year_abstention(self):
        r=answer(request('Matières de sixième année Architecture ISA ?'),passages(),'qwen3:1.7b')
        self.assertEqual(r.status,'insufficient_evidence');self.assertEqual(r.sources,[])
    def test_duration(self):
        r=answer(request('Combien d’années dure Architecture à ISA ?'),passages(),'qwen3:1.7b');self.assertIn('6 ans',r.response)
    def test_list_scope(self):
        r=answer(request('Quelles sont les formations disponibles à ISB ?'),passages(),'qwen3:1.7b');self.assertIn('Business Administration',r.response);self.assertNotIn('Architecture',r.response)
    def test_unknown_session_abstain(self):
        r=answer(request('Quel est le tarif de première année Business Administration ISB 2030-2031 ?'),passages(),'qwen3:1.7b');self.assertEqual(r.status,'insufficient_evidence')
    def test_partial_section_abstain(self):
        p=passages();idx=next(i for i,x in enumerate(p) if x['metadata']['catalogue_kind']=='formations' and x['establishment']=='ISB');p[idx]['metadata']['section_parts']=2
        self.assertEqual(answer(request('Quelles formations disponibles à ISB ?'),p,'qwen3:1.7b').status,'insufficient_evidence')
    def test_documentary_unchanged(self):self.assertIsNone(hints(request('Quelle langue d’enseignement à IIT ?')))
    def test_currency_not_confirmed(self):
        r=answer(request('Quel tarif en EUR de première année Business Administration ISB 2026-2027 ?'),passages(),'qwen3:1.7b');self.assertEqual(r.status,'insufficient_evidence')
