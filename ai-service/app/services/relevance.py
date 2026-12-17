"""Conservative topic/grounding checks, independent of model-selected IDs.
These rules are deliberately precision-first, not a semantic entailment model.
"""
import re
import unicodedata


def words(value: str) -> str:
    plain = ''.join(c for c in unicodedata.normalize('NFKD', value.casefold())
                    if not unicodedata.combining(c))
    return ' '.join(re.findall(r'[^\W_]+', plain, re.UNICODE))


def teaching_language_question(message: str) -> bool:
    q = words(message)
    if re.search(r'\b(?:langues? (?:d enseignement|des cours|de formation|d instruction)|dans quelle langue|en quelle langue|language of (?:instruction|teaching)|teaching language|medium of instruction|instruction language|what language|which language)\b', q) or re.search(r'لغة (?:التدريس|التعليم|الدراسة)|بأي لغة|باي لغة|بأي لغه|باي لغه', q):
        return True
    if re.search(r'\b(?:conditions?|prerequis|requirements?|niveau|certifications?|tests?)\b', q) and re.search(r'\b(?:langues?|delf|ielts|toefl)\b', q):
        return False
    if re.search(r'\b(?:dispens\w*|enseign\w*|assur\w*|taught|delivered|conducted|instruction)\b.{0,100}\b(?:en|in)\b', q) and re.search(LANG, q):
        return True
    if re.search(r'(?:الدروس|المحاضرات|الدراسة|التدريس|تدرس|يدرس).{0,100}(?:بالالمانية|بالاسبانية|بالايطالية|بالصينية|بالروسية|بالبرتغالية|بالتركية|باليابانية)', q):
        return True
    return bool(re.search(r'\b(?:quelle est la langue|quelles sont les langues|quelle langue|langue du|langue de la|langue de l|(?:et|and) (?:la |the )?langue(?: de| d)?|langue de genie|langue a l|langue utilisee|bilingue|anglophone|francophone|taught in|courses? in (?:french|english|arabic)|(?:cours|enseignements?|formation|cursus|etudes?|etudier|genie|enseigne\w*|dispense\w*)\b.{0,100}\ben (?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone)|(?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone) ou (?:en )?(?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone))\b', q) or re.search(r'(?:الدروس|المحاضرات|الدراسة|التدريس|تدرس|يدرس).{0,70}(?:بالفرنسية|بالانجليزية|بالانكليزية|بالعربية)', q))


LANG = r'(?:francais|francaise|anglais|anglaise|arabe|french|english|arabic|allemand|allemande|german|espagnol|espagnole|spanish|italien|italienne|italian|chinois|chinoise|chinese|mandarin|russe|russian|portugais|portugaise|portuguese|turc|turque|turkish|japonais|japonaise|japanese|الالمانية|الاسبانية|الايطالية|الصينية|الروسية|البرتغالية|التركية|اليابانية|بالالمانية|بالاسبانية|بالايطالية|بالصينية|بالروسية|بالبرتغالية|بالتركية|باليابانية|bilingue|bilingual|francophone|anglophone|الفرنسية|الانجليزية|الانكليزية|العربية|بالفرنسية|بالانجليزية|بالانكليزية|بالعربية)'


def language_evidence(text: str) -> bool:
    """A language name must be explicitly linked to instruction, not certification."""
    for line in text.splitlines():
        q = words(line)
        if not q or "?" in line or "؟" in line or re.search(r'\b(?:non confirm\w*|non precis\w*|non renseign\w*|non indiqu\w*|a confirmer|a verifier|inconnu\w*|not specified|not confirmed|to be confirmed|unknown)\b|غير محدد|غير معروف', q):
            continue
        # A negated delivery statement is not an affirmative language value.
        if re.search(r'\b(?:ne|n)\b.{0,60}\b(?:pas|jamais|plus)\b.{0,50}\b(?:dispens\w*|enseign\w*|assur\w*|en)\b|\bnot (?:taught|delivered|conducted)\b', q):
            continue
        if re.search(r'\b(?:langues? (?:d )?enseignement|langue des cours|langue de formation|language of instruction|medium of instruction|teaching language)\s*[:=-]\s*', unicodedata.normalize('NFKD', line.casefold()).replace('_', ' ').replace('’', ' ').replace("'", ' ')) and re.search(r'\b'+LANG+r'\b', q):
            # A label saying only "certification DELF/IELTS" is not a language claim.
            value = re.split(r'[:=]', line, maxsplit=1)[-1]
            if re.match(r'^(?:certifications?|preparation|niveau|test|delf|ielts|toefl|non|pas|not|no)\b', words(value)) or re.search(r'\b(?:ou|or)\b', words(value)):
                continue
            return True
        if re.search(r'\b(?:cours|enseignements?|formation|cursus|programme|modules?|classes|courses?|program\w*|instruction)\b.{0,100}\b(?:dispens\w*|enseign\w*|assur\w*|deroul\w*|taught|delivered|conducted|provided)\s+(?:principalement |exclusivement |majoritairement |mainly |primarily |entierement |entirely )?(?:en|in)\s+'+LANG+r'\b', q):
            return True
        if re.search(r'\b(?:la langue (?:d )?enseignement|la langue des cours|langue de formation|the (?:medium|language) of instruction)\s+(?:est|is)\s+(?:(?:le|l|la|the) )?'+LANG+r'\b', q):
            return True
        if re.search(r'(?:لغة (?:التدريس|التعليم|الدراسة)|(?:الدروس|المحاضرات|الدراسة|التدريس|تدرس|يدرس).{0,50}(?:تقدم|تدرس|تتم|بال))', q) and re.search(LANG, q):
            return True
    return False


