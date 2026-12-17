"""Conservative metadata-assisted retrieval of indexed public catalogue evidence.
No catalogue SQL answers or invented facts: only existing pgvector passages are cited.
The general documentary RAG remains unchanged for other questions.
"""
import re
import unicodedata
from app.services.relevance import teaching_language_question, subject_list_question, explicit_attribute_question


def norm(text):
    return ' '.join(re.findall(r'[a-z0-9]+', ''.join(c for c in unicodedata.normalize('NFKD',text.casefold()) if not unicodedata.combining(c))))


def hints(request):
    if teaching_language_question(request.message) or explicit_attribute_question(request.message): return None
    if re.search(r'(?:document|fiche|file)\s+[«"“]', request.message, re.I): return None
    q=norm(request.message)
    if re.search(r"\b(stages?|internships?)\b", q) and re.search(r"\b(duree|semaines|mois|duration|how long)\b", q): return None
    # Do not replace the documentary path for comparisons or multi-topic questions.
    if re.search(r'\b(compar\w*|difference\w*|versus|pourquoi|bourses?|reduction|remise|inscription|international|etranger)\b',q): return None
    if re.search(r'\b(et|ainsi que)\b',q) and re.search(r'\b(langues?|admission|prerequis|objectifs?|specialites?)\b',q): return None
    prior=next((m.content for m in reversed(request.history) if m.role=='user'),'')
    context=request.message
    if re.match(r'^(et\b|pour cette\b|pour ce\b|qu en est il)',q) and prior:
        context=prior+' '+request.message
    schools=set(norm(context).split()) & {'iit','isa','isb'}
    if len(schools)!=1: return None
    school=next(iter(schools)).upper()
    cq=norm(context)
    if re.search(r'\b(modalites? de paiement|echeances? de paiement|mensualites?)\b',q): kind='payment'
    elif re.search(r'\b(tarifs?|frais|prix|couts?|montant)\b',q): kind='tariff'
    elif re.search(r'\b(duree|dure|combien d annees)\b',q): kind='duration'
    elif subject_list_question(request.message): kind='subject_list'
    elif re.search(r'\b(formations?|licences?)\b',q) and re.search(r'\b(quelles?|liste|combien|disponibles|proposees)\b',q): kind='formations'
    elif context!=request.message and re.search(r'\b(tarifs?|frais|prix|couts?|montant)\b',cq): kind='tariff'
    else: return None
    words={'premiere':1,'premier':1,'deuxieme':2,'seconde':2,'troisieme':3,'quatrieme':4,'cinquieme':5,'sixieme':6}
    def year(text):
        match=re.search(r'\b('+'|'.join(words)+r'|[1-9](?:ere|eme|e)?) annee\b|\bannee ([1-9])\b',text)
        if not match:return None
        return int(match.group(2)) if match.group(2) else words.get(match.group(1),int(match.group(1)[0]) if match.group(1)[0].isdigit() else None)
    session=re.findall(r'\b20\d{2}\s*[-–/]\s*20\d{2}\b',context)
    return dict(kind=kind,school=school,year=year(q) or year(cq),session=norm(session[-1]) if session else None,question=q,context=cq)


