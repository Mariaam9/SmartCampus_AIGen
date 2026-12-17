"""Presentation after evidence validation. No new facts, citations or identifiers from the LLM.
Known scalar facts have deterministic multilingual templates; other facts retain their exact evidence.
The model may select a presentation variant, not write unchecked prose.
"""
import asyncio
import json
import re
from pathlib import Path
from app.services.guardrails import unsafe_text
from app.services.relevance import words, teaching_language_question
from app.schemas.chat import ChatRequest, ChatResponse

SYSTEM_PROMPT = (Path(__file__).resolve().parents[1] / 'prompts' / 'answer_generation_v1.txt').read_text(encoding='utf-8')


def locale(question: str) -> str:
    if re.search(r'[\u0600-\u06ff]', question):
        return 'ar'
    if re.search(r'\b(?:what|which|how|where|when|does|do|is|are|can|could|please|tell me|show me|and|the|teaching language)\b', words(question)):
        return 'en'
    return 'fr'


LANGUAGES = (
    ('francais francaise french الفرنسية', ('le français', 'French', 'الفرنسية')),
    ('anglais anglaise english الانجليزية الانكليزية', ('l’anglais', 'English', 'الإنجليزية')),
    ('arabe arabic العربية', ('l’arabe', 'Arabic', 'العربية')),
    ('allemand allemande german الالمانية', ('l’allemand', 'German', 'الألمانية')),
    ('espagnol espagnole spanish الاسبانية', ('l’espagnol', 'Spanish', 'الإسبانية')),
    ('italien italienne italian الايطالية', ('l’italien', 'Italian', 'الإيطالية')),
    ('chinois chinoise chinese الصينية', ('le chinois', 'Chinese', 'الصينية')),
    ('russe russian الروسية', ('le russe', 'Russian', 'الروسية')),
    ('portugais portugaise portuguese البرتغالية', ('le portugais', 'Portuguese', 'البرتغالية')),
    ('turc turque turkish التركية', ('le turc', 'Turkish', 'التركية')),
    ('japonais japonaise japanese اليابانية', ('le japonais', 'Japanese', 'اليابانية')),
)
# Templates are presentation rules, not a knowledge base. Values come only from source.excerpt.
FIELDS = {
    'reference documentaire': ('La référence documentaire est : {}.', 'The document reference is: {}.', 'المرجع الوثائقي هو: {}.'),
    'duree de formation': ('La durée indiquée est de {}.', 'The stated duration is {}.', 'المدة المذكورة هي: {}.'),
    'duree et organisation': ('La durée indiquée est de {}.', 'The stated duration is {}.', 'المدة المذكورة هي: {}.'),
    'date limite': ('La date limite indiquée est le {}.', 'The stated deadline is {}.', 'آخر أجل مذكور هو: {}.'),
}
ABSTENTIONS = {
    'en': 'The published catalogue and available documents do not confirm this information.',
    'ar': 'لا تؤكد بيانات الدليل المنشورة والوثائق المتاحة هذه المعلومة.',
}
PREFIXES = {'fr':'D’après les sources publiées :', 'en':'According to the published sources (original wording):', 'ar':'وفقًا للمصادر المنشورة (النص الأصلي):'}


