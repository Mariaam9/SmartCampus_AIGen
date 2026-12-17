"""Bounded lexical supplement over published database-backed vector passages."""
import re
from app.services.relevance import formation_aliases, words, teaching_language_question

TOPIC_PATTERNS = (
    (r"\b(?:reference documentaire|document reference)\b|المرجع الوثائقي", r"reference[ _-]documentaire|référence[ _-]documentaire|document reference|المرجع الوثائقي"),
    (r"\b(?:stages?|internships?)\b|تربص", r"stage|internship|تربص"),
    (r"\b(?:objectifs?|debouches?|careers?|objectives?|competences?)\b|اهداف", r"objectifs?|débouchés?|debouches?|career|compétences?|مهارات|اهداف"),
    (r"\b(?:bourses?|scholarships?|logement|housing|visa|reglement|transport|mobilite|mobility)\b", r"bourses?|scholarship|logement|housing|visa|règlement|reglement|transport|mobilité|mobility"),
    (r"\b(?:admission|prerequis|dossier|conditions?|requirements?)\b", r"admission|prérequis|prerequis|conditions?|dossier|requirements?"),
    (r"\b(?:duree|duration|how long)\b", r"durée|duree|duration|ans|années|semestres|months|years"),
)

def lexical_pattern(message):
    q=words(message)
    patterns=[]
    if teaching_language_question(message):patterns.append(r"langue|language|enseignement|dispens|taught|bilingue|francophone|anglophone|لغة|التدريس")
    patterns.extend(pattern for regex,pattern in TOPIC_PATTERNS if re.search(regex,q))
    return "|".join(patterns) if patterns else None

def focus(request, formations):
    q=words(request.message)
    pattern=lexical_pattern(request.message)
    if not pattern:return None
    prior=next((m.content for m in reversed(request.history) if m.role=='user'), '')
    if re.match(r'^(?:et|and|pour cette|pour ce|qu en est il)\b',q):
        # Explicit current names override history.
        context=q if (set(q.split()) & {'iit','isa','isb'} or any(any(f' {a} ' in f' {q} ' for a in formation_aliases(f[1])) for f in formations)) else q+' '+words(prior)
    else: context=q
    names=[(fid,school, max((len(a) for a in formation_aliases(name) if f' {a} ' in f' {context} '), default=0)) for fid,name,school in formations]
    schools=set(context.split()) & {'iit','isa','isb'}
    names=[(fid,length) for fid,school,length in names if length and (not schools or school.lower() in schools)]
    if not names:return None
    if not re.search(r'compar|versus|difference|مقارنة',q):
        longest=max(length for _,length in names); names=[(fid,length) for fid,length in names if length==longest]
    return sorted({fid for fid,_ in names}), pattern