def select(plan, passages):
    """Return None for unsupported/unmatched scope, [] for known missing evidence."""
    managed=[p for p in passages if (p.get('metadata') or {}).get('source_kind')=='catalogue_postgresql'
             and p.get('establishment')==plan['school']]
    if not managed:return None
    target=plan['kind']; q=plan['context']; context=' '+q+' '
    by_kind=lambda kind:[p for p in managed if p['metadata'].get('catalogue_kind')==kind]
    if target=='formations':
        # Only school-wide lists. Detailed formation questions must use the usual RAG.
        hits=by_kind('formations')
        if not hits:return None
        if re.search(r'\b(ingenieur|master|mastere|mba|msc|architecture|preparatoire)\b',plan['question']): return None
    elif target=='payment' and re.fullmatch(r'(?:quelles sont les |quelles |donne moi les |les )?modalites? de paiement (?:a |de |d |l |a l |de l )*'+plan['school'].lower(),plan['question']):
        hits=by_kind('school_payment')
        if not hits:return None
    else:
        candidates=by_kind(target)
        # Match exact official names first; allow an unambiguous shortened title.
        names={p['metadata'].get('formation') for p in managed if p['metadata'].get('formation')}
        full=[n for n in names if ' '+norm(n)+' ' in context]
        if full:
            longest=max(len(norm(n)) for n in full); chosen=[n for n in full if len(norm(n))==longest]
        else:
            chosen=[]
            for n in names:
                alias=re.sub(r'^(licence|mastere|master|cycle ingenieur) (en |in |de |d )?', '',norm(n))
                if len(alias)>=6 and ' '+alias+' ' in context:chosen.append(n)
        if len(chosen)!=1:return None
        hits=[p for p in candidates if p['metadata'].get('formation')==chosen[0]]
        if target in ('tariff','subject_list'):
            year=plan['year']
            if year is not None: hits=[p for p in hits if p['metadata'].get('year')==year]
            elif target=='tariff':
                # Ambiguous year is not a precise tariff answer.
                if len({p['metadata'].get('year') for p in hits})>1:return []
            if target=='tariff':
                if re.search(r'\b(tnd|dinars?|dt|euros?|eur|usd|dollars?)\b',plan['question']):
                    requested=set(plan['question'].split()) & {'tnd','dinars','dinar','dt','euros','euro','eur','usd','dollars','dollar'}
                    groups=[({'tnd','dinars','dinar','dt'},'tnd'),({'euros','euro','eur'},'eur'),({'usd','dollars','dollar'},'usd')]
                    currencies={currency for aliases,currency in groups if requested & aliases}
                    hits=[p for p in hits if currencies & set(norm(p['metadata'].get('tariff_label','')).split())]
                if plan['session']:hits=[p for p in hits if plan['session'] in norm(p['metadata'].get('tariff_label',''))]
                if re.search(r'\b(annuel|annuelle|par an|par annee)\b',plan['question']):hits=[p for p in hits if re.search(r'\b(an|annuel|annuelle)\b',norm(p['metadata'].get('tariff_label',''))) and not re.search(r'\bmois\b',norm(p['metadata'].get('tariff_label','')))]
                if re.search(r'\b(mensuel|mensuelle|par mois)\b',plan['question']):hits=[p for p in hits if 'mois' in norm(p['metadata'].get('tariff_label','')).split()]
                if len({tuple(p['metadata'].get('catalogue_refs',{}).get('tarifs',[])) for p in hits})>1:return []
        if not hits:return []
    # Do not claim a complete list if not all fragments of the original section were retrieved.
    groups={}
    for p in hits:
        md=p['metadata'];groups.setdefault((p['document_id'],md.get('section_index')),[]).append(p)
    if any(len({p['chunk_index'] for p in group})!=group[0]['metadata'].get('section_parts',1) for group in groups.values()):return []
    if len(hits)>5:return []
    return sorted(hits,key=lambda p:(p['document_id'],p['chunk_index']))


def answer(request, passages, model):
    from app.schemas.chat import ChatResponse,Source
    plan=hints(request)
    if not plan:return None
    chosen=select(plan,passages)
    if chosen is None:return None
    if not chosen:return ChatResponse(response='Les données publiées du catalogue ne permettent pas de confirmer cette information.',model=model,status='insufficient_evidence',sources=[])
    sources=[]; lines=[]
    for p in chosen:
        text='\n'.join(line.removeprefix('Section: ') for line in p['content'].splitlines() if line.strip())
        if plan['kind']=='formations' and re.search(r'\blicences?\b',plan['question']):
            items=[line for line in text.splitlines() if line.startswith('- ') and norm(line[2:]).startswith('licence ')]
            if not items:return None
            rendered=(f'{len(items)} licences publiées :' if 'combien' in plan['question'].split() and len(chosen)==1 else 'Licences publiées :')+'\n'+'\n'.join(items)
        elif plan['kind']=='formations' and 'combien' in plan['question'].split() and len(chosen)==1:
            rendered=f"{sum(line.startswith('- ') for line in text.splitlines())} formations publiées.\n{text}"
        else:rendered=text
        sources.append(Source(document_id=p['document_id'],version_id=p['version_id'],document_version=p['document_version'],chunk_index=p['chunk_index'],title=p['document_name'],page=None,establishment=p['establishment'],excerpt=text,score=p['similarity']))
        lines.append(f'{rendered} [{len(sources)}]')
    return ChatResponse(response='\n\n'.join(lines),model=model,status='answered',sources=sources)