def formation_aliases(title: str) -> set[str]:
    value = words(title)
    value = re.sub(r'^[a-z]{3} [a-z]\d+ ', '', value)
    aliases = {value, re.sub(r'^(?:cycle ingenieur|ingenieur|licence(?: nationale)?|mastere?|bachelor) (?:en |in |de |d )?', '', value)}
    translations = {
        'genie civil': ('civil engineering', 'الهندسة المدنية', 'هندسة مدنية'),
        'genie informatique': ('computer engineering', 'هندسة الاعلامية', 'هندسة الحاسوب'),
        'genie mecanique': ('mechanical engineering', 'الهندسة الميكانيكية'),
        'genie industriel': ('industrial engineering', 'الهندسة الصناعية'),
        'genie des procedes': ('process engineering', 'هندسة العمليات'),
    }
    for original, variants in translations.items():
        if original in aliases:
            aliases.update(variants)
    return {a for a in aliases if a}


def explicit_language_values(text: str) -> set[str]:
    """Normalized language labels, only on lines that qualify as evidence."""
    result = set()
    for line in text.splitlines():
        if not language_evidence(line):
            continue
        q = words(line)
        for name, pattern in (("fr", r"\b(?:francais|francaise|french|francophone)\b|الفرنسية"),
                              ("en", r"\b(?:anglais|anglaise|english|anglophone)\b|الانجليزية|الانكليزية"),
                              ("ar", r"\b(?:arabe|arabic)\b|العربية"),
                              ("de", r"\b(?:allemand|allemande|german)\b|الالمانية"),
                              ("es", r"\b(?:espagnol|espagnole|spanish)\b|الاسبانية"),
                              ("it", r"\b(?:italien|italienne|italian)\b|الايطالية"),
                              ("zh", r"\b(?:chinois|chinoise|chinese|mandarin)\b|الصينية"),
                              ("ru", r"\b(?:russe|russian)\b|الروسية"),
                              ("pt", r"\b(?:portugais|portugaise|portuguese)\b|البرتغالية"),
                              ("tr", r"\b(?:turc|turque|turkish)\b|التركية"),
                              ("ja", r"\b(?:japonais|japonaise|japanese)\b|اليابانية")):
            if re.search(pattern, q): result.add(name)
    return result


def subject_list_question(message: str) -> bool:
    q = words(message)
    if teaching_language_question(message):
        return bool(re.search(r"\b(?:et|and) (?:les |the )?(?:matieres|modules|subjects)\b", q))
    if re.search(r"\b(?:horaires?|emploi du temps|obligatoires?|facultatifs?|distance|presentiel|dispens\w*|assiduite|absences?|difficiles?|evaluation|examens?|comment|pourquoi|quand|where|when|how|mandatory|optional|schedule|attendance|online|assessment|exams?)\b|متى|كيف|اجباري|الحضور|توقيت", q):
        return False
    return bool(re.search(r"\b(?:quels?|quelles?|liste|lister|cite|enumer\w*|affiche|what|which|list|show)\b.{0,45}\b(?:matieres?|modules?|subjects?|courses?|cours|enseignements?)\b|^(?:les )?(?:matieres?|modules?|subjects?|courses?|cours|enseignements?)\b|(?:ما هي|ماهي|قائمة|شنو|اشنو).{0,35}(?:المواد|مواد|المقررات)", q))

# A small extensible catalogue of explicit attributes. These cues are only a
# precision gate, not a complete semantic entailment classifier.
ATTRIBUTE_EVIDENCE = (
    (r"\b(?:horaires?|emploi du temps|schedule|timetable)\b|جدول|توقيت", r"\b(?:horaires?|emploi du temps|schedule|timetable|heures?)\b|جدول|توقيت"),
    (r"\b(?:assiduite|absences?|attendance)\b|الحضور|الغياب", r"\b(?:assiduite|absences?|attendance|presence)\b|الحضور|الغياب"),
    (r"\b(?:reference documentaire|document reference)\b|المرجع الوثائقي", r"\b(?:reference documentaire|document reference)\b|المرجع الوثائقي"),
    (r"\b(?:obligatoires?|facultatifs?|mandatory|optional)\b|اجباري|اختياري", r"\b(?:obligatoires?|facultatifs?|mandatory|optional|required)\b|اجباري|اختياري"),
    (r"\b(?:en ligne|a distance|presentiel|online|remote|face to face)\b|عن بعد|حضوري", r"\b(?:en ligne|a distance|presentiel|online|remote|face to face|hybride|hybrid)\b|عن بعد|حضوري"),
)

def explicit_attribute_question(question: str) -> bool:
    return any(re.search(pattern, words(question)) for pattern, _ in ATTRIBUTE_EVIDENCE)


def matches_explicit_attributes(question: str, text: str) -> bool:
    q, t = words(question), words(text)
    return all(not re.search(pattern, q) or re.search(evidence, t) for pattern, evidence in ATTRIBUTE_EVIDENCE)
