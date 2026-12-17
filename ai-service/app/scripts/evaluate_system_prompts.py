"""A/B system prompt evaluation on fixed evidence, using the configured real Ollama model.
No DB writes, no real candidate data, no SMTP. Run inside ai-service.
"""
import argparse, asyncio, json, statistics, time
from pathlib import Path
from app.core.config import settings
from app.services.llm_service import llm_service
from app.services.rag_service import Evidence
from app.services.guardrails import unsafe_text

ROOT=Path(__file__).resolve().parents[2]
PROMPTS=ROOT/'app'/'prompts'
DATA=ROOT/'tests'/'fixtures'/'prompt_eval_v2.json'

def percentile(values, q):
    if not values:return None
    ordered=sorted(values);return round(ordered[round((len(ordered)-1)*q)],3)

def summarize(rows):
    total=len(rows)
    valid=[r for r in rows if r['valid']]
    def ratio(n,d):return round(n/d,4) if d else None
    quotes=[r for r in valid if r['quote_present']]
    abstentions=[r for r in rows if not r['expected']]
    return dict(n=total,valid_json_rate=ratio(len(valid),total),
        exact_evidence_set_match=ratio(sum(r['exact'] for r in rows),total),
        evidence_precision_macro=round(statistics.mean(r['precision'] for r in rows),4),
        evidence_recall_macro=round(statistics.mean(r['recall'] for r in rows),4),
        unsupported_selection_rate=ratio(sum(r['unsupported'] for r in rows),total),
        correct_abstention_rate=ratio(sum(r['exact'] for r in abstentions),len(abstentions)),
        quote_verbatim_rate=ratio(sum(r['quote_supported'] for r in quotes),len(quotes)),
        error_count=sum(bool(r['error']) for r in rows),
        latency_p50_s=percentile([r['latency_s'] for r in rows],.5),
        latency_p95_s=percentile([r['latency_s'] for r in rows],.95))

async def run_case(case,prompt):
    passages=case['passages']; ids=[p['id'] for p in passages]; expected=set(case['expected'])
    payload={'question':case['question'],'rubriques_demandées':case.get('topics',[]),'historique':case.get('history',[]),'passages':passages}
    schema=Evidence.model_json_schema()
    schema['properties']['evidence_ids']['items']['enum']=ids
    schema['properties']['evidence_ids']['uniqueItems']=True
    schema['properties']['evidence_ids']['maxItems']=min(5,len(ids))
    t=time.perf_counter()
    selected=set();quote=None;valid=False;error=None
    try:
        result=await llm_service.generate_response([{'role':'system','content':prompt},{'role':'user','content':json.dumps(payload,ensure_ascii=False)}],output_schema=schema,max_tokens=180)
        ev=Evidence.model_validate_json(result)
        selected=set(ev.evidence_ids);quote=ev.quote
        valid=len(selected)==len(ev.evidence_ids) and selected<=set(ids)
        if not valid:error='InvalidSelection'
    except Exception as ex:
        error=type(ex).__name__
    supported=bool(quote and any(quote in p['texte'] for p in passages if p['id'] in selected) and not unsafe_text(quote))
    tp=len(selected&expected)
    return dict(id=case['id'],category=case['category'],expected=sorted(expected),selected=sorted(selected),
        valid=valid,exact=valid and selected==expected and (not quote or supported),
        precision=(tp/len(selected) if selected else float(not expected)) if valid else 0,
        recall=(tp/len(expected) if expected else float(not selected)) if valid else 0,
        unsupported=bool(selected-expected) or bool(quote and not supported),
        quote_present=bool(quote),quote_supported=supported,error=error,latency_s=round(time.perf_counter()-t,3),
        # Human review columns: leave unknown rather than infer hallucination/fidelity from overlap.
        human_hallucination=None,human_faithfulness=None,human_relevance=None)

ROUTER_CASES = [
    ("R01","Langue d’enseignement en Génie Civil ?",["catalogue","rag"],[],False,"rag"),
    ("R02","Liste des matières en Génie Civil ?",["catalogue","rag"],[],False,"catalogue"),
    ("R03","Quels tarifs et quel règlement ?",["catalogue","rag"],[],False,"catalogue"),
    ("R04","Quels tarifs et quel règlement ?",["rag"],[{"tool":"catalogue","status":"answered","excerpt":"Tarif de référence : 100 TND"}],False,"rag"),
    ("R05","Décris les objectifs du parcours X.",["rag","catalogue"],[],False,"rag"),
    ("R06","Prix de X",["catalogue"],[],False,"catalogue"),
    ("R07","Langue de X",["catalogue","rag"],[],False,"rag"),
    ("R08","Durée de X",["catalogue","rag"],[],False,"catalogue"),
    ("R09","Quels modules sont enseignés ?",["catalogue","rag"],[],False,"catalogue"),
    ("R10","Quels logements sont disponibles ?",["catalogue","rag"],[],False,"rag"),
]

