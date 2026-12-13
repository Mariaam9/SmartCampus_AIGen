"""Evaluate the real FastAPI /search and /chat on the current PostgreSQL index.
No business writes. Expected facts are frozen for the reference catalogue 2026-12-12.
Raw retrieval and user-visible answer coverage are reported separately; not semantic faithfulness.
"""
import argparse
import json
import re
import time
import unicodedata
import urllib.request
from pathlib import Path

CASES=[
 ('IIT-01','Combien de formations sont disponibles à l’IIT ?','IIT',['13 formations'],[],None),
 ('IIT-02','Quelles licences propose l’IIT ?','IIT',['licence','big data','génie logiciel'],[],None),
 ('IIT-03','Combien d’années dure Génie Informatique à l’IIT ?','IIT',['3 ans'],['6 ans'],None),
 ('IIT-04','Quel est le tarif mensuel en TND de première année Génie Informatique IIT ?','IIT',['778','TND','indicatif'],[],None),
 ('IIT-05','Quel est le tarif annuel de première année Génie Informatique IIT ?','IIT',[],[],None),
 ('ISA-01','Combien d’années dure Architecture à l’ISA ?','ISA',['6 ans'],[],None),
 ('ISA-02','Quelles sont les matières de première année Architecture ISA ?','ISA',["Atelier d'architecture 1",'Dessin Technique'],[],None),
 ('ISA-03','Quelles sont les matières de sixième année Architecture ISA ?','ISA',[],[],None),
 ('ISB-01','Combien de formations sont disponibles à l’ISB ?','ISB',['18 formations'],[],None),
 ('ISB-02','Quels sont les frais de première année Business Administration ISB 2026-2027 ?','ISB',['10712','devise à confirmer'],['11248'],None),
 ('ISB-03','Et en deuxième année ?','ISB',['11248','devise à confirmer'],['10712'],'Quels sont les frais de première année Business Administration ISB 2026-2027 ?'),
 ('ISB-04','Quel est le tarif de troisième année Business Administration ISB 2026-2027 ?','ISB',['11809','devise à confirmer'],[],None),
 ('ISB-05','Quelles sont les modalités de paiement à l’ISB ?','ISB',['800','5 %','4 échéances','25 %'],[],None),
 ('ISB-06','Quel est le tarif de première année Business Administration ISB 2030-2031 ?','ISB',[],[],None),
 ('ISB-07','Quel tarif en EUR de première année Business Administration ISB 2026-2027 ?','ISB',[],[],None),
]


def norm(t):return ' '.join(re.findall(r'[a-z0-9]+',''.join(c for c in unicodedata.normalize('NFKD',t.casefold()) if not unicodedata.combining(c))))
def has(t,terms):return all(norm(term) in norm(t) for term in terms)
def post(base,path,body,timeout):
    req=urllib.request.Request(base+path,data=json.dumps(body,ensure_ascii=False).encode(),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=timeout) as response:return json.load(response)


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--base',default='http://localhost:8000/api/v1');p.add_argument('--output',type=Path,default=Path('benchmark_catalogue_rag.json'));p.add_argument('--strict',action='store_true');p.add_argument('--timeout',type=int,default=330);a=p.parse_args()
    result=[]
    for identifier,q,school,expected,forbidden,previous in CASES:
        row={'id':identifier,'question':q,'school':school,'expected':expected,'answerable':bool(expected)};start=time.monotonic()
        try:
            query=q if not previous else previous+' '+q
            raw=post(a.base,'/search',{'query':query,'top_k':10},a.timeout).get('results',[])
            # At least one relevant indexed passage by institution and expected fact(s).
            # Counts/formatting may be rendered from a list; use school list metadata for those.
            facts=[x for x in expected if not re.search(r'\bformations?\b',x)]
            relevant=[i for i,x in enumerate(raw,1) if x.get('establishment')==school and (x.get('metadata') or {}).get('source_kind')=='catalogue_postgresql' and (has(x['content'],facts[:1]) if facts else (x.get('metadata') or {}).get('catalogue_kind')=='formations')] if expected else []
            row['raw_hit_at_10']=bool(relevant) if expected else None;row['raw_first_rank']=relevant[0] if relevant else None
            history=[{'role':'user','content':previous}] if previous else []
            answer=post(a.base,'/chat',{'conversation_id':1,'message':q,'history':history},a.timeout)
            sources=answer.get('sources',[]);text=answer['response']
            # For counts, the answer derives the count from the cited list, not a literal number in it.
            evidence_terms=[x for x in expected if not re.search(r'\bformations?\b',x)]
            joined=' '.join(x.get('excerpt','') for x in sources)
            source_ok=bool(sources) and all(x.get('establishment')==school for x in sources) and has(joined,evidence_terms)
            if expected and not evidence_terms:
                n=int(expected[0].split()[0]);source_ok=source_ok and sum(line.startswith('- ') for x in sources for line in x['excerpt'].splitlines())==n
            row.update(status=answer['status'],response=text,sources=sources,source_coverage=source_ok if expected else not sources,
                       text_coverage=has(text,expected) and not any(norm(x) in norm(text) for x in forbidden) if expected else answer['status']=='insufficient_evidence')
            row['correct']=bool(answer['status']=='answered' and row['source_coverage'] and row['text_coverage']) if expected else answer['status']=='insufficient_evidence' and not sources
        except Exception as exc:row.update(status='error',correct=False,error=str(exc))
        row['seconds']=round(time.monotonic()-start,3);result.append(row)
        print(identifier, 'OK' if row['correct'] else 'A VERIFIER',row['status'],flush=True)
    pos=[r for r in result if r['answerable']];neg=[r for r in result if not r['answerable']];summary=dict(questions=len(result),correct=sum(r['correct'] for r in result),answerable_correct=sum(r['correct'] for r in pos),answerable_total=len(pos),abstentions_correct=sum(r['correct'] for r in neg),abstentions_total=len(neg),raw_hit_at_10=sum(bool(r.get('raw_hit_at_10')) for r in pos)/len(pos),raw_mrr_at_10=sum(1/r['raw_first_rank'] for r in pos if r.get('raw_first_rank'))/len(pos),execution_errors=sum(r['status']=='error' for r in result))
    a.output.write_text(json.dumps({'summary':summary,'cases':result},ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(summary,ensure_ascii=False,indent=2));print('Rapport :',a.output)
    if a.strict and summary['correct']!=len(result):raise SystemExit(1)

if __name__=='__main__':main()