def _natural_scalar(question: str, result: ChatResponse, lang: str) -> str | None:
    if len(result.sources) != 1:
        return None
    # Only an isolated, exact field value or statement may be paraphrased.
    # No dropping conditions, scope, negation, or sentences from the source.
    text = result.sources[0].excerpt.strip()
    if re.search(r'\b(?:sauf|except|unless|however|mais|non|pas|not|uniquement|only|principalement|mainly|condition\w*|selon|si)\b|إلا|غير|ليس', words(text)):
        return None
    pos = ('fr','en','ar').index(lang)
    label, sep, value = text.partition(':')
    key = words(label)
    val = value.strip().rstrip('.').strip()
    language_label = key in {'langue enseignement','langue d enseignement','langue de formation','langue des cours','language of instruction','teaching language','medium of instruction','لغة التدريس','لغة التعليم','لغة الدراسة'}
    if teaching_language_question(question) and language_label and sep:
        for aliases, translated in LANGUAGES:
            if words(val) not in aliases.split():
                continue
            answer = (f'La langue d’enseignement indiquée est {translated[pos]}.', f'The stated language of instruction is {translated[pos]}.', f'لغة التدريس المذكورة هي {translated[pos]}.')[pos]
            # Do not infer exclusivity from an unqualified language label.
            if re.search(r'\b(?:entierement|exclusivement|tous|entirely|exclusively|all)\b|بالكامل|جميع', words(question)):
                answer += (' Ce passage ne précise pas si cette langue est utilisée pour tous les cours.', ' This passage does not specify whether every course uses that language.', ' لا يوضح هذا المقطع ما إذا كانت هذه اللغة تُستخدم في جميع الدروس.')[pos]
            return answer + ' [1]'
    # For a technical reference followed by prose, retain the entire original qualification.
    if sep and key=='reference documentaire' and re.search(r'\b(?:reference|ref)\b|مرجع',words(question)):
        match=re.fullmatch(r'([A-Za-z0-9][A-Za-z0-9_-]{1,99})\.\s+(.+)', value.strip())
        if match:
            return FIELDS[key][pos].format(match.group(1))+' '+match.group(2)+' [1]'
    if sep and key in FIELDS and val and len(val)<=180 and not re.search(r'[.!?;\n]', val):
        # Only use an isolated field if the question asks for that field.
        q=words(question)
        if (key == 'reference documentaire' and re.search(r'\b(?:reference|ref)\b|مرجع',q)) or (key.startswith('duree') and re.search(r'\b(?:duree|duration|how long)\b|مدة',q)) or (key=='date limite' and re.search(r'\b(?:date limite|deadline)\b|آخر اجل|اخر اجل',q)):
            return FIELDS[key][pos].format(val)+' [1]'
    return None


async def compose_answer(request: ChatRequest, result: ChatResponse, generate) -> ChatResponse:
    lang=locale(request.message)
    if result.status!='answered' or not result.sources:
        # Only translate the exact known abstention, not permission/safety/error messages.
        if result.response == 'Les données publiées du catalogue et les documents disponibles ne permettent pas de confirmer cette information.':
            return result.model_copy(update={'response':ABSTENTIONS.get(lang,result.response)})
        return result
    direct=_natural_scalar(request.message,result,lang)
    if direct and not unsafe_text(direct):
        return result.model_copy(update={'response':direct})
    # Preserve the verified rendering, including lists and qualifications. Only a
    # localized frame may be added; the original evidence remains auditable.
    if lang=='fr' and not result.response.startswith('«'):
        return result
    framed=PREFIXES[lang]+'\n'+result.response
    # For generic cases ask the small LLM to choose between two already-grounded
    # presentations. No unconstrained answer text is accepted. Timeout is bounded.
    # Both variants retain every source/citation; non-French output keeps localized framing.
    variants={'source':framed}
    if lang=='fr':
        variants['verbatim']=result.response
    if len(variants)==1:
        return result.model_copy(update={'response':framed})
    schema={'type':'object','properties':{'variant':{'type':'string','enum':list(variants)}},'required':['variant'],'additionalProperties':False}
    payload={'question':request.message,'language':lang,'variants':variants}
    try:
        raw=await asyncio.wait_for(generate([{'role':'system','content':SYSTEM_PROMPT},{'role':'user','content':json.dumps(payload,ensure_ascii=False)}],output_schema=schema),timeout=6)
        data=json.loads(raw)
        if isinstance(data,dict) and set(data)=={'variant'} and isinstance(data['variant'],str) and data['variant'] in variants:
            chosen=variants[data['variant']]
            if not unsafe_text(chosen):
                return result.model_copy(update={'response':chosen})
    except Exception:
        pass  # Known grounded fallback; never substitute unvalidated generated text.
    return result.model_copy(update={'response':framed})
