# SmartCampus — données à vérifier auprès de l'administration

## Finances
- ISB : grille des 18 formations, catégories nationales/internationales, droits et modalités de paiement.
- IIT/ISA : année de validité des tarifs, nombre de mensualités, dates des échéances, renouvellement des droits d'inscription, arrondis, conditions exactes de la remise et de la majoration. Les équivalents trimestriels et semestriels sont calculés, non contractuels.
- ISA : maintien de l'exception A4–A6 et confirmation de la grille annuelle. Tarif historique 3300 EUR conservé archivé sur une base existante.

## Plans d'études
- IIT : plans semestriels complets des cinq licences autres que GLSI, cycle préparatoire MP1/MP2, mastère Industrie 4.0. Les listes de modules fournies sont identifiées comme telles et restent à confirmer par une source officielle.
- Génie civil : crédits par matière, correspondance des codes GC3 103-1 à 103-7 et choix des options. Le code GC2 112 apparaît dans des contextes différents : identifiants internes distincts, code du PDF conservé dans la description.
- Génie mécanique : les sommes transcrites ne sont pas uniformément égales à 30 (S3 = 28, S4 = 31 hors variantes, S5 = 25 hors options). Confirmer ces valeurs avec le plan de promotion ; aucun crédit ajusté pour forcer un total. Version applicable S4 (ancien/nouveau programme), règles de choix des options S5 ; ne pas sommer toutes les alternatives.
- Génie des procédés : sommes relevées S1 = 31, S2 = 29, S3 = 29, S4 = 31 ; vérifier auprès de la direction des études. Les crédits ne sont pas ajustés arbitrairement.
- IIT : coefficients, descriptifs complets des matières, volumes horaires et année d'application des plans fournis. Le texte du PDF GLSI a été contrôlé ; captures visuelles des pages 2–3 indisponibles. Les plans doivent être revérifiés par la direction des études avant usage contractuel.
- ISA : plans détaillés des six années, semestres, crédits et coefficients.
- ISB : plans non couverts dans couverture.csv ; crédits et coefficients individuels ; S6 LBI incomplet (la page annonce un nombre de cours différent de sa liste), S5 Marketing LNG dupliqué sur le site, parcours Comptabilité LNG et correspondance Supply Chain Management/Logistique et production à vérifier. Pas de crédits inventés ni de semestre extrapolé.
- ISB : liste exacte des formations ouvertes à la prochaine rentrée, notamment anciens mastères. Les libellés historiques sont conservés.

## Admission
Conditions spécifiques par filière, dates de candidature, pièces exigées et admission directe en année supérieure : compléter les données encore génériques. Les critères d'admission officiels ne sont pas le futur workflow agentique SmartCampus. Aucune tâche SA-68 implémentée.

## Sources et portée
- Plans ingénieurs : cinq PDF fournis par Mariem (sources/). Ils ont été transcrits et les pages officielles accessibles ont servi de contrôle complémentaire. Validité pour la prochaine promotion à vérifier.
- GLSI : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf
- Prépa : https://iit.tn/prepa/
- ISA : https://iit.tn/architecture-2/
- Règles financières : https://iit.tn/test/procedure-et-frais-dinscription/
- ISB : https://isb.tn/program-lba/ ; https://isb.tn/business-intelligence/ ; https://isb.tn/lng/ ; https://isb.tn/program-mpc/
- Bourses, mobilité, services NAU : reportés volontairement.
- 20 matières historiques non reliées : conservées dans la base existante, non reproduites dans le catalogue de référence, pas de suppression. Les API publiques filtrent les matières par relation avec une formation publiée.


## Complément du 12/12/2026 — ISA et ISB

- ISA : années 1 à 5, 85 modules, options comprises ; année 6 non documentée. Les cellules #REF!, crédits et périodes absents ne sont pas inventés. Les modules annuels ont semestre NULL ; les options sont décrites, sans contrainte métier nouvelle. Les totaux de 5e année nécessitent vérification.
- ISB : 38 lignes annuelles dans le PDF ; 31 rattachées au catalogue (dont 12 explicitement limitées aux quatre parcours de Gestion). Sept lignes en attente de correspondance : Économie (Supply Chain), Master pro in Finance, Master pro in Digital Markting. Vérifier également l’équivalence de l’intitulé Master pro Business Law et Master in Business Law. Devise non explicitement indiquée ; aucun calcul de remise, frais ou mensualités n’est inventé. Le PDF source contient des informations bancaires : il n’est pas ajouté au dépôt.