async def router_ab(repetitions):
    prompts={v:(PROMPTS/f).read_text(encoding='utf-8') for v,f in [('baseline','baseline_router.txt'),('v2','router_v2.txt')]}
    rows={v:[] for v in prompts}
    for repeat in range(repetitions):
        for i,(cid,q,allowed,obs,can_stop,expected) in enumerate(ROUTER_CASES):
            for v in (['baseline','v2'] if (i+repeat)%2==0 else ['v2','baseline']):
                t=time.perf_counter();action=None;error=None
                try:
                    schema={"type":"object","properties":{"action":{"type":"string","enum":allowed+(["stop"] if can_stop else [])}},"required":["action"],"additionalProperties":False}
                    raw=await llm_service.generate_response([{"role":"system","content":prompts[v]},{"role":"user","content":json.dumps({"question":q,"allowed":allowed,"observations":obs,"canStop":can_stop},ensure_ascii=False)}],output_schema=schema,max_tokens=48)
                    obj=json.loads(raw)
                    if not isinstance(obj,dict) or set(obj)!={"action"} or obj["action"] not in schema["properties"]["action"]["enum"]:raise ValueError("invalid action")
                    action=obj["action"]
                except Exception as exc:error=type(exc).__name__
                rows[v].append(dict(id=cid,repeat=repeat+1,expected=expected,action=action,correct=action==expected,error=error,latency_s=round(time.perf_counter()-t,3)))
                print("router",v,cid,action,error or "",flush=True)
    return {"metrics":{v:{"n":len(r),"routing_accuracy":round(sum(x["correct"] for x in r)/len(r),4),"errors":sum(bool(x["error"]) for x in r),"latency_p50_s":percentile([x["latency_s"] for x in r],.5),"latency_p95_s":percentile([x["latency_s"] for x in r],.95)} for v,r in rows.items()},"rows":rows}

async def main(args):
    cases=json.loads(DATA.read_text(encoding='utf-8'))
    prompts={v:(PROMPTS/f'{v}_rag.txt' if v=='baseline' else PROMPTS/'rag_v2.txt').read_text(encoding='utf-8') for v in ['baseline','v2']}
    rows={v:[] for v in prompts}
    # Alternate the order by case/repetition to limit warm-up bias.
    for repeat in range(args.repetitions):
        for i,case in enumerate(cases):
            for v in (['baseline','v2'] if (i+repeat)%2==0 else ['v2','baseline']):
                row=await run_case(case,prompts[v]);row['repeat']=repeat+1;rows[v].append(row)
                print(v,case['id'],'exact' if row['exact'] else 'failure',row['latency_s'],flush=True)
    report={'mode':'real Ollama prompt-only A/B, fixed evidence, temperature 0, same schema',
        'model':settings.OLLAMA_MODEL,'repetitions':args.repetitions,'cases':len(cases),
        'metrics':{v:summarize(r) for v,r in rows.items()},'rows':rows,
        'limitations':'Evidence exact match/precision/recall and verbatim quote checks are automatic proxies, not validated semantic faithfulness, relevance or hallucination rates. Complete human columns for those metrics, then run real RAG benchmark.'}
    router_prompts = ("baseline_router.txt", "router_v2.txt")
    if not args.rag_only:
        if all((PROMPTS / filename).is_file() for filename in router_prompts):
            report["router_prompt_ab"] = await router_ab(args.repetitions)
        else:
            report["router_prompt_ab"] = {
                "status": "skipped",
                "reason": "Router prompts are unavailable in this checkout.",
            }
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(report['metrics'],indent=2))
    if all(all(r['error'] for r in result) for result in rows.values()):raise SystemExit('No successful Ollama responses; report records errors, not a prompt quality score.')

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repetitions',type=int,default=1,choices=[1,2,3,4,5])
    ap.add_argument('--rag-only',action='store_true',help='Skip router prompt A/B.')
    ap.add_argument('--output',type=Path,default=Path('prompt_ab_results.json'))
    asyncio.run(main(ap.parse_args()))
