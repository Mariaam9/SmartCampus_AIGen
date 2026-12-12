
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client.js";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL est absente du fichier .env");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

type FormationSeed = {
  nom: string;
  description: string;
  niveau: string;
  duree: string;
  specialites?: {
    nom: string;
    description?: string;
    programmes?: {
      nom: string;
      description?: string;
      annee?: number | null;
      matieres?: {
        code: string;
        nom: string;
        credits?: number | null;
        semestre?: number | null;
        coefficient?: number | null;
        description?: string;
      }[];
    }[];
  }[];
  admission?: string;
  prerequis?: string;
  tarif?: { libelle: string; montant: number; modalitesPaiement?: string };
  tarifs?: { libelle: string; montant: number; modalitesPaiement?: string }[];
};

const catalogue: Record<string, FormationSeed[]> = {
  "IIT": [
    {
      "nom": "Cycle Préparatoire aux Études d'Ingénieurs",
      "description": "Cycle préparatoire aux études d'ingénieurs de l'IIT. Parcours MP1 et MP2 : groupes physique, analyse, algèbre, chimie, informatique, S.T.A., anglais et français. Contact : ameni.trigui@iit.ens.tn. Source : https://iit.tn/prepa/. Répartition semestrielle, crédits et coefficients : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Cycle préparatoire",
      "duree": "2 ans",
      "admission": "Baccalauréat scientifique : mathématiques, sciences expérimentales, informatique ou technique. Source : https://iit.tn/prepa/. Calendrier et critères détaillés : À vérifier.",
      "prerequis": "Baccalauréat mathématiques, sciences expérimentales, informatique ou technique. Source : https://iit.tn/prepa/.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 556,
          "modalitesPaiement": "Source : https://iit.tn/prepa/ (consultée le 06/12/2026). Montant affiché : 556 TND/9 mois. Hypothèse de 9 mensualités : mois 556.00 TND ; trimestre (3 mois) 1668.00 TND ; semestre (50 % année) 2502.00 TND ; année 5004.00 TND ; année avec remise de 5 % 4753.80 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 5553.80 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/prepa/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    },
    {
      "nom": "Génie Informatique",
      "description": "Diplôme d’ingénieur en Génie Informatique, accrédité Euro-Inf niveau Master selon le site IIT. Première année en tronc commun, puis GLID, ARSI ou SDIA en deuxième et troisième années. Enseignement en français et anglais. Source : https://iit.tn/filieres-ingenieur/genie-informatique-2/. Plans actualisés : À vérifier.",
      "niveau": "Ingénieur",
      "duree": "3 ans",
      "admission": "Accès après cycle préparatoire, licence ou diplôme admis selon les prérequis publiés par l'IIT.",
      "prerequis": "Diplôme de préparatoire ou licence dans une spécialité informatique/technologique admissible.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 778,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-informatique-2/ (consultée le 06/12/2026). Montant affiché : 778 TND/9 mois. Hypothèse de 9 mensualités : mois 778.00 TND ; trimestre (3 mois) 2334.00 TND ; semestre (50 % année) 3501.00 TND ; année 7002.00 TND ; année avec remise de 5 % 6651.90 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 7451.90 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-informatique-2/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ],
      "specialites": [
        {
          "nom": "Tronc commun",
          "description": "Première année commune ; ce regroupement n’est pas une spécialité de diplôme.",
          "programmes": [
            {
              "nom": "1ère année - Tronc commun",
              "annee": 1,
              "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-TC-S1-01",
                  "nom": "Mathématiques pour l’ingénieur",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-02",
                  "nom": "Probabilité et Statistiques",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-03",
                  "nom": "Système d’Exploitation",
                  "credits": 3,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-04",
                  "nom": "Transmission de données",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-05",
                  "nom": "Algorithmique et programmation procédurale en langage C",
                  "credits": 3,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-06",
                  "nom": "Programmation Python",
                  "credits": 3,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-07",
                  "nom": "Programmation Web 1",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-08",
                  "nom": "Bases de données",
                  "credits": 3,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-09",
                  "nom": "Architectures des Ordinateurs",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-10",
                  "nom": "Systèmes Logiques",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-11",
                  "nom": "Préparation à la certification DELF I",
                  "credits": 3,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-12",
                  "nom": "CE et management des entreprises",
                  "credits": 1,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-13",
                  "nom": "Comptabilité pour l’ingénieur",
                  "credits": 1,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S1-14",
                  "nom": "Méthodologie de recherche",
                  "credits": 1,
                  "semestre": 1,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-15",
                  "nom": "Analyse numérique",
                  "credits": 1,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-16",
                  "nom": "Recherche Opérationnelle et Aide à la Décision",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-17",
                  "nom": "Algorithmique II et Complexité des algorithmes",
                  "credits": 3,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-18",
                  "nom": "Intelligence Artificielle",
                  "credits": 3,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-19",
                  "nom": "Techniques multimédia",
                  "credits": 1,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-20",
                  "nom": "Programmation Web 2",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-21",
                  "nom": "Programmation Orientée Objets",
                  "credits": 3,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-22",
                  "nom": "Méthodologie d'analyse et de conception des logiciels",
                  "credits": 3,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-23",
                  "nom": "Théorie des Langages et Compilation",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-24",
                  "nom": "Architecture et protocoles réseaux (CCNA1)",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-25",
                  "nom": "Administration des systèmes et réseaux sous Windows",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-26",
                  "nom": "Administration des systèmes et réseaux sous Linux (LPI 101)",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-27",
                  "nom": "Préparation à la certification DELF II",
                  "credits": 3,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                },
                {
                  "code": "IIT-GI-TC-S2-28",
                  "nom": "Projet personnel et environnement juridique",
                  "credits": 1,
                  "semestre": 2,
                  "coefficient": null,
                  "description": "Plan publié (fichier hébergé en août 2025), première année tronc commun, page 1 : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeARSI-1.pdf. Validité pour la prochaine rentrée et coefficients : À vérifier."
                }
              ]
            }
          ]
        },
        {
          "nom": "GLID - Génie Logiciel et Informatique Décisionnelle",
          "description": "Conception et développement de logiciels, architecture logicielle, gestion des données et informatique décisionnelle.",
          "programmes": [
            {
              "nom": "2ème année - GLID",
              "annee": 2,
              "description": "Plan fourni dans le ZIP IIT. Les groupes optionnels sont des alternatives ; règles de choix et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-GLID-S3-01",
                  "nom": "Ingénierie logicielle et cycle de vie des applications (SDLC)",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Génie Logiciel 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-02",
                  "nom": "Qualité logicielle, validation et tests",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Génie Logiciel 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-03",
                  "nom": "Programmation concurrente et parallèle",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-04",
                  "nom": "Développement de systèmes communicants",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-05",
                  "nom": "Programmation web avancée",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-06",
                  "nom": "Programmation .NET",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Développement logiciel 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-07",
                  "nom": "Architecture logicielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Développement logiciel 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-08",
                  "nom": "Entrepôts de données (Data Warehouse)",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique Décisionnelle 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-09",
                  "nom": "Administration des bases de données",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique Décisionnelle 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-10",
                  "nom": "Machine learning",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique Décisionnelle 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-11",
                  "nom": "Préparation à la certification IELTS 1",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM5 Préparation à la carrière professionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S3-12",
                  "nom": "Analyse économique des projets innovants",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM5 Préparation à la carrière professionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-01",
                  "nom": "Modélisation avancée des systèmes d’information",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Génie Logiciel 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-02",
                  "nom": "Applications d’entreprise : processus et intégration",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Génie Logiciel 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-03",
                  "nom": "Développement de systèmes distribués",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-04",
                  "nom": "Framework web",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-05",
                  "nom": "Programmation mobile",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-06",
                  "nom": "Cloud Computing",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM8 Systèmes distribués 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-07",
                  "nom": "Systèmes d’information intégrés (ERP)",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM8 Systèmes distribués 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-08",
                  "nom": "Apprentissage profond (Deep Learning)",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM9 Informatique Décisionnelle 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-09",
                  "nom": "Informatique décisionnelle (Business intelligence)",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM9 Informatique Décisionnelle 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-10",
                  "nom": "Préparation à la certification IELTS 2",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-11",
                  "nom": "Travail en équipe et leadership de l’ingénieur",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-12",
                  "nom": "Accompagnement des startups et création d’entreprise",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S4-13",
                  "nom": "Projet de fin d’année",
                  "semestre": 4,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM11 Projet de fin d’année. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année - GLID",
              "annee": 3,
              "description": "Plan fourni dans le ZIP IIT. Les groupes optionnels sont des alternatives ; règles de choix et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-GLID-S5-01",
                  "nom": "Préparation à l’environnement professionnel",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-02",
                  "nom": "Préparation à la certification IELTS 3",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-03",
                  "nom": "Gestion de projets",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-04",
                  "nom": "DevOps",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-05",
                  "nom": "Développement multiplateforme (Cross-Platform)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-06",
                  "nom": "Architecture logicielle avancée",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-07",
                  "nom": "Architecture de solutions d’entreprise agiles",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Génie Logiciel Avancé. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-08",
                  "nom": "Architecture orientée services (SOA)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Génie Logiciel Avancé. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-09",
                  "nom": "Big Data",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique Décisionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-10",
                  "nom": "Science des données (Data Science)",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique Décisionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-11",
                  "nom": "Cloud computing 2",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP1 Systèmes distribués 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-12",
                  "nom": "Internet des objets (IoT)",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP1 Systèmes distribués 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-13",
                  "nom": "Développement de systèmes embarqués",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP2 Systèmes embarqués. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-14",
                  "nom": "Systèmes automobiles embarqués",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP2 Systèmes embarqués. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-15",
                  "nom": "Clean Architecture",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP3 Sécurité. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-16",
                  "nom": "Fondamentaux de la cybersécurité",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP3 Sécurité. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-17",
                  "nom": "IA générative",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP4 IA avancée. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S5-18",
                  "nom": "Computer Vision",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP4 IA avancée. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S6-01",
                  "nom": "Premier stage",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S6-02",
                  "nom": "Deuxième stage",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-GLID-S6-03",
                  "nom": "Projet de fin d’étude (PFE)",
                  "semestre": 6,
                  "credits": 24,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        },
        {
          "nom": "ARSI - Administration Réseau et Sécurité Informatique",
          "description": "Réseaux, administration des systèmes, infrastructures Cloud, cybersécurité et sécurité des systèmes d'information.",
          "programmes": [
            {
              "nom": "2ème année - ARSI",
              "annee": 2,
              "description": "Plan fourni dans le ZIP IIT. Les groupes optionnels sont des alternatives ; règles de choix et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-ARSI-S3-01",
                  "nom": "Fondamentaux de la cybersécurité",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Sécurité 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-02",
                  "nom": "Cryptographie",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Sécurité 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-03",
                  "nom": "Programmation concurrente et parallèle",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-04",
                  "nom": "Développement de systèmes communicants",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-05",
                  "nom": "Programmation web avancée",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-06",
                  "nom": "Administration des systèmes et des réseaux 2",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Administration des réseaux et des systèmes 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-07",
                  "nom": "Architecture logicielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Administration des réseaux et des systèmes 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-08",
                  "nom": "Routage et commutation et réseaux sans fil (CCNA2)",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Administration des réseaux et des systèmes 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-09",
                  "nom": "Analyse de données (Data Analytics)",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique décisionnelle. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-10",
                  "nom": "Machine Learning",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Informatique décisionnelle. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-11",
                  "nom": "Préparation à la certification IELTS 1",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM5 Préparation à la carrière professionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S3-12",
                  "nom": "Analyse économique des projets innovants",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM5 Préparation à la carrière professionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-01",
                  "nom": "Conception de réseaux et technologies WAN (CCNA3)",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Conception et sécurité des réseaux 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-02",
                  "nom": "Réseaux privés virtuels (VPN)",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Conception et sécurité des réseaux 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-03",
                  "nom": "Développement de systèmes distribués",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-04",
                  "nom": "Framework web",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-05",
                  "nom": "Programmation mobile",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-06",
                  "nom": "Cloud Computing",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM8 Systèmes distribués 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-07",
                  "nom": "Apprentissage profond pour la sécurité",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM8 Systèmes distribués 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-08",
                  "nom": "Audit de la sécurité des systèmes d’information",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM9 Sécurité 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-09",
                  "nom": "Systèmes de détection d’intrusions (IDS)",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM9 Sécurité 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-10",
                  "nom": "Préparation à la certification IELTS 2",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-11",
                  "nom": "Travail en équipe et leadership de l’ingénieur",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-12",
                  "nom": "Accompagnement des startups et création d’entreprise",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S4-13",
                  "nom": "Projet de fin d’année",
                  "semestre": 4,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM11 Projet de fin d’année. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 8. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année - ARSI",
              "annee": 3,
              "description": "Plan fourni dans le ZIP IIT. Les groupes optionnels sont des alternatives ; règles de choix et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-ARSI-S5-01",
                  "nom": "Préparation à l’environnement professionnel",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-02",
                  "nom": "Préparation à la certification IELTS 3",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-03",
                  "nom": "Gestion de projets",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-04",
                  "nom": "DevSecOps",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-05",
                  "nom": "Développement multiplateforme (Cross-Platform)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-06",
                  "nom": "Architecture logicielle avancée",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-07",
                  "nom": "Supervision des infrastructures réseaux : SOC & SIEM",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Conception et sécurité des réseaux 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-08",
                  "nom": "Sécurité des infrastructures réseaux (CCNAS)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Conception et sécurité des réseaux 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-09",
                  "nom": "Pentesting (Ethical Hacking)",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Sécurité 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-10",
                  "nom": "Cyber sécurité avancé",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Sécurité 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-11",
                  "nom": "Cloud computing 2",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP1 Systèmes distribués 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-12",
                  "nom": "Internet des objets (IoT)",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP1 Systèmes distribués 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-13",
                  "nom": "Développement des systèmes embarqués",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP2 Systèmes embarqués. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-14",
                  "nom": "Systèmes automobiles embarqués",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP2 Systèmes embarqués. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-15",
                  "nom": "BlockChain",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP3 QoS et BlockChain. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-16",
                  "nom": "Qualité de service des réseaux (QoS)",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP3 QoS et BlockChain. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-17",
                  "nom": "IA générative",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP4 IA avancée. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S5-18",
                  "nom": "Big Data",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP4 IA avancée. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S6-01",
                  "nom": "Premier stage",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S6-02",
                  "nom": "Deuxième stage",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-ARSI-S6-03",
                  "nom": "Projet de fin d’étude (PFE)",
                  "semestre": 6,
                  "credits": 24,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 9. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        },
        {
          "nom": "SDIA - Science des Données et Intelligence Artificielle",
          "description": "Analyse des données, apprentissage automatique, apprentissage profond et solutions intelligentes.",
          "programmes": [
            {
              "nom": "2ème année - SDIA",
              "annee": 2,
              "description": "Plan fourni dans le ZIP IIT. Les groupes optionnels sont des alternatives ; règles de choix et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-SDIA-S3-01",
                  "nom": "Machine Learning",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Intelligence Artificielle 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-02",
                  "nom": "Statistique Inférentielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Intelligence Artificielle 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-03",
                  "nom": "Programmation concurrente et parallèle",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-04",
                  "nom": "Développement de systèmes communicants",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-05",
                  "nom": "Programmation web avancée",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Systèmes distribués 1. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-06",
                  "nom": "Base de données NoSQL",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Informatique décisionnelle. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-07",
                  "nom": "Entrepôts de données (Data Warehouse)",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Informatique décisionnelle. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-08",
                  "nom": "Architecture logicielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Développement logiciel pour l’IA. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-09",
                  "nom": "Programmation avancée pour la data science",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Développement logiciel pour l’IA. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-10",
                  "nom": "Deep Learning",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Développement logiciel pour l’IA. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-11",
                  "nom": "Préparation à la certification IELTS 1",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM5 Préparation à la carrière professionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S3-12",
                  "nom": "Analyse économique des projets innovants",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM5 Préparation à la carrière professionnelle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-01",
                  "nom": "Business intelligence",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Business Intelligence 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-02",
                  "nom": "Gouvernance des données et DataOps",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Business Intelligence 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-03",
                  "nom": "Développement de systèmes distribués",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-04",
                  "nom": "Framework web",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-05",
                  "nom": "Programmation mobile",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM7 Développement logiciel. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-06",
                  "nom": "Cloud Computing",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM8 Systèmes distribués 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-07",
                  "nom": "Big Data",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM8 Systèmes distribués 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-08",
                  "nom": "Time Series Analytics",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM9 Intelligence Artificielle 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-09",
                  "nom": "NLP : Transformers, LLM &Rag",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM9 Intelligence Artificielle 2. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-10",
                  "nom": "Préparation à la certification IELTS 2",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-11",
                  "nom": "Travail en équipe et leadership de l’ingénieur",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-12",
                  "nom": "Accompagnement des startups et création d’entreprise",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM10 Préparation à la carrière professionnelle 4. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S4-13",
                  "nom": "Projet de fin d’année",
                  "semestre": 4,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM11 Projet de fin d’année. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année - SDIA",
              "annee": 3,
              "description": "Plan fourni dans le ZIP IIT. Les groupes optionnels sont des alternatives ; règles de choix et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-GI-SDIA-S5-01",
                  "nom": "Préparation à l’environnement professionnel",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-02",
                  "nom": "Préparation à la certification IELTS 3",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-03",
                  "nom": "Gestion de projets",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM1 Préparation à la carrière professionnelle 5. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-04",
                  "nom": "MLOps",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-05",
                  "nom": "Développement multiplateforme (Cross-Platform)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-06",
                  "nom": "Architecture logicielle avancée",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM2 Nouvelles technologies. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-07",
                  "nom": "Gestion avancée des données",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Gestion avancée des données massives. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-08",
                  "nom": "Traitement et Framework Big Data",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM3 Gestion avancée des données massives. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-09",
                  "nom": "Computer Vision",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Intelligence Artificielle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-10",
                  "nom": "IA agentique",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM4 Intelligence Artificielle 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-11",
                  "nom": "Cloud computing 2",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP1 Systèmes distribués 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-12",
                  "nom": "Internet des objets (IoT)",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP1 Systèmes distribués 3. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-13",
                  "nom": "Développement des systèmes embarqués",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP2 Systèmes embarqués. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-14",
                  "nom": "Systèmes automobiles embarqués",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP2 Systèmes embarqués. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-15",
                  "nom": "BlockChain",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP3 Sécurité. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-16",
                  "nom": "Fondamentaux de la cybersécurité",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP3 Sécurité. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-17",
                  "nom": "IA for Testing",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP4 ERP et Automatisation. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S5-18",
                  "nom": "ERP",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option. Groupe : OP4 ERP et Automatisation. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S6-01",
                  "nom": "Premier stage",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S6-02",
                  "nom": "Deuxième stage",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GI-SDIA-S6-03",
                  "nom": "Projet de fin d’étude (PFE)",
                  "semestre": 6,
                  "credits": 24,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors groupes OP). Groupe : GM6 Stages. Source : ZIP plan_études_iit.zip — Cycle Ingénieur Génie Informatique à Sfax _ IIT.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "nom": "Génie Civil",
      "description": "Formation d'ingénieur en Génie Civil.",
      "niveau": "Ingénieur",
      "duree": "3 ans",
      "admission": "Accès après prépa, licence ou diplôme admis selon les conditions publiées par l'IIT.",
      "prerequis": "Diplôme de préparatoire MP/PC/PT ou licence admissible.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 556,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-civil/ (consultée le 06/12/2026). Montant affiché : 556 TND/9 mois. Hypothèse de 9 mensualités : mois 556.00 TND ; trimestre (3 mois) 1668.00 TND ; semestre (50 % année) 2502.00 TND ; année 5004.00 TND ; année avec remise de 5 % 4753.80 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 5553.80 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-civil/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ],
      "specialites": [
        {
          "nom": "Cursus Génie civil",
          "description": "Regroupement pédagogique ; ne constitue pas un diplôme distinct.",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "description": "Plan Génie civil 2025–2026. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf. Crédits, coefficients et validité : À vérifier. Options alternatives.",
              "matieres": [
                {
                  "code": "IIT-GC-S1-GC1-101",
                  "nom": "Préparation à la certification DELF I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 101. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-102",
                  "nom": "Culture entrepreneuriale et gestion d’entreprise",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 102. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-103",
                  "nom": "Recherche scientifique et méthodologie de rédaction",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 103. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-104",
                  "nom": "Mathématiques pour l’ingénierie I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 104. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-105",
                  "nom": "Mécanique générale",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 105. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-106",
                  "nom": "Informatique : langage de programmation (Python + Excel)",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 106. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-107",
                  "nom": "Dessin assisté par ordinateur (DAO)",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 107. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-108",
                  "nom": "Résistance des matériaux",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 108. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-109",
                  "nom": "Matériaux de construction et technologie du béton",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 109. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-110",
                  "nom": "Géologie de l’ingénieur",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 110. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-111",
                  "nom": "Électricité des bâtiments et énergies renouvelables",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 111. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-112",
                  "nom": "Microcontrôleur et systèmes connectés",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 112. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-113",
                  "nom": "Développement urbain durable et ingénierie environnementale",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 113. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S1-GC1-114",
                  "nom": "Topographie, levé et implantation",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 114. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-201",
                  "nom": "Préparation à la certification DELF II",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 201. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-202",
                  "nom": "Projet personnel et environnement juridique",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 202. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-203",
                  "nom": "Mathématiques pour l’ingénierie II",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 203. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-204",
                  "nom": "Analyse numérique",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 204. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-205",
                  "nom": "Mécanique des fluides et hydraulique urbaine",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 205. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-206",
                  "nom": "Mécanique des milieux continus",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 206. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-207",
                  "nom": "Introduction au Building Information Modeling (BIM) I",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 207. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-208",
                  "nom": "Calcul des structures I",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 208. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-209",
                  "nom": "Béton armé I",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 209. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-210",
                  "nom": "Mécanique des sols I",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 210. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC2-112",
                  "nom": "Procédures générales de construction",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 112. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S2-GC1-212",
                  "nom": "Système d’information géographique",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC1 212. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan Génie civil 2025–2026. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf. Crédits, coefficients et validité : À vérifier. Options alternatives.",
              "matieres": [
                {
                  "code": "IIT-GC-S3-GC2-101",
                  "nom": "Préparation à la certification IELTS I",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 101. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-102",
                  "nom": "Analyse économique des projets innovants",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 102. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-103",
                  "nom": "Calcul des structures II",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 103. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-104",
                  "nom": "Béton armé II",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 104. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-105",
                  "nom": "Charpente métallique",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 105. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-106",
                  "nom": "Calcul assisté par ordinateur (CAO)",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 106. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-107",
                  "nom": "Introduction IA",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 107. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-108",
                  "nom": "Plaques et coques",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 108. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-109",
                  "nom": "Hydrologie et ouvrages hydrauliques",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 109. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-110",
                  "nom": "Routes, carrefours et échangeurs",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 110. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-111",
                  "nom": "Organisation de chantier",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 111. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-112",
                  "nom": "Thermique et acoustique des bâtiments",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 112. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S3-GC2-113",
                  "nom": "Mécanique des sols II",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 113. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-201",
                  "nom": "Préparation à la certification IELTS II",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 201. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-202",
                  "nom": "Accompagnement des startups et création d’entreprise",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 202. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-203",
                  "nom": "Projet de fin d’année PFA",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 203. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-204",
                  "nom": "Béton précontraint",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 204. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-205",
                  "nom": "Conception et calcul des ossatures de bâtiments",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 205. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-206",
                  "nom": "Conception et calcul des ouvrages d’arts",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 206. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-207",
                  "nom": "Building Information Modeling BIM II",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 207. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-208",
                  "nom": "Dynamique des structures",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 208. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-209",
                  "nom": "Méthodes des éléments finis pour la conception structurelle",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 209. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-210",
                  "nom": "Routes et réseaux divers",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 210. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-211",
                  "nom": "Marchés, métré et planification",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 211. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-212",
                  "nom": "Introduction au génie côtier et maritime",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 212. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S4-GC2-213",
                  "nom": "Pathologies, diagnostic et réhabilitation des ouvrages",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC2 213. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan Génie civil 2025–2026. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf. Crédits, coefficients et validité : À vérifier. Options alternatives.",
              "matieres": [
                {
                  "code": "IIT-GC-S5-GC3-101",
                  "nom": "Préparation à la certification IELTS III",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 101. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-102",
                  "nom": "Préparation à la carrière et développement personnel",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 102. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-104",
                  "nom": "Dynamique des structures appliquées au génie parasismique",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 104. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-105",
                  "nom": "Constructions mixtes",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 105. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-106",
                  "nom": "Modélisation des informations du bâtiment (BIM) III",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 106. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-107",
                  "nom": "Mini-projet 1 : Structures métalliques",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 107. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-108",
                  "nom": "Management de la qualité et sécurité sur chantier",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 108. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-109",
                  "nom": "Sécurité incendie et protection",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 109. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3-110",
                  "nom": "Mini-projet 2 : Gestion de projets en génie civil (Supply chain)",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 110. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-10",
                  "nom": "Rhéologie des nouveaux matériaux",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-11",
                  "nom": "Éléments finis avancés",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-12",
                  "nom": "Mécanique de la rupture",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-13",
                  "nom": "Construction en membranes",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-14",
                  "nom": "Construction avancée en béton",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-15",
                  "nom": "Acoustique avancée",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-CHOIX-S5-16",
                  "nom": "Géotechnique avancée",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Options au choix GC3 103-1 à 103-7 ; correspondance code et nombre de choix à vérifier. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-GC-S5-GC3B-111",
                  "nom": "Mini-projet 3 : Bâtiment en béton armé",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Bâtiments. Code du PDF : GC3B 111. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3B-112",
                  "nom": "Mini-projet 4 : Bâtiment intelligent",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Bâtiments. Code du PDF : GC3B 112. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3B-113",
                  "nom": "Plomberie, climatisation et chauffage",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Bâtiments. Code du PDF : GC3B 113. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3B-114",
                  "nom": "Mini-projet 4 : Efficacité énergétique et conception écologique",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Bâtiments. Code du PDF : GC3B 114. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3R-111",
                  "nom": "Mini-projet 3 : Ponts mixtes",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ponts et chaussées. Code du PDF : GC3R 111. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3R-112",
                  "nom": "Mini-projet 4 : Conception et construction routière",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ponts et chaussées. Code du PDF : GC3R 112. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3R-113",
                  "nom": "Infrastructures ferroviaires",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ponts et chaussées. Code du PDF : GC3R 113. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3R-114",
                  "nom": "Mini-projet 5 : Étude et conception des dalots",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ponts et chaussées. Code du PDF : GC3R 114. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3M-111",
                  "nom": "Mini-projet 3 : Conception et étude des structures portuaires",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ouvrages maritimes. Code du PDF : GC3M 111. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3M-112",
                  "nom": "Mini-projet 4 : Étude des ouvrages maritimes",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ouvrages maritimes. Code du PDF : GC3M 112. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3M-113",
                  "nom": "Procédures générales de construction appliquées au génie maritime",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ouvrages maritimes. Code du PDF : GC3M 113. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S5-GC3M-114",
                  "nom": "Mini-projet 5 : Usine de dessalement et réservoir",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Option : Ouvrages maritimes. Code du PDF : GC3M 114. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S6-GC3-201",
                  "nom": "Stage d’initiation",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 201. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S6-GC3-202",
                  "nom": "Stage de perfectionnement",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 202. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                },
                {
                  "code": "IIT-GC-S6-GC3-203",
                  "nom": "Projet de fin d’études",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Code du PDF : GC3 203. Source : https://iit.tn/wp-content/uploads/2025/08/plan-detude-2025_2026-GC.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Crédits non publiés."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "nom": "Génie Industriel",
      "description": "Formation d'ingénieur visant l'optimisation des processus et systèmes industriels.",
      "niveau": "Ingénieur",
      "duree": "3 ans",
      "admission": "Accès après prépa, licence ou diplôme admis selon les conditions publiées par l'IIT.",
      "prerequis": "Prépa, licence ou mastère selon les conditions publiées par l'IIT.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 611,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-industriel-2/ (consultée le 06/12/2026). Montant affiché : 611 TND/9 mois. Hypothèse de 9 mensualités : mois 611.00 TND ; trimestre (3 mois) 1833.00 TND ; semestre (50 % année) 2749.50 TND ; année 5499.00 TND ; année avec remise de 5 % 5224.05 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6024.05 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-industriel-2/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ],
      "specialites": [
        {
          "nom": "Cursus Génie industriel",
          "description": "Regroupement pédagogique ; ne constitue pas un diplôme distinct.",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "description": "Plan d’études : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-IND-S1-01",
                  "nom": "Math pour l’ingénieur 1",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-02",
                  "nom": "Probabilité et statistique",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-03",
                  "nom": "Recherche opérationnelle 1",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-04",
                  "nom": "Programmation procédurale",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-05",
                  "nom": "Atelier de calcul scientifique",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-06",
                  "nom": "Conception des systèmes d’information",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-07",
                  "nom": "Machines électriques",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-08",
                  "nom": "Mesure et instrumentation",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-09",
                  "nom": "Mécanique des fluides",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-10",
                  "nom": "Introduction au génie industriel",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-11",
                  "nom": "Transfert thermique",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-12",
                  "nom": "Culture entrepreneuriale",
                  "semestre": 1,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S1-13",
                  "nom": "Préparation à la certification DELF1",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-01",
                  "nom": "Math pour l’ingénieur 2",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-02",
                  "nom": "Statistiques inférentielles",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-03",
                  "nom": "Analyse numérique",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-04",
                  "nom": "Bases de données",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-05",
                  "nom": "Polymère",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-06",
                  "nom": "Prévision de la demande",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-07",
                  "nom": "Gestion de production et de stock",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-08",
                  "nom": "Thermodynamique appliquée et machines thermiques",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-09",
                  "nom": "Processus industriels",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-10",
                  "nom": "Management de la qualité et de l’environnement",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-11",
                  "nom": "Accompagnement des startups et création d’entreprises",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-12",
                  "nom": "Préparation à la certification DELF2",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S2-13",
                  "nom": "Méthodologie de recherche / PFA1",
                  "semestre": 2,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan d’études : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-IND-S3-01",
                  "nom": "Électronique industrielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-02",
                  "nom": "Traitement de signal",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-03",
                  "nom": "Informatique industrielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-04",
                  "nom": "Développement d’une application de gestion",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-05",
                  "nom": "Méthodes et outils de conception (CAO)",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-06",
                  "nom": "Supply-Chain management",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-07",
                  "nom": "Gestion de la maintenance/GMAO",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-08",
                  "nom": "Ingénierie des systèmes industriels 1 : conception d’atelier",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-09",
                  "nom": "Économétrie",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-10",
                  "nom": "Comptabilité générale et analytique",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-11",
                  "nom": "Préparation à la certification IELTS 1",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-12",
                  "nom": "Analyse économique des projets innovants",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-13",
                  "nom": "Recherche opérationnelle 2",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S3-14",
                  "nom": "Modélisation des processus stochastiques",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-01",
                  "nom": "Automatique",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-02",
                  "nom": "Technologies Cloud et Big Data",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-03",
                  "nom": "Mécanique des matériaux",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-04",
                  "nom": "Procédés de production mécanique",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-05",
                  "nom": "ERP",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-06",
                  "nom": "Systèmes industriels II : planification et ordonnancement",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-07",
                  "nom": "Contrôle interne et procédures",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-08",
                  "nom": "Fiabilité et maintenance prédictive des systèmes",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-09",
                  "nom": "Analyse de la valeur",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-10",
                  "nom": "Initiation à la gestion financière",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-11",
                  "nom": "Accompagnement des startups et création d’entreprise",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-12",
                  "nom": "Préparation à la certification IELTS 2",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-13",
                  "nom": "PFA2",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-14",
                  "nom": "Analyse des données",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S4-15",
                  "nom": "Simulation des systèmes industriels",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan d’études : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "IIT-IND-S5-01",
                  "nom": "Workshops en génie industriel 1 (atelier ordo-maintenance, ISO 19011)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-02",
                  "nom": "Logistique de transport et de distribution + techniques de production",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-03",
                  "nom": "Théorie des graphes et projet métaheuristiques",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-04",
                  "nom": "Maîtrise statistique de la qualité et TQM",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-05",
                  "nom": "Management de projets et méthodologie agile : SCRUM",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-06",
                  "nom": "Santé et sécurité de travail (ISO 45001)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-07",
                  "nom": "Workshops en génie industriel 2 : Power BI - SAP cloud analytics",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-08",
                  "nom": "Intelligence artificielle appliquée en optimisation et en robotique",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-09",
                  "nom": "Data Mining et informatique décisionnelle",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-10",
                  "nom": "Préparation à la carrière professionnelle et validation du CV",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-11",
                  "nom": "Droit de travail et propriété industrielle",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-12",
                  "nom": "Préparation à la certification IELTS 3",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-13",
                  "nom": "Business plan et stratégie entreprise",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S6-01",
                  "nom": "Stage d’initiation",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S6-02",
                  "nom": "Stage de perfectionnement",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S6-03",
                  "nom": "PFE",
                  "semestre": 6,
                  "credits": 24,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-14",
                  "nom": "Marketing industriel",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Outils d’aide à la décision. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-15",
                  "nom": "Théorie de la décision et méthodes multicritères",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Outils d’aide à la décision. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-16",
                  "nom": "Internet of Things (IoT)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Outils d’aide à la décision. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-17",
                  "nom": "Workshop en énergétique",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-18",
                  "nom": "Dimensionnement des systèmes solaires",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-IND-S5-19",
                  "nom": "Audit énergétique ISO 50001",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeIndus_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "nom": "Génie Mécanique",
      "description": "Formation d'ingénieur en Génie Mécanique.",
      "niveau": "Ingénieur",
      "duree": "3 ans",
      "admission": "Accès selon les conditions d'admission publiées par l'IIT.",
      "prerequis": "Prépa, licence ou diplôme admissible selon les conditions de l'IIT.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 611,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-mecanique-2/ (consultée le 06/12/2026). Montant affiché : 611 TND/9 mois. Hypothèse de 9 mensualités : mois 611.00 TND ; trimestre (3 mois) 1833.00 TND ; semestre (50 % année) 2749.50 TND ; année 5499.00 TND ; année avec remise de 5 % 5224.05 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6024.05 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/filieres-ingenieur/genie-mecanique-2/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ],
      "specialites": [
        {
          "nom": "Cursus Génie mécanique",
          "description": "Regroupement pédagogique ; ne constitue pas un diplôme distinct.",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "description": "Plan d’études : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf. Versions et options alternatives ; totaux de crédits et validité de la promotion : À vérifier. Les crédits transcrits ne sont pas normalisés.",
              "matieres": [
                {
                  "code": "IIT-MEC-S1-01",
                  "nom": "Mathématiques pour l’ingénieur",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-02",
                  "nom": "Informatique appliquée",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-03",
                  "nom": "Électrotechnique",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-04",
                  "nom": "Conception et analyse des systèmes mécaniques 01",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-05",
                  "nom": "Atelier de CAO – 01",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-06",
                  "nom": "Atelier de dessin assisté par ordinateur",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-07",
                  "nom": "Mécanique des solides",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-08",
                  "nom": "Résistance des matériaux (RDM)",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-09",
                  "nom": "Thermodynamique",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-10",
                  "nom": "Matériaux 02 : Polymères et composites",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-11",
                  "nom": "Mise en forme sans enlèvement de matière",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-12",
                  "nom": "Culture entrepreneuriale",
                  "semestre": 1,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S1-13",
                  "nom": "Préparation 01 au DELF",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-01",
                  "nom": "Probabilités et statistiques",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-02",
                  "nom": "Matlab",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-03",
                  "nom": "Atelier de robotique 01",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-04",
                  "nom": "Conception et analyse des systèmes mécaniques 02",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-05",
                  "nom": "Atelier de CAO – 02",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-06",
                  "nom": "Étude, modélisation et optimisation des systèmes énergétiques renouvelables",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-07",
                  "nom": "Mécanique des milieux continus (MMC)",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-08",
                  "nom": "Transferts thermiques",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-09",
                  "nom": "Matériaux 01 : Métallurgie physique",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-10",
                  "nom": "Modélisation et conception par la méthode des éléments finis 01",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-11",
                  "nom": "Mise en forme avec enlèvement de matière",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-12",
                  "nom": "Management de la qualité",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-13",
                  "nom": "Entrepreneuriat et développement de start-up",
                  "semestre": 2,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-14",
                  "nom": "Méthodologie de la recherche scientifique et de la rédaction",
                  "semestre": 2,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S2-15",
                  "nom": "Préparation 02 au DELF",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan d’études : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf. Versions et options alternatives ; totaux de crédits et validité de la promotion : À vérifier. Les crédits transcrits ne sont pas normalisés.",
              "matieres": [
                {
                  "code": "IIT-MEC-S3-01",
                  "nom": "Systèmes de transmission de puissance 01",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-02",
                  "nom": "Analyse des procédés de fabrication",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-03",
                  "nom": "Matériaux 03 : Traitements thermiques",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-04",
                  "nom": "Modélisation et analyse par éléments finis 02",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-05",
                  "nom": "Mécanique des vibrations",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-06",
                  "nom": "Mécanique des fluides",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-07",
                  "nom": "Internet des objets (IoT)",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-08",
                  "nom": "Recherche opérationnelle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-09",
                  "nom": "Analyse des données",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-10",
                  "nom": "Systèmes industriels intelligents",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-11",
                  "nom": "Commande et électronique industrielle",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-12",
                  "nom": "Mécatronique automobile 01",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-13",
                  "nom": "Machines électriques",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-14",
                  "nom": "Préparation à la certification IELTS 01",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S3-15",
                  "nom": "Analyse économique de l’innovation technologique et circulaire",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-01",
                  "nom": "Transmission de puissance 02",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-02",
                  "nom": "Diagnostic et maintenance des systèmes mécaniques",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-03",
                  "nom": "Machines-outils à commande numérique (MOCN)",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-04",
                  "nom": "Matériaux 04 : Analyse et comportement des matériaux",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-05",
                  "nom": "Contrôle non destructif (CND)",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-06",
                  "nom": "Procédés de soudage et métallurgie",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-07",
                  "nom": "Mécanique du contact et tribologie",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-08",
                  "nom": "Modélisation et analyse d’une structure en acier (TP : Tekla–Robot)",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-09",
                  "nom": "Atelier 01",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-10",
                  "nom": "Automatisation et informatique industrielle",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-11",
                  "nom": "Systèmes de commande et régulation",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-12",
                  "nom": "Introduction à l’intelligence artificielle",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-13",
                  "nom": "Mesures et installations électriques",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-14",
                  "nom": "Préparation à la certification IELTS 02",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-15",
                  "nom": "Projet de fin d’année",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-16",
                  "nom": "Marketing",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Version nouveau programme : À vérifier. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S4-17",
                  "nom": "Accompagnement à la création de start-up",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Version ancien programme : À vérifier. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan d’études : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf. Versions et options alternatives ; totaux de crédits et validité de la promotion : À vérifier. Les crédits transcrits ne sont pas normalisés.",
              "matieres": [
                {
                  "code": "IIT-MEC-S5-01",
                  "nom": "Systèmes hydrauliques et pneumatiques, turbomachines",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-02",
                  "nom": "Conception et fabrication des appareils à pression selon les normes ASME",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-03",
                  "nom": "Système de management environnemental (SME – ISO 14001)",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-04",
                  "nom": "Machines thermiques",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-05",
                  "nom": "Métrologie et contrôle de la qualité",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-06",
                  "nom": "Étude et développement des systèmes mécaniques : étude de cas",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-07",
                  "nom": "Association machine-capteurs",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-08",
                  "nom": "Conception assistée par ordinateur (CAO – niveau 03)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-09",
                  "nom": "Mécatronique automobile (niveau 02)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-10",
                  "nom": "Projet Internet des Objets (IoT)",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-11",
                  "nom": "Gestion de la production",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-12",
                  "nom": "Gestion de la maintenance avec études de cas",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-13",
                  "nom": "Technologies de fabrication additive – prototypage rapide",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-14",
                  "nom": "Fabrication assistée par ordinateur (FAO / CAM)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-15",
                  "nom": "Préparation à la carrière professionnelle et évaluation du CV",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-16",
                  "nom": "Ateliers pratiques 02 (Management Lean)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-17",
                  "nom": "Préparation à la certification IELTS 03",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S6-01",
                  "nom": "Stage industriel",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S6-02",
                  "nom": "Stage avancé",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S6-03",
                  "nom": "Projet de fin d’année (PFA)",
                  "semestre": 6,
                  "credits": 24,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 6. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-18",
                  "nom": "Modélisation et simulation des systèmes mécatroniques",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Mécatronique. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-19",
                  "nom": "Modélisation et analyse de la fiabilité des systèmes mécatroniques",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Mécatronique. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-20",
                  "nom": "Atelier pratique 01",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Mécatronique. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-21",
                  "nom": "Atelier pratique 02",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Énergie. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-22",
                  "nom": "Transferts thermiques avancés et thermodynamique",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergie. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-23",
                  "nom": "Chauffage, ventilation et climatisation (CVC / HVAC)",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Énergie. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-24",
                  "nom": "Efficacité énergétique",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Énergie. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-25",
                  "nom": "Certification électrique",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Industrie 4.0. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-26",
                  "nom": "Intelligence artificielle",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Industrie 4.0. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-27",
                  "nom": "Visualisation de données avec Python",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Industrie 4.0. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-28",
                  "nom": "Internet des objets avancé",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Industrie 4.0. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-MEC-S5-29",
                  "nom": "Atelier de réalité virtuelle",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Option : Industrie 4.0. Source : https://iit.tn/wp-content/uploads/2026/01/Plan_EtudeMeca_1.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "nom": "Génie des Procédés",
      "description": "Formation d'ingénieur en Génie des Procédés.",
      "niveau": "Ingénieur",
      "duree": "3 ans",
      "admission": "Accès selon les conditions d'admission publiées par l'IIT.",
      "prerequis": "Prépa, licence ou diplôme admissible selon les conditions de l'IIT.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 611,
          "modalitesPaiement": "Source : https://iit.tn/genie-des-procedes/ (consultée le 06/12/2026). Montant affiché : 611 TND/9 mois. Hypothèse de 9 mensualités : mois 611.00 TND ; trimestre (3 mois) 1833.00 TND ; semestre (50 % année) 2749.50 TND ; année 5499.00 TND ; année avec remise de 5 % 5224.05 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6024.05 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/genie-des-procedes/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ],
      "specialites": [
        {
          "nom": "Cursus Génie des procédés",
          "description": "Regroupement pédagogique ; ne constitue pas un diplôme distinct.",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "description": "Plan d’études : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf. Sommes S1–S4 non uniformes : À vérifier. Options alternatives ; modalités de choix et validité à confirmer. Aucun crédit ajusté.",
              "matieres": [
                {
                  "code": "IIT-PROC-S1-01",
                  "nom": "Préparation à la certification DELF B2 01",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-02",
                  "nom": "Culture entrepreneuriale",
                  "semestre": 1,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-03",
                  "nom": "Méthodologie de recherche scientifique",
                  "semestre": 1,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-04",
                  "nom": "Mathématiques pour l’ingénieur",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-05",
                  "nom": "Statistiques et recherche opérationnelle",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-06",
                  "nom": "Électrotechnique",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-07",
                  "nom": "Chimie appliquée",
                  "semestre": 1,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-08",
                  "nom": "Polymères et mise en œuvre des polymères",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-09",
                  "nom": "Transfert de chaleur",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-10",
                  "nom": "Thermodynamique appliquée",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-11",
                  "nom": "Mécanique des fluides",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-12",
                  "nom": "Transfert de matière",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-13",
                  "nom": "Conception assistée par ordinateur 01",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S1-14",
                  "nom": "Introduction à l’intelligence artificielle",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-01",
                  "nom": "Préparation à la certification DELF B2 02",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-02",
                  "nom": "Accompagnement startups et création d’entreprise",
                  "semestre": 2,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-03",
                  "nom": "Analyse numérique",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-04",
                  "nom": "Automatique",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-05",
                  "nom": "Instrumentation et métrologie",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-06",
                  "nom": "Thermochimie et cinétique chimique",
                  "semestre": 2,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-07",
                  "nom": "Procédés agroalimentaires",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-08",
                  "nom": "Industries pharmaceutiques et cosmétologie",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-09",
                  "nom": "Mécanique et physique des matériaux",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-10",
                  "nom": "Fabrication additive (prototypage rapide)",
                  "semestre": 2,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-11",
                  "nom": "Énergie verte",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-12",
                  "nom": "Technologies de traitement des eaux",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-13",
                  "nom": "Traitement des déchets solides",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S2-14",
                  "nom": "Gestion de projet assistée par ordinateur",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan d’études : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf. Sommes S1–S4 non uniformes : À vérifier. Options alternatives ; modalités de choix et validité à confirmer. Aucun crédit ajusté.",
              "matieres": [
                {
                  "code": "IIT-PROC-S3-01",
                  "nom": "Distillation - Rectification",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-02",
                  "nom": "Absorption/Désorption",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-03",
                  "nom": "Opérations solides - fluides",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-04",
                  "nom": "Extraction par solvant",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-05",
                  "nom": "Planification des expériences",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-06",
                  "nom": "Projet de fin d’année",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-07",
                  "nom": "Qualité et normes industrielles",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-08",
                  "nom": "Efficacité énergétique",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-09",
                  "nom": "Production du froid et climatisation",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-10",
                  "nom": "Technologie des turbomachines",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-11",
                  "nom": "Génie de la réaction chimique",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-12",
                  "nom": "Corrosion et traitement des surfaces",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-13",
                  "nom": "Traitement des effluents gazeux",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-14",
                  "nom": "Préparation à la certification IELTS 01",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S3-15",
                  "nom": "Analyse économique de l’innovation technologique et circulaire",
                  "semestre": 3,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-01",
                  "nom": "Opérations unitaires",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-02",
                  "nom": "Adsorption",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-03",
                  "nom": "Fluidisation",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-04",
                  "nom": "Technologie d’extraction et de raffinage des huiles végétales",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-05",
                  "nom": "Séchage et lyophilisation",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-06",
                  "nom": "Bilan - Analyse fonctionnelle des procédés",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-07",
                  "nom": "Mini projet industriel",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-08",
                  "nom": "Revit MEP",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-09",
                  "nom": "Conception assistée par ordinateur 02",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-10",
                  "nom": "Simulation des procédés",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-11",
                  "nom": "Informatique industrielle",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-12",
                  "nom": "Échangeurs de chaleur",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-13",
                  "nom": "Dimensionnement en traitement des eaux",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-14",
                  "nom": "Digital Marketing",
                  "semestre": 4,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S4-15",
                  "nom": "Préparation à la certification IELTS 02",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan d’études : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf. Sommes S1–S4 non uniformes : À vérifier. Options alternatives ; modalités de choix et validité à confirmer. Aucun crédit ajusté.",
              "matieres": [
                {
                  "code": "IIT-PROC-S5-01",
                  "nom": "Préparation professionnelle de carrière et validation du CV",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-02",
                  "nom": "Préparation à la certification IELTS 03",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-03",
                  "nom": "HSE : Préparation à la certification",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-04",
                  "nom": "Étude technico-économique des processus",
                  "semestre": 5,
                  "credits": 1,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-05",
                  "nom": "Méthodes numériques - CFD",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-06",
                  "nom": "Projet innovant (IA/IoT)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-07",
                  "nom": "Technologie des appareils en génie chimique",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-08",
                  "nom": "Caractéristiques et fonctionnement des chaudières",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-09",
                  "nom": "Techniques de mélange et de séparation",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S6-01",
                  "nom": "Stage d’initiation",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S6-02",
                  "nom": "Stage de perfectionnement",
                  "semestre": 6,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S6-03",
                  "nom": "PFE",
                  "semestre": 6,
                  "credits": 24,
                  "coefficient": null,
                  "description": "Type : Obligatoire (hors options). Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 5. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-10",
                  "nom": "Workshop en génie énergétique",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-11",
                  "nom": "Énergie électrochimique - ingénierie des piles à combustible",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-12",
                  "nom": "Simulation avancée en génie énergétique",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-13",
                  "nom": "Combustion, pyrolyse, gazéification",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-14",
                  "nom": "Dimensionnement des systèmes solaires",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-15",
                  "nom": "Audit énergétique - préparation à la certification ISO 50001",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Énergétique. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-16",
                  "nom": "Workshop en génie environnement",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option : Environnement. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-17",
                  "nom": "Procédés de dépollution",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Environnement. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-18",
                  "nom": "Analyse et qualité de l’eau",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Environnement. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-19",
                  "nom": "Procédés d’oxydation et traitements avancés",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Environnement. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-20",
                  "nom": "Microbiologie environnementale",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Environnement. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-21",
                  "nom": "Système de management environnemental - préparation à la certification ISO 14001",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Environnement. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-22",
                  "nom": "Workshop en génie pétrolier",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option : Pétrole. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-23",
                  "nom": "Ingénierie des réservoirs",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Pétrole. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-24",
                  "nom": "Ingénierie des gaz naturels",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Pétrole. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-25",
                  "nom": "Simulation avancée en génie pétrolier",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Pétrole. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-26",
                  "nom": "Puits et forage",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Pétrole. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-27",
                  "nom": "Audit qualité - préparation à la certification QHSE",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Pétrole. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-28",
                  "nom": "Workshop en génie agroalimentaire",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Type : Option : Agroalimentaire. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-29",
                  "nom": "Microbiologie alimentaire",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Agroalimentaire. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-30",
                  "nom": "Valorisation des co-produits de l’industrie agroalimentaire",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Agroalimentaire. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-31",
                  "nom": "Conservation et emballage en agroalimentaire",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Agroalimentaire. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-32",
                  "nom": "Analyse des risques et maîtrise des points critiques (méthode HACCP)",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Agroalimentaire. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "IIT-PROC-S5-33",
                  "nom": "Management de la sécurité alimentaire - préparation à la certification ISO 22000",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Type : Option : Agroalimentaire. Source : ZIP plan_études_iit.zip — plan Génie des Procédés.pdf — page 4. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "nom": "Licence en Systèmes Électriques Intelligents & Énergies Renouvelables",
      "description": "Licence technologique publiée dans le catalogue des licences de l'IIT.\n\nPrincipaux modules :\n\nSciences fondamentales\n\nMathématiques\nPhysique appliquée\nÉlectrotechnique\nÉlectronique de puissance\nÉnergie et réseaux électriques\n\nRéseaux électriques\nSmart Grids\nProduction d’énergie électrique\nDistribution et qualité de l’énergie\nÉnergies renouvelables\n\nÉnergie solaire photovoltaïque\nÉnergie éolienne\nStockage de l’énergie\nGestion énergétique\nAutomatisation et numérique\n\nAutomatique\nAutomates programmables industriels (API/PLC)\nSupervision industrielle (SCADA)\nInternet des Objets (IoT)\nIntelligence Artificielle appliquée à l’énergie\nProfessionnalisation\n\nProjets tutorés\nTravaux pratiques en laboratoire\nStage en entreprise\nProjet de fin d’études (PFE)\nSource : plan_études_iit.zip / licenceSSEIER. Liste fournie ; source officielle et validité à vérifier. Pas de répartition semestrielle confirmée. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 567,
          "modalitesPaiement": "Source : https://iit.tn/licence-en-systemes-electriques-intelligents-energies-renouvelables/ (consultée le 06/12/2026). Montant affiché : 567 TND/9 mois. Hypothèse de 9 mensualités : mois 567.00 TND ; trimestre (3 mois) 1701.00 TND ; semestre (50 % année) 2551.50 TND ; année 5103.00 TND ; année avec remise de 5 % 4847.85 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 5647.85 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 167,
          "modalitesPaiement": "Source : https://iit.tn/licence-en-systemes-electriques-intelligents-energies-renouvelables/ (consultée le 06/12/2026). Montant affiché : 167 EUR/9 mois. Hypothèse de 9 mensualités : mois 167.00 EUR ; trimestre (3 mois) 501.00 EUR ; semestre (50 % année) 751.50 EUR ; année 1503.00 EUR ; année avec remise de 5 % 1427.85 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2227.85 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    },
    {
      "nom": "Licence en Mécatronique & Systèmes Intelligents",
      "description": "Licence associant mécanique, électronique, informatique industrielle, robotique et IA. Enseignement en français et anglais. Contact : amira.bouaziz@iit.ens.tn. Source : https://iit.tn/licence-en-mecatronique-systemes-intelligents/. Plan détaillé par semestre : À vérifier.\n\nPrincipaux modules :\n\nFondamentaux scientifiques\n\nMathématiques\nPhysique\nÉlectronique analogique et numérique\nCircuits électriques\nMatériaux pour l’ingénieur\nInformatique & Intelligence Artificielle\n\nAlgorithmique et programmation Python\nProgrammation orientée objet\nIntelligence Artificielle\nVision industrielle et traitement d’images\nMécatronique & Robotique\n\nIntroduction à la robotique\nRobotique mobile et drones\nCinématique et dynamique des robots\nSystèmes mécatroniques\nAutomatisation & Systèmes embarqués\n\nMicrocontrôleurs\nArchitecture et programmation embarquée\nSystèmes temps réel\nIoT industriel & Edge Computing\nAutomatique et régulation\nCommande numérique\nIndustrie 4.0\n\nFabrication additive (Impression 3D)\nSimulation industrielle\nMaintenance prédictive 4.0\nCybersécurité des systèmes industriels\nProfessionnalisation\n\nDéveloppement personnel et professionnel\nEntrepreneuriat et innovation\nStages en entreprise\nProjet de Fin d’Études (PFE)\nSource : plan_études_iit.zip / licenceMecatronique. Liste fournie ; source officielle et validité à vérifier. Pas de répartition semestrielle confirmée. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat scientifique, selon les conditions publiées par l'IIT.",
      "prerequis": "Bac Mathématiques, Sciences expérimentales, Informatique ou Technique.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 567,
          "modalitesPaiement": "Source : https://iit.tn/licence-en-mecatronique-systemes-intelligents/ (consultée le 06/12/2026). Montant affiché : 567 TND/9 mois. Hypothèse de 9 mensualités : mois 567.00 TND ; trimestre (3 mois) 1701.00 TND ; semestre (50 % année) 2551.50 TND ; année 5103.00 TND ; année avec remise de 5 % 4847.85 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 5647.85 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 167,
          "modalitesPaiement": "Source : https://iit.tn/licence-en-mecatronique-systemes-intelligents/ (consultée le 06/12/2026). Montant affiché : 167 EUR/9 mois. Hypothèse de 9 mensualités : mois 167.00 EUR ; trimestre (3 mois) 501.00 EUR ; semestre (50 % année) 751.50 EUR ; année 1503.00 EUR ; année avec remise de 5 % 1427.85 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2227.85 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    },
    {
      "nom": "Licence en Réseaux et Cybersécurité",
      "description": "Licence en informatique spécialisée en réseaux, cybersécurité, Cloud et protection des systèmes d'information.\n\nPrincipaux modules :\n\nRéseaux informatiques\nAdministration systèmes\nSécurité informatique\nAudit des réseaux\nSécurité des données\nCyber Sécurité\nSécurité des réseaux\nVirtualisation & Cloud\nDevSecOps\nSécurité IoT\nArchitectures modernes de l’IA\nSource : plan_études_iit.zip / licenceCyberSecurite. Liste fournie ; source officielle et validité à vérifier. Pas de répartition semestrielle confirmée. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat selon les conditions publiées par l'IIT.",
      "prerequis": "BAC Mathématiques, Sciences expérimentales, Informatique, Économie & Gestion ou Technique.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 667,
          "modalitesPaiement": "Source : https://iit.tn/reseaux-et-cybersecurite/ (consultée le 06/12/2026). Montant affiché : 667 TND/9 mois. Hypothèse de 9 mensualités : mois 667.00 TND ; trimestre (3 mois) 2001.00 TND ; semestre (50 % année) 3001.50 TND ; année 6003.00 TND ; année avec remise de 5 % 5702.85 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6502.85 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 189,
          "modalitesPaiement": "Source : https://iit.tn/reseaux-et-cybersecurite/ (consultée le 06/12/2026). Montant affiché : 189 EUR/9 mois. Hypothèse de 9 mensualités : mois 189.00 EUR ; trimestre (3 mois) 567.00 EUR ; semestre (50 % année) 850.50 EUR ; année 1701.00 EUR ; année avec remise de 5 % 1615.95 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2415.95 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    },
    {
      "nom": "Licence en Systèmes Embarqués & IoT",
      "description": "Licence en systèmes embarqués et Internet des Objets.\n\nPrincipaux modules :\n\nÉlectronique numérique\nTraitement du signal\nRéseaux industriels\nArchitecture IoT\nSystèmes embarqués\nSystèmes Temps Réel (RTOS)\nSystème sur Puce (SoC)\nRéseaux sans fil\nSécurité IoT\nVirtualisation & Cloud\nBig Data\nArchitectures modernes de l’IA\nSource : plan_études_iit.zip / licenceSE_IOT. Liste fournie ; source officielle et validité à vérifier. Pas de répartition semestrielle confirmée. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat selon les conditions publiées par l'IIT.",
      "prerequis": "BAC Mathématiques, Sciences, Informatique, Économie & Gestion ou Technique.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 667,
          "modalitesPaiement": "Source : https://iit.tn/systemes-embarques-internet-des-objets-iot/ (consultée le 06/12/2026). Montant affiché : 667 TND/9 mois. Hypothèse de 9 mensualités : mois 667.00 TND ; trimestre (3 mois) 2001.00 TND ; semestre (50 % année) 3001.50 TND ; année 6003.00 TND ; année avec remise de 5 % 5702.85 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6502.85 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 189,
          "modalitesPaiement": "Source : https://iit.tn/systemes-embarques-internet-des-objets-iot/ (consultée le 06/12/2026). Montant affiché : 189 EUR/9 mois. Hypothèse de 9 mensualités : mois 189.00 EUR ; trimestre (3 mois) 567.00 EUR ; semestre (50 % année) 850.50 EUR ; année 1701.00 EUR ; année avec remise de 5 % 1615.95 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2415.95 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    },
    {
      "nom": "Licence en Big Data et Analyse de Données",
      "description": "Licence en informatique orientée Big Data, Data Science et intelligence artificielle.\n\nPrincipaux modules :\n\nAlgorithmique & Programmation\nPython\nBases de données\nData Engineering\nData Mining\nMachine Learning\nDeep Learning\nComputer Vision\nBig Data Technologies\nBusiness Intelligence\nVirtualisation & Cloud\nMLOps\nArchitectures modernes de l’IA\nSource : plan_études_iit.zip / licenceBigData. Liste fournie ; source officielle et validité à vérifier. Pas de répartition semestrielle confirmée. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat selon les conditions publiées par l'IIT.",
      "prerequis": "BAC Mathématiques, Sciences expérimentales, Informatique, Économie & Gestion ou Technique.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 667,
          "modalitesPaiement": "Source : https://iit.tn/big-data-et-analyse-de-donnees/ (consultée le 06/12/2026). Montant affiché : 667 TND/9 mois. Hypothèse de 9 mensualités : mois 667.00 TND ; trimestre (3 mois) 2001.00 TND ; semestre (50 % année) 3001.50 TND ; année 6003.00 TND ; année avec remise de 5 % 5702.85 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6502.85 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 189,
          "modalitesPaiement": "Source : https://iit.tn/big-data-et-analyse-de-donnees/ (consultée le 06/12/2026). Montant affiché : 189 EUR/9 mois. Hypothèse de 9 mensualités : mois 189.00 EUR ; trimestre (3 mois) 567.00 EUR ; semestre (50 % année) 850.50 EUR ; année 1701.00 EUR ; année avec remise de 5 % 1615.95 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2415.95 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    },
    {
      "nom": "Licence en Génie Logiciel et Système d'Information",
      "description": "Licence informatique orientée conception, développement, test et maintenance des systèmes informatiques.\n\nPrincipaux modules :\n\nProgrammation Orientée Objet\nGénie Logiciel\nDéveloppement Web\nDéveloppement Mobile\nBases de données\nTests logiciels\nServices Réseaux\nBig Data\nBusiness Intelligence\nVirtualisation & Cloud\nDevOps\nDéveloppement d’applications intelligentes\nSource : plan_études_iit.zip / licenceGenieLogiciel. Liste fournie ; source officielle et validité à vérifier. Pas de répartition semestrielle confirmée.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat selon les conditions publiées par l'IIT.",
      "prerequis": "Bac scientifique, informatique ou technique selon les conditions publiées par l'IIT.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 667,
          "modalitesPaiement": "Source : https://iit.tn/licence-genie-logiciel-et-systheme-dinformation/ (consultée le 06/12/2026). Montant affiché : 667 TND/9 mois. Hypothèse de 9 mensualités : mois 667.00 TND ; trimestre (3 mois) 2001.00 TND ; semestre (50 % année) 3001.50 TND ; année 6003.00 TND ; année avec remise de 5 % 5702.85 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 6502.85 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 189,
          "modalitesPaiement": "Source : https://iit.tn/licence-genie-logiciel-et-systheme-dinformation/ (consultée le 06/12/2026). Montant affiché : 189 EUR/9 mois. Hypothèse de 9 mensualités : mois 189.00 EUR ; trimestre (3 mois) 567.00 EUR ; semestre (50 % année) 850.50 EUR ; année 1701.00 EUR ; année avec remise de 5 % 1615.95 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2415.95 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ],
      "specialites": [
        {
          "nom": "Génie Logiciel et Système d'Information",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "matieres": [
                {
                  "code": "IIT-GLSI-ALG1",
                  "nom": "Algèbre 1",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-ANA1",
                  "nom": "Analyse 1",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-ALGO1",
                  "nom": "Algorithmique et structure de données",
                  "semestre": 1,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-PROG1",
                  "nom": "Atelier de programmation 1",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-OS1",
                  "nom": "Système d’exploitation 1",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S1-06",
                  "nom": "Systèmes Logiques & Architecture des ordinateurs",
                  "semestre": 1,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S1-07",
                  "nom": "Logique formelle",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S1-08",
                  "nom": "Technologies Multimédias",
                  "semestre": 1,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S1-09",
                  "nom": "Anglais 1",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S1-10",
                  "nom": "Techniques de communication 1",
                  "semestre": 1,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-01",
                  "nom": "Algèbre 2",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-02",
                  "nom": "Analyse 2",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-03",
                  "nom": "Algorithmique, structure de données et complexité",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-04",
                  "nom": "Atelier de programmation 2",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-PY",
                  "nom": "Programmation Python",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-06",
                  "nom": "Système d’exploitation 2",
                  "semestre": 2,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-RESEAUX",
                  "nom": "Fondements des réseaux",
                  "semestre": 2,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-BDD1",
                  "nom": "Fondements des bases de données",
                  "semestre": 2,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-09",
                  "nom": "Anglais 2",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-10",
                  "nom": "Techniques de communication 2",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                },
                {
                  "code": "IIT-GLSI-S2-11",
                  "nom": "Culture et Compétences Numériques",
                  "semestre": 2,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 1. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Visuel vérifié, validité à confirmer"
                }
              ],
              "description": "Plan officiel GLSI ; validité pour la promotion : À vérifier."
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "matieres": [
                {
                  "code": "IIT-GLSI-PROB",
                  "nom": "Probabilité et statistique",
                  "semestre": 3,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S3-02",
                  "nom": "Théorie des langages et des Automates",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S3-03",
                  "nom": "Graphes et optimisation",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-CSI",
                  "nom": "Conception des Systèmes d’Information",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-JAVA",
                  "nom": "Programmation Java",
                  "semestre": 3,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-IDB",
                  "nom": "Ingénierie des Bases de Données",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S3-07",
                  "nom": "Services des Réseaux",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S3-08",
                  "nom": "Anglais 3",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S3-09",
                  "nom": "Gestion d’entreprise",
                  "semestre": 3,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-GL",
                  "nom": "Problem Solving",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S3-11",
                  "nom": "Projet Tutoré",
                  "semestre": 3,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-01",
                  "nom": "Entrepôts de données",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-02",
                  "nom": "Administration des bases de données",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-03",
                  "nom": "Techniques d’indexation et multimédia",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-WEB",
                  "nom": "Technologies et programmation web",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-05",
                  "nom": "Techniques de compilation",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-TEST",
                  "nom": "Tests des logiciels (Certification ISTQB)",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-IA",
                  "nom": "Fondements de l’intelligence artificielle",
                  "semestre": 4,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-08",
                  "nom": "Anglais 4",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-09",
                  "nom": "Droit informatique, protection des données et éthique",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-10",
                  "nom": "Projet fédéré",
                  "semestre": 4,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S4-11",
                  "nom": "Game development",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-DOTNET",
                  "nom": "Programmation .NET",
                  "semestre": 4,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 2. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                }
              ],
              "description": "Plan officiel GLSI ; validité pour la promotion : À vérifier."
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "matieres": [
                {
                  "code": "IIT-GLSI-BIGDATA",
                  "nom": "Framework et technologies Big Data",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-CLOUD",
                  "nom": "Virtualisation et Cloud",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-MOBILE",
                  "nom": "Développement Mobile",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-DIST",
                  "nom": "Développement applications réparties",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-ML",
                  "nom": "Machine Learning",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S5-06",
                  "nom": "Sécurité informatique",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-SOA",
                  "nom": "Architecture SOA et services web",
                  "semestre": 5,
                  "credits": 4,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S5-08",
                  "nom": "Anglais 5",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S5-09",
                  "nom": "Entreprenariat",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S5-10",
                  "nom": "Préparation à l’environnement professionnel",
                  "semestre": 5,
                  "credits": 2,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-S5-11",
                  "nom": "Framework Web",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-BI",
                  "nom": "Business Intelligence",
                  "semestre": 5,
                  "credits": 3,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                },
                {
                  "code": "IIT-GLSI-PFE",
                  "nom": "Projet de fin d’étude",
                  "semestre": 6,
                  "credits": 30,
                  "coefficient": null,
                  "description": "Source : https://iit.tn/wp-content/uploads/2025/08/Plan_EtudeLicence-Info-1.pdf — page 3. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne. Texte PDF lu, contrôle visuel de la page à faire avant import"
                }
              ],
              "description": "Plan officiel GLSI ; validité pour la promotion : À vérifier."
            }
          ]
        }
      ]
    },
    {
      "nom": "Mastère Industrie V4.0",
      "description": "Mastère orienté Industrie 4.0, IoT, systèmes cyber-physiques, réalité virtuelle, Cloud et Big Data. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans",
      "prerequis": "Licence.",
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 556,
          "modalitesPaiement": "Source : https://iit.tn/mastere/ (consultée le 06/12/2026). Montant affiché : 556 TND/9 mois. Hypothèse de 9 mensualités : mois 556.00 TND ; trimestre (3 mois) 1668.00 TND ; semestre (50 % année) 2502.00 TND ; année 5004.00 TND ; année avec remise de 5 % 4753.80 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 5553.80 TND. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 234,
          "modalitesPaiement": "Source : https://iit.tn/mastere/ (consultée le 06/12/2026). Montant affiché : 234 EUR/9 mois. Hypothèse de 9 mensualités : mois 234.00 EUR ; trimestre (3 mois) 702.00 EUR ; semestre (50 % année) 1053.00 EUR ; année 2106.00 EUR ; année avec remise de 5 % 2000.70 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 2800.70 EUR. Majoration annuelle de 5 % dès année 2. Remise conditionnée au paiement intégral dès inscription : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, nombre exact de mensualités, échéances, renouvellement des droits et arrondis : À vérifier."
        }
      ]
    }
  ],
  "ISA": [
    {
      "nom": "Architecture",
      "description": "Cursus Architecture de l'International School of Architecture (ISA), département architecture de l'IIT. Deux cycles (2 puis 4 ans), diplôme national d’architecte. Contact : hager.bejaoui@iit.ens.tn. Source : https://iit.tn/architecture-2/. Plan d'études des années 1 à 5 : classeur fourni « Plan d'études architecture.xlsx » ; année 6 et validité du plan : à confirmer.",
      "niveau": "Architecture",
      "duree": "6 ans",
      "admission": "Préinscription et entretien, puis dépôt auprès de la scolarité : copie CIN ou passeport, diplôme du bac, relevé de notes du bac, trois enveloppes, trois photos et règlement intérieur signé. Source : https://iit.tn/architecture-2/. Calendrier et admission en année supérieure : À vérifier.",
      "prerequis": "Baccalauréat pour l'accès en première année, selon les conditions publiées par l'ISA.",
      "specialites": [
        {
          "nom": "Architecture",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "description": "Plan fourni : Plan d’études architecture.xlsx, onglet 1ère année. 15 modules listés, options comprises. Validité à confirmer. Total source : 60 crédits, 884 h présentiel. Ratio VH/Cr en erreur #REF! (non importé).",
              "matieres": [
                {
                  "code": "ISA-ARCH-A1-01",
                  "nom": "Atelier d'architecture 1",
                  "credits": 14,
                  "semestre": null,
                  "coefficient": 14,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe : 18. Période source : A. Volume horaire présentiel : 260 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 4. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-02",
                  "nom": "Dessin Technique",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe : 18. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 6. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-03",
                  "nom": "Design & creation",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": 2,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe : 16. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 7. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-04",
                  "nom": "Arts Plastiques - Volume & Couleur",
                  "credits": 5,
                  "semestre": null,
                  "coefficient": 5,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe : 16. Période source : A. Volume horaire présentiel : 78 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 8. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-05",
                  "nom": "Arts Plastiques - Dessin & Techniques de rendu",
                  "credits": 5,
                  "semestre": null,
                  "coefficient": 5,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe : 16. Période source : A. Volume horaire présentiel : 78 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 9. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-06",
                  "nom": "Perspective & Géométrie descriptive 1",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe : 16. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 10. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-07",
                  "nom": "Mathématiques",
                  "credits": 2,
                  "semestre": 2,
                  "coefficient": 2,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 9. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 11. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-08",
                  "nom": "Physique du bâtiment",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 9. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 12. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-09",
                  "nom": "Construction générale 1",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 9. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 13. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-10",
                  "nom": "Anglais de communication",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM 4: Communication. Coefficient du groupe : 6. Période source : A. Volume horaire présentiel : 39 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 14. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-11",
                  "nom": "Français de communication",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM 4: Communication. Coefficient du groupe : 6. Période source : A. Volume horaire présentiel : 39 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 15. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-12",
                  "nom": "Histoire de l'art et de l'architecture 1",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 11. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 16. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-13",
                  "nom": "Théorie de l'architecture 1",
                  "credits": 3,
                  "semestre": 1,
                  "coefficient": 3,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 11. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 17. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-14",
                  "nom": "Environnement naturel et bâti",
                  "credits": 3,
                  "semestre": 2,
                  "coefficient": 3,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 11. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 18. Code interne."
                },
                {
                  "code": "ISA-ARCH-A1-15",
                  "nom": "Initiation au paysage et au design urbain",
                  "credits": 2,
                  "semestre": 1,
                  "coefficient": 2,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 11. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 1ère année, ligne 19. Code interne."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan fourni : Plan d’études architecture.xlsx, onglet 2ème année. 15 modules listés, options comprises. Validité à confirmer. Total source : 60 crédits, 884 h présentiel. Ratio VH/Cr en erreur #REF! (non importé).",
              "matieres": [
                {
                  "code": "ISA-ARCH-A2-01",
                  "nom": "Atelier d'architecture 2",
                  "credits": 14,
                  "semestre": null,
                  "coefficient": 14,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe : 14. Période source : A. Volume horaire présentiel : 260 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 4. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-02",
                  "nom": "Expression plastique",
                  "credits": 6,
                  "semestre": null,
                  "coefficient": 6,
                  "description": "Groupe : GM2: Techniques de Représentation. Coefficient du groupe : 14. Période source : A. Volume horaire présentiel : 104 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 6. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-03",
                  "nom": "DAO",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM2: Techniques de Représentation. Coefficient du groupe : 14. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 7. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-04",
                  "nom": "Perspective & Géometrie descriptive 2",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM2: Techniques de Représentation. Coefficient du groupe : 14. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 8. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-05",
                  "nom": "RDM",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 12. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 9. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-06",
                  "nom": "Construction générale 2",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 12. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 10. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-07",
                  "nom": "Matériaux",
                  "credits": 2,
                  "semestre": 3,
                  "coefficient": 2,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 12. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 11. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-08",
                  "nom": "Typologie des structures",
                  "credits": 2,
                  "semestre": 4,
                  "coefficient": 2,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe : 12. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 12. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-09",
                  "nom": "Anglais de communication 2",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM 4: Communication. Coefficient du groupe : 4. Période source : A. Volume horaire présentiel : 39 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 13. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-10",
                  "nom": "Français de communication 2",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM 4: Communication. Coefficient du groupe : 4. Période source : A. Volume horaire présentiel : 39 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 14. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-11",
                  "nom": "Histoire de l'art et de l'architecture 2",
                  "credits": 4,
                  "semestre": null,
                  "coefficient": 4,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 10. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 15. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-12",
                  "nom": "Théorie de l'architecture 2",
                  "credits": 2,
                  "semestre": 3,
                  "coefficient": 2,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 10. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 16. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-13",
                  "nom": "Initiation à l'anthropologie at aux sciences sociales",
                  "credits": 2,
                  "semestre": 4,
                  "coefficient": 2,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 10. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 17. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-14",
                  "nom": "Climatologie et approches durables",
                  "credits": 2,
                  "semestre": 4,
                  "coefficient": 2,
                  "description": "Groupe : GM5: Sciences humaines et environnementales. Coefficient du groupe : 10. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 18. Code interne."
                },
                {
                  "code": "ISA-ARCH-A2-15",
                  "nom": "Voyage d'étude 1",
                  "credits": 6,
                  "semestre": 4,
                  "coefficient": 6,
                  "description": "Groupe : GM6: Voyage d'étude. Coefficient du groupe : 6. Période source : S2. Volume horaire présentiel : 52 h. Semaines indiquées : 13. Source : Plan d’études architecture.xlsx, onglet 2ème année, ligne 19. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan fourni : Plan d’études architecture.xlsx, onglet 3ème année. 17 modules listés, options comprises. Validité à confirmer. Total source : 819 h présentiel ; crédits absents et coefficients #REF!.",
              "matieres": [
                {
                  "code": "ISA-ARCH-A3-01",
                  "nom": "Atelier d'architecture 3",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 208 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 4. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-02",
                  "nom": "Expression plastique",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 5. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-03",
                  "nom": "DAO- Initiation à la méthodologie BIM",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 78 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 6. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-04",
                  "nom": "Photographie",
                  "credits": null,
                  "semestre": 6,
                  "coefficient": null,
                  "description": "Groupe : GM2: Techniques de représentation. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 7. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-05",
                  "nom": "Technologie de construction",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 8. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-06",
                  "nom": "Systèmes d'énergie durables",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 9. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-07",
                  "nom": "VRD",
                  "credits": null,
                  "semestre": 5,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 10. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-08",
                  "nom": "Sols et fondations",
                  "credits": null,
                  "semestre": 6,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 11. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-09",
                  "nom": "Détails d'architecture",
                  "credits": null,
                  "semestre": 5,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 12. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-10",
                  "nom": "Histoire de l'art et de l'architecture  3",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM4:  Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 13. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-11",
                  "nom": "Histoire et théorie de l'urbanisme",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM4:  Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 14. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-12",
                  "nom": "Urbanisme et développement économique",
                  "credits": null,
                  "semestre": 5,
                  "coefficient": null,
                  "description": "Groupe : GM4:  Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 15. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-13",
                  "nom": "Techniques de communication 1",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM4:  Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 39 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 16. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-14",
                  "nom": "Initiation au droit général",
                  "credits": null,
                  "semestre": 6,
                  "coefficient": null,
                  "description": "Groupe : GM5: Droit et gestion. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 17. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-15",
                  "nom": "Droit de la construction et de l'urbanisme",
                  "credits": null,
                  "semestre": 5,
                  "coefficient": null,
                  "description": "Groupe : GM5: Droit et gestion. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 18. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-16",
                  "nom": "Métré et pièces écrites",
                  "credits": null,
                  "semestre": 5,
                  "coefficient": null,
                  "description": "Groupe : GM5: Droit et gestion. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 19. Code interne."
                },
                {
                  "code": "ISA-ARCH-A3-17",
                  "nom": "Normes de sécurités des biens et des personnes",
                  "credits": null,
                  "semestre": 6,
                  "coefficient": null,
                  "description": "Groupe : GM6: Study Trip. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 3ème année, ligne 20. Code interne."
                }
              ]
            },
            {
              "nom": "4ème année",
              "annee": 4,
              "description": "Plan fourni : Plan d’études architecture.xlsx, onglet 4ème année. 20 modules listés, options comprises. Validité à confirmer. Total source : 780 h présentiel avec choix de deux options parmi trois ; 806 h si toutes les options sont additionnées. Crédits non renseignés.",
              "matieres": [
                {
                  "code": "ISA-ARCH-A4-01",
                  "nom": "Atelier d'architeture 4",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 156 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 4. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-02",
                  "nom": "DAO - Méthodologie BIM",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM2: Techniques de Représentation. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 5. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-03",
                  "nom": "Image de synthèse",
                  "credits": null,
                  "semestre": 7,
                  "coefficient": null,
                  "description": "Groupe : GM2: Techniques de Représentation. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 6. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-04",
                  "nom": "Equipement du bâtiment - les fluides",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 7. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-05",
                  "nom": "Equipement du bâtiment - l'électricité",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 8. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-06",
                  "nom": "Organisation de chantier",
                  "credits": null,
                  "semestre": 7,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 9. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-07",
                  "nom": "Traitement del'enveloppe",
                  "credits": null,
                  "semestre": 8,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 10. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-08",
                  "nom": "Acoustique",
                  "credits": null,
                  "semestre": 8,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 11. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-09",
                  "nom": "Pathologie de la construction",
                  "credits": null,
                  "semestre": 7,
                  "coefficient": null,
                  "description": "Groupe : GM3: Sciences & Technologies. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 12. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-10",
                  "nom": "Histoire de l'art et de l'architecture 4",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM4: Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : A. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 13. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-11",
                  "nom": "Protection du patrimoine bâti",
                  "credits": null,
                  "semestre": 7,
                  "coefficient": null,
                  "description": "Groupe : GM4: Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 14. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-12",
                  "nom": "Etude d'impact sur l'environnement",
                  "credits": null,
                  "semestre": 8,
                  "coefficient": null,
                  "description": "Groupe : GM4: Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 15. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-13",
                  "nom": "Techiques de communication 2",
                  "credits": null,
                  "semestre": 8,
                  "coefficient": null,
                  "description": "Groupe : GM4: Sciences humaines et environnementales. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 16. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-14",
                  "nom": "Législation des marchés publics",
                  "credits": null,
                  "semestre": 7,
                  "coefficient": null,
                  "description": "Groupe : GM5: Droit et Gestion. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 17. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-15",
                  "nom": "Ethique professionnelle",
                  "credits": null,
                  "semestre": 8,
                  "coefficient": null,
                  "description": "Groupe : GM5: Droit et Gestion. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 18. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-16",
                  "nom": "Responsabilité juridique",
                  "credits": null,
                  "semestre": 7,
                  "coefficient": null,
                  "description": "Groupe : GM5: Droit et Gestion. Coefficient du groupe non exploitable ou non renseigné. Période source : S1. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 19. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-17",
                  "nom": "Prompt Engeneering",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM6: Modules optionnels*. Coefficient du groupe non exploitable ou non renseigné. Période source : OP.S1/S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Option : choisir 2 modules parmi 3 dans GM6. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 20. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-18",
                  "nom": "RA -VR appliqué à l'architecture et au Patrimoine",
                  "credits": null,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM6: Modules optionnels*. Coefficient du groupe non exploitable ou non renseigné. Période source : OP.S1/S2. Volume horaire présentiel : 26 h. Option : choisir 2 modules parmi 3 dans GM6. Crédits non renseignés ou non exploitables. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 21. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-19",
                  "nom": "Gestion de projet et planification stratégique",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM6: Modules optionnels*. Coefficient du groupe non exploitable ou non renseigné. Période source : OP.S1/S2. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Option : choisir 2 modules parmi 3 dans GM6. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 22. Code interne."
                },
                {
                  "code": "ISA-ARCH-A4-20",
                  "nom": "Voyage d'étude 2",
                  "credits": null,
                  "semestre": 8,
                  "coefficient": null,
                  "description": "Groupe : GM7: Voyage d'étude. Coefficient du groupe non exploitable ou non renseigné. Période source : S2. Volume horaire présentiel : 52 h. Semaines indiquées : 26. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 4ème année, ligne 23. Code interne."
                }
              ]
            },
            {
              "nom": "5ème année",
              "annee": 5,
              "description": "Plan fourni : Plan d’études architecture.xlsx, onglet 5ème année xxx. 18 modules listés, options comprises. Validité à confirmer. Total source : 60 crédits, 1686 h total dont 481 h présentiel ; choix GM5 (2/4) et GM6 (2/3). Les totaux affichés ne se réconcilient pas tous avec les lignes : à vérifier, ne pas sommer toutes les options.",
              "matieres": [
                {
                  "code": "ARCH 05 101 S",
                  "nom": "Atelier d'architecture 5",
                  "credits": 8,
                  "semestre": null,
                  "coefficient": 8,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe : 9. Période semestrielle non précisée. Volume horaire présentiel : 104 h. Semaines indiquées : 13. Volume total : 208 h. Volume non présentiel : 104 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 4. Code source."
                },
                {
                  "code": "ARCH 05 102 S",
                  "nom": "Initiation à la méthodologie du mémoire d'architecture",
                  "credits": 1,
                  "semestre": null,
                  "coefficient": 1,
                  "description": "Groupe : GM1: Méthodologie du projet architectural. Coefficient du groupe : 9. Période semestrielle non précisée. Volume horaire présentiel : 13 h. Semaines indiquées : 13. Volume total : 26 h. Volume non présentiel : 13 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 6. Code source."
                },
                {
                  "code": "ARCH 05 103 S",
                  "nom": "Nouvelles technologies en architecture",
                  "credits": 1,
                  "semestre": null,
                  "coefficient": 1,
                  "description": "Groupe : GM2: Sciences & Technologies. Coefficient du groupe : 2. Période semestrielle non précisée. Volume horaire présentiel : 19.5 h. Semaines indiquées : 13. Volume total : 26 h. Volume non présentiel : 6.5 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 7. Code source."
                },
                {
                  "code": "ARCH 05 104 S",
                  "nom": "Systèmes d'énergies du bâtiment",
                  "credits": 1,
                  "semestre": null,
                  "coefficient": 1,
                  "description": "Groupe : GM2: Sciences & Technologies. Coefficient du groupe : 2. Période semestrielle non précisée. Volume horaire présentiel : 19.5 h. Semaines indiquées : 13. Volume total : 26 h. Volume non présentiel : 6.5 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 8. Code source."
                },
                {
                  "code": "ARCH 05 105 S",
                  "nom": "Architecture et règlementation urbaine",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM3: Droit et Gestion. Coefficient du groupe : 5. Période semestrielle non précisée. Volume horaire présentiel : 39 h. Semaines indiquées : 13. Volume total : 78 h. Volume non présentiel : 39 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 9. Code source."
                },
                {
                  "code": "ARCH 05 106 S",
                  "nom": "Infrastructure et logistique urbaine",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM3: Droit et Gestion. Coefficient du groupe : 5. Période semestrielle non précisée. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Volume total : 52 h. Volume non présentiel : 26 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 10. Code source."
                },
                {
                  "code": "ARCH 05 107 S",
                  "nom": "Techniques de communication 3",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM4: Communication. Coefficient du groupe : 4. Période semestrielle non précisée. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Volume total : 52 h. Volume non présentiel : 26 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 11. Code source."
                },
                {
                  "code": "ARCH 05 108 S",
                  "nom": "Techniques d'enquête",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM4: Communication. Coefficient du groupe : 4. Période semestrielle non précisée. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Volume total : 52 h. Volume non présentiel : 26 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 12. Code source."
                },
                {
                  "code": "ARCH 05 109 S",
                  "nom": "Mode de représentation: BIM (Revit)",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM5 *: Séminaires optionnels 1. Coefficient du groupe : 6. Période semestrielle non précisée. Volume horaire présentiel : 39 h. Semaines indiquées : 13. Volume total : 78 h. Volume non présentiel : 39 h. Option GM5 : choisir 2 modules parmi 4. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 14. Code source."
                },
                {
                  "code": "ARCH 05 110 S",
                  "nom": "Critique architecturale",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM5 *: Séminaires optionnels 1. Coefficient du groupe : 6. Période semestrielle non précisée. Volume horaire présentiel : 39 h. Semaines indiquées : 13. Volume total : 78 h. Volume non présentiel : 39 h. Option GM5 : choisir 2 modules parmi 4. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 15. Code source."
                },
                {
                  "code": "ARCH 05 111 S",
                  "nom": "Architecture en milieux sensibles et zones spécifiques",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM5 *: Séminaires optionnels 1. Coefficient du groupe : 6. Période semestrielle non précisée. Volume horaire présentiel : 39 h. Semaines indiquées : 13. Volume total : 78 h. Volume non présentiel : 39 h. Option GM5 : choisir 2 modules parmi 4. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 16. Code source."
                },
                {
                  "code": "ARCH 05 112 S",
                  "nom": "Architecture vernaculaire",
                  "credits": null,
                  "semestre": null,
                  "coefficient": null,
                  "description": "Groupe : GM5 *: Séminaires optionnels 1. Coefficient du groupe : 6. Période semestrielle non précisée. Volume horaire présentiel : 39 h. Semaines indiquées : 13. Volume total : 78 h. Volume non présentiel : 39 h. Option GM5 : choisir 2 modules parmi 4. Crédits non renseignés ou non exploitables. Coefficient non renseigné ou non exploitable. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 17. Code source."
                },
                {
                  "code": "ARCH 05 113 S",
                  "nom": "Cités, territoires et paysage (optional) - en ligne par visio- conférence",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM6 **: Modules optionnels 2. Coefficient du groupe : 4. Période semestrielle non précisée. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Volume total : 52 h. Volume non présentiel : 26 h. Option GM6 : choisir 2 modules parmi 3. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 18. Code source."
                },
                {
                  "code": "ARCH 05 114 S",
                  "nom": "Rendu professionnel - intelligende Artificielle",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM6 **: Modules optionnels 2. Coefficient du groupe : 4. Période semestrielle non précisée. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Volume total : 52 h. Volume non présentiel : 26 h. Option GM6 : choisir 2 modules parmi 3. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 19. Code source."
                },
                {
                  "code": "ARCH 05 115 S",
                  "nom": "Smart Cities (option)",
                  "credits": 2,
                  "semestre": null,
                  "coefficient": 2,
                  "description": "Groupe : GM6 **: Modules optionnels 2. Coefficient du groupe : 4. Période semestrielle non précisée. Volume horaire présentiel : 26 h. Semaines indiquées : 13. Volume total : 52 h. Volume non présentiel : 26 h. Option GM6 : choisir 2 modules parmi 3. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 20. Code source."
                },
                {
                  "code": "ARCH 05 201 S",
                  "nom": "Stage pratique de 1er cycle",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM7: Stages et Mémoires. Coefficient du groupe : 30. Période semestrielle non précisée. Volume horaire présentiel non renseigné. Semaines indiquées : 13. Volume total : 75 h. Volume non présentiel : 75 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 21. Code source."
                },
                {
                  "code": "ARCH 05 202 S",
                  "nom": "Stage pratique de 2nd cycle",
                  "credits": 3,
                  "semestre": null,
                  "coefficient": 3,
                  "description": "Groupe : GM7: Stages et Mémoires. Coefficient du groupe : 30. Période semestrielle non précisée. Volume horaire présentiel non renseigné. Semaines indiquées : 13. Volume total : 75 h. Volume non présentiel : 75 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 22. Code source."
                },
                {
                  "code": "ARCH 05 203 S",
                  "nom": "Mémoire d'architecture",
                  "credits": 24,
                  "semestre": null,
                  "coefficient": 24,
                  "description": "Groupe : GM7: Stages et Mémoires. Coefficient du groupe : 30. Période semestrielle non précisée. Volume horaire présentiel non renseigné. Semaines indiquées : 13. Volume total : 600 h. Volume non présentiel : 600 h. Source : Plan d’études architecture.xlsx, onglet 5ème année xxx, ligne 23. Code source."
                }
              ]
            },
            {
              "nom": "6ème année - Stage professionnel",
              "annee": 6,
              "description": " Plan détaillé : À vérifier auprès de la direction des études."
            }
          ]
        }
      ],
      "tarifs": [
        {
          "libelle": "Scolarité année 1 — national (TND/mois, indicatif)",
          "montant": 776,
          "modalitesPaiement": "Source : https://iit.tn/architecture-2/ (06/12/2026). Montant affiché : 776.00 TND/9 mois. Hypothèse de 9 mensualités : mois 776.00 TND ; trimestre (3 mois) 2328.00 TND ; semestre (50 % année) 3492.00 TND ; année 6984.00 TND ; année avec remise de 5 % 6634.80 TND ; droits inscription 800 TND en supplément ; total année 1 avec remise et inscription 7434.80 TND. Majoration annuelle de 5 % jusqu'à l'année 4 ; années 4 à 6 stables. Remise si paiement intégral dès inscription. Source règles : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, arrondis, échéances et renouvellement des droits : À vérifier."
        },
        {
          "libelle": "Scolarité année 1 — international (EUR/mois, indicatif)",
          "montant": 278,
          "modalitesPaiement": "Source : https://iit.tn/architecture-2/ (06/12/2026). Montant affiché : 278.00 EUR/9 mois. Hypothèse de 9 mensualités : mois 278.00 EUR ; trimestre (3 mois) 834.00 EUR ; semestre (50 % année) 1251.00 EUR ; année 2502.00 EUR ; année avec remise de 5 % 2376.90 EUR ; droits inscription 800 EUR en supplément ; total année 1 avec remise et inscription 3176.90 EUR. Majoration annuelle de 5 % jusqu'à l'année 4 ; années 4 à 6 stables. Remise si paiement intégral dès inscription. Source règles : https://iit.tn/test/procedure-et-frais-dinscription/. Équivalents calculés, pas échéancier contractuel. Validité, arrondis, échéances et renouvellement des droits : À vérifier."
        }
      ]
    }
  ],
  "ISB": [
    {
      "nom": "Licence in Business Administration",
      "description": "Licence en administration des affaires enseignée en anglais. Durée 3 ans ; 180 crédits annoncés. Source : https://isb.tn/program-lba/. Le site affiche une rentrée en septembre et une date limite au 15 septembre, année de validité : À vérifier. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat, bons résultats et niveau en anglais et mathématiques ; admission sous réserve de la commission. Source : https://isb.tn/program-lba/.",
      "prerequis": "Baccalauréat.",
      "specialites": [
        {
          "nom": "Business Administration",
          "programmes": [
            {
              "nom": "Licence in Business Administration",
              "annee": 1,
              "description": "Plan d’études : https://isb.tn/program-lba/. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "ISB-LBA-S1-01",
                  "nom": "Principles of Management I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-02",
                  "nom": "Financial Accounting I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-03",
                  "nom": "Microeconomics",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-04",
                  "nom": "Mathematics I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-05",
                  "nom": "Introduction to law",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-06",
                  "nom": "Financial mathematics",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-07",
                  "nom": "Professional French I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-08",
                  "nom": "Study Skills",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S1-09",
                  "nom": "Digital Skills I",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-01",
                  "nom": "Principles of Management 2",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-02",
                  "nom": "Financial Accounting 2",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-03",
                  "nom": "Mathematics 2",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-04",
                  "nom": "Descriptive Statistics and Probability",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-05",
                  "nom": "Macroeconomics",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-06",
                  "nom": "Business Law",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-07",
                  "nom": "English",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S2-08",
                  "nom": "Computer Science II",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan d’études : https://isb.tn/program-lba/. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "ISB-LBA-S3-01",
                  "nom": "Fundamentals of Management",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-02",
                  "nom": "Managerial Accounting",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-03",
                  "nom": "Fundamentals of Marketing",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-04",
                  "nom": "Practical activities",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-05",
                  "nom": "English",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-06",
                  "nom": "Personal Development Planning",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-07",
                  "nom": "Taxation",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S3-08",
                  "nom": "Inductive Statistics",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-01",
                  "nom": "Fundamentals of HRM",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-02",
                  "nom": "Financial diagnosis",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-03",
                  "nom": "Production Management",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-04",
                  "nom": "Methodology of Elaboration of an Internship report",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-05",
                  "nom": "English",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-06",
                  "nom": "Professional Integration",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-07",
                  "nom": "Operations research",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S4-08",
                  "nom": "Business Economics",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan d’études : https://isb.tn/program-lba/. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "ISB-LBA-S5-01",
                  "nom": "Theory of organizations",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-02",
                  "nom": "Quantitative and qualitative Analysis",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-03",
                  "nom": "Project Management",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-04",
                  "nom": "Quality Management and Certification",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-05",
                  "nom": "Internship Defense",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-06",
                  "nom": "English",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-07",
                  "nom": "Leadership et Direction Skills",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-08",
                  "nom": "Knowledge Management",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S5-09",
                  "nom": "Work Law",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-01",
                  "nom": "Innovation Management and Entrepreneurship",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-02",
                  "nom": "Management of digital transformation and MIS",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-03",
                  "nom": "Strategic Management",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-04",
                  "nom": "Management Control",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-05",
                  "nom": "Project",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-06",
                  "nom": "English",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-07",
                  "nom": "Management software packages",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-08",
                  "nom": "Internationalization Strategic",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBA-S6-09",
                  "nom": "Business Strategy Games",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/program-lba/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        }
      ],
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 10712,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : License in Business Administration. Année du cursus : 1. Tarif TTC annuel : 10712. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 991, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 11248,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : License in Business Administration. Année du cursus : 2. Tarif TTC annuel : 11248. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 1045, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 (TTC/an)",
          "montant": 11809,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : License in Business Administration. Année du cursus : 3. Tarif TTC annuel : 11809. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 1101, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Licence in Business Intelligence",
      "description": "Licence en Business Intelligence, bilingue. Durée 3 ans ; 180 crédits annoncés. Source : https://isb.tn/business-intelligence/. Le site affiche une rentrée en septembre et une date limite au 15 septembre, année de validité : À vérifier. Le détail des crédits et la liste complète du semestre 6 sont à vérifier ; les nombres de cours annoncés et affichés sont incohérents. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat, bons résultats et niveau en anglais et mathématiques ; admission sous réserve de la commission. Source : https://isb.tn/business-intelligence/.",
      "prerequis": "Baccalauréat.",
      "specialites": [
        {
          "nom": "Business Intelligence",
          "programmes": [
            {
              "nom": "Licence in Business Intelligence",
              "annee": 1,
              "description": "Plan d’études : https://isb.tn/business-intelligence/. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "ISB-LBI-S1-01",
                  "nom": "Algorithmes et Structures de Données 1",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-02",
                  "nom": "Systèmes Logiques et Architecture des Ordinateurs",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-03",
                  "nom": "Systèmes d’Exploitation 1",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-04",
                  "nom": "Mathématiques : Python 1",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-05",
                  "nom": "Statistiques et Probabilités",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-06",
                  "nom": "Principes de Management",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-07",
                  "nom": "Comptabilité",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-08",
                  "nom": "Français 1",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-09",
                  "nom": "Communication Professionnelle",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-10",
                  "nom": "Compétences Numériques (PIX/C2i)",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-11",
                  "nom": "Programmation d’Événements",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S1-12",
                  "nom": "Travail Collaboratif",
                  "semestre": 1,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-01",
                  "nom": "Algorithmes et Structures de Données 2",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-02",
                  "nom": "Fondamentaux des Réseaux",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-03",
                  "nom": "Introduction aux Systèmes d’Exploitation",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-04",
                  "nom": "Algèbre",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-05",
                  "nom": "Logique Mathématique",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-06",
                  "nom": "Gestion Financière",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-07",
                  "nom": "Systèmes d’Information",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-08",
                  "nom": "Communication Professionnelle 2",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-09",
                  "nom": "Français 2",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-10",
                  "nom": "Résolution de Problèmes",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S2-11",
                  "nom": "C2i-2cn : Culture et Compétence Numérique",
                  "semestre": 2,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "description": "Plan d’études : https://isb.tn/business-intelligence/. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "ISB-LBI-S3-01",
                  "nom": "Programmation Orientée Objet",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-02",
                  "nom": "Programmation Web 1",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-03",
                  "nom": "Base de Données",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-04",
                  "nom": "Conception des Systèmes d’Information (UML)",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-05",
                  "nom": "Statistiques Inférentielles",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-06",
                  "nom": "Fondamentaux de l’Intelligence Artificielle",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-07",
                  "nom": "Économie Numérique",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-08",
                  "nom": "Marketing Numérique",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-09",
                  "nom": "Projet Professionnel Personnel",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-10",
                  "nom": "Éthique et Législation en Informatique",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-11",
                  "nom": "Gestion de Projet Logiciel",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S3-12",
                  "nom": "IoT",
                  "semestre": 3,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-01",
                  "nom": "Analyse et Extraction de Données",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-02",
                  "nom": "Programmation Web 2",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-03",
                  "nom": "Théorie des Graphes et Recherche Opérationnelle",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-04",
                  "nom": "Atelier d’Ingénierie Logicielle",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-05",
                  "nom": "Architecture Logicielle",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-06",
                  "nom": "Modélisation Multidimensionnelle et Entrepôt de Données",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-07",
                  "nom": "SGBD",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-08",
                  "nom": "Entrepreneuriat",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-09",
                  "nom": "Dépannage Personnel",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-10",
                  "nom": "Leadership",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-11",
                  "nom": "Analyse du Comportement des Utilisateurs",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S4-12",
                  "nom": "Réseaux Informatiques",
                  "semestre": 4,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            },
            {
              "nom": "3ème année",
              "annee": 3,
              "description": "Plan d’études : https://isb.tn/business-intelligence/. Options alternatives ; modalités de choix, crédits non publiés et validité : À vérifier.",
              "matieres": [
                {
                  "code": "ISB-LBI-S5-01",
                  "nom": "Fondamentaux de la Théorie de la Décision",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-02",
                  "nom": "Techniques de Prévision",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-03",
                  "nom": "Introduction aux Big Data et au Cloud",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-04",
                  "nom": "Dépannage Mobile",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-05",
                  "nom": "Fondamentaux de la Sécurité Informatique",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-06",
                  "nom": "Gestion des Technologies de l’Information",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-07",
                  "nom": "Conception et Évaluation des TB",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-08",
                  "nom": "Langages de Programmation BI Avancés",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-09",
                  "nom": "Psycho et Sociologie pour les Applications Média en Ligne",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-10",
                  "nom": "Gestion de Projet",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-11",
                  "nom": "Blockchain",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S5-12",
                  "nom": "E-Logistique",
                  "semestre": 5,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                },
                {
                  "code": "ISB-LBI-S6-01",
                  "nom": "Séminaires de Méthodologie",
                  "semestre": 6,
                  "credits": null,
                  "coefficient": null,
                  "description": "Type : Liste publiée ; statut obligatoire/optionnel à vérifier. Source : https://isb.tn/business-intelligence/. Validité du plan pour la promotion : À vérifier. Coefficient non communiqué. Code interne."
                }
              ]
            }
          ]
        }
      ],
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 7666,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : License In Business Intelligence. Année du cursus : 1. Tarif TTC annuel : 7666. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 687, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 8049,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : License In Business Intelligence. Année du cursus : 2. Tarif TTC annuel : 8049. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 725, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 (TTC/an)",
          "montant": 8450,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : License In Business Intelligence. Année du cursus : 3. Tarif TTC annuel : 8450. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 765, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Licence Nationale en Gestion",
      "description": "Licence nationale en gestion avec plusieurs parcours. Tarifs 2026-2027 documentés pour les quatre parcours Comptabilité, Marketing, Finance et Management uniquement ; autres parcours à confirmer. Deux années de tronc commun puis spécialisation en troisième année. Langue française, 180 crédits annoncés. Source : https://isb.tn/lng/. Liste exacte des parcours ouverts et validité : À vérifier. Parcours Supply Chain Management affiché ; correspondance avec « Logistique et production » et plan Comptabilité : À vérifier. S5 Marketing : À vérifier (doublon apparent du tronc commun S4 sur le site).",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Baccalauréat, résultats et niveau satisfaisants en anglais et mathématiques ; validation par la commission. Source : https://isb.tn/lng/.",
      "prerequis": "Baccalauréat.",
      "specialites": [
        {
          "nom": "Management",
          "programmes": [
            {
              "nom": "Management",
              "annee": 3,
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/lng/ ",
              "matieres": [
                {
                  "code": "ISB-LNG-MGT-S5-01",
                  "nom": "Théorie des Organisations",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-02",
                  "nom": "Analyses Quantitatives et Qualitatives",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-03",
                  "nom": "Management de Projet",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-04",
                  "nom": "Management de la Qualité et Certification",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-05",
                  "nom": "Élaboration et Validation du Rapport de Stage",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-06",
                  "nom": "Anglais 3",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-07",
                  "nom": "Leadership et Habiletés de Direction",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-08",
                  "nom": "Knowledge Management",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S5-09",
                  "nom": "Droit du Travail",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-01",
                  "nom": "Management de l’Innovation et Entrepreneuriat",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-02",
                  "nom": "Management de la Transformation Digitale et Système d’Information",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-03",
                  "nom": "Management Stratégique",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-04",
                  "nom": "Contrôle de Gestion",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-05",
                  "nom": "Projet Tutoré",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-06",
                  "nom": "Anglais 4",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-07",
                  "nom": "Utilisation des Progiciels de Gestion",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-08",
                  "nom": "Stratégie d’Internationalisation",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-MGT-S6-09",
                  "nom": "Jeux Interactifs pour Management d’Entreprises",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                }
              ]
            }
          ]
        },
        {
          "nom": "Comptabilité",
          "programmes": [
            {
              "nom": "Comptabilité",
              "annee": null,
              "description": "Parcours après les deux années communes ; plan détaillé et intitulé administratif : À vérifier. Source : https://isb.tn/lng/."
            }
          ]
        },
        {
          "nom": "Finance",
          "programmes": [
            {
              "nom": "Finance",
              "annee": 3,
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/lng/ ",
              "matieres": [
                {
                  "code": "ISB-LNG-FIN-S5-01",
                  "nom": "Gestion Financière Internationale",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-02",
                  "nom": "Gestion des Institutions Financières",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-03",
                  "nom": "Économétrie Appliquée à la Finance",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-04",
                  "nom": "Gestion de Portefeuille",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-05",
                  "nom": "Élaboration et Validation du Rapport de Stage",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-06",
                  "nom": "Anglais 3",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-07",
                  "nom": "Entrepreneuriat",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-08",
                  "nom": "Produits Dérivés et Risques Financiers",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S5-09",
                  "nom": "Analyse Quantitative et Qualitative",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-01",
                  "nom": "Ingénierie Financière et Montages Financiers",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-02",
                  "nom": "Politiques Financières de l’Entreprise",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-03",
                  "nom": "Contrôle de Gestion",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-04",
                  "nom": "Projet Tutoré",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-05",
                  "nom": "Anglais 4",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-06",
                  "nom": "Utilisation des Progiciels de Gestion",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-07",
                  "nom": "Théories Financières",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-FIN-S6-08",
                  "nom": "Business Game",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                }
              ]
            }
          ]
        },
        {
          "nom": "Logistique et production",
          "programmes": [
            {
              "nom": "Logistique et production",
              "annee": null,
              "description": "Parcours après les deux années communes ; plan détaillé et intitulé administratif : À vérifier. Source : https://isb.tn/lng/."
            }
          ]
        },
        {
          "nom": "Marketing",
          "programmes": [
            {
              "nom": "Marketing",
              "annee": 3,
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/lng/ S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé.",
              "matieres": [
                {
                  "code": "ISB-LNG-MKT-S6-01",
                  "nom": "Stratégies de Distribution",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-02",
                  "nom": "Communication Marketing",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-03",
                  "nom": "Analyse des Données Marketing",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-04",
                  "nom": "Projet Tutoré",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-05",
                  "nom": "Anglais 4",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-06",
                  "nom": "Utilisation de Progiciel de Gestion Intégré",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-07",
                  "nom": "Marketing International",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                },
                {
                  "code": "ISB-LNG-MKT-S6-08",
                  "nom": "Thèmes Spéciaux en Marketing",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. S5 Marketing répète le tronc commun S4 sur le site : à vérifier, non importé."
                }
              ]
            }
          ]
        },
        {
          "nom": "Ressources humaines",
          "programmes": [
            {
              "nom": "Ressources humaines",
              "annee": 3,
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/lng/ ",
              "matieres": [
                {
                  "code": "ISB-LNG-RH-S5-01",
                  "nom": "Théorie des Organisations",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-02",
                  "nom": "Psychologie des Organisations",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-03",
                  "nom": "Droit du Travail",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-04",
                  "nom": "Management de la Qualité et Certification",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-05",
                  "nom": "Élaboration et Validation du Rapport de Stage",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-06",
                  "nom": "Anglais 3",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-07",
                  "nom": "Entrepreneuriat",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S5-08",
                  "nom": "Leadership et Habiletés de Direction",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 5,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-01",
                  "nom": "Pratique de GRH des RH",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-02",
                  "nom": "Management Stratégique",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-03",
                  "nom": "Droit de la Sécurité Sociale",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-04",
                  "nom": "Système d’Information",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-05",
                  "nom": "Projet Tutoré",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-06",
                  "nom": "Anglais 4",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-07",
                  "nom": "Utilisation de Progiciel de Gestion",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-08",
                  "nom": "Audit Social",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-RH-S6-09",
                  "nom": "Stratégie Jeux d’Entreprises",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 6,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                }
              ]
            }
          ]
        },
        {
          "nom": "Tronc commun",
          "description": "Deux premières années communes ; pas une spécialité distincte.",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "matieres": [
                {
                  "code": "ISB-LNG-TC-S1-01",
                  "nom": "Principes de Gestion 1",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-02",
                  "nom": "Comptabilité Financière I",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-03",
                  "nom": "Microéconomie",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-04",
                  "nom": "Mathématique 1",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-05",
                  "nom": "Introduction au Droit",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-06",
                  "nom": "Mathématiques Financières",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-07",
                  "nom": "Français 1",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S1-08",
                  "nom": "Introduction à l’informatique",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-01",
                  "nom": "Principe de Gestion 2",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-02",
                  "nom": "Comptabilité Financière II",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-03",
                  "nom": "Mathématique 2",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-04",
                  "nom": "Statistique Descriptive et Calculs de Probabilité",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-05",
                  "nom": "Macroéconomie",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-06",
                  "nom": "Droit des Sociétés Commerciales",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-07",
                  "nom": "Français 2",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S2-08",
                  "nom": "Certificat en Informatique et Internet (C2I)",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                }
              ],
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/lng/ "
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "matieres": [
                {
                  "code": "ISB-LNG-TC-S3-01",
                  "nom": "Fondamentaux du Management",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-02",
                  "nom": "Comptabilité de Gestion",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-03",
                  "nom": "Fondamentaux du Marketing",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-04",
                  "nom": "Activités Pratiques",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-05",
                  "nom": "Anglais 1",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-06",
                  "nom": "Développement Personnel",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-07",
                  "nom": "Fiscalité",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S3-08",
                  "nom": "Statistique Inférentielle",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-01",
                  "nom": "Fondamentaux de la GRH",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-02",
                  "nom": "Diagnostic Financier",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-03",
                  "nom": "Gestion de la Production",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-04",
                  "nom": "Méthodologie d’Élaboration d’un Rapport de Stage",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-05",
                  "nom": "Anglais 2",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-06",
                  "nom": "Insertion à la Vie Professionnelle",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-07",
                  "nom": "Recherche Opérationnelle",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-LNG-TC-S4-08",
                  "nom": "Économie des Affaires",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/lng/. Code interne. Crédits et coefficient non communiqués. "
                }
              ],
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/lng/ "
            }
          ]
        }
      ],
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 — Licence nationale en Comptabilité (TTC/an)",
          "montant": 6551,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Comptabilité. Année du cursus : 1. Tarif TTC annuel : 6551. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 575, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 — Licence nationale en Comptabilité (TTC/an)",
          "montant": 6879,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Comptabilité. Année du cursus : 2. Tarif TTC annuel : 6879. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 608, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 — Licence nationale en Comptabilité (TTC/an)",
          "montant": 7222,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Comptabilité. Année du cursus : 3. Tarif TTC annuel : 7222. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 642, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 — Licence nationale en Marketing (TTC/an)",
          "montant": 6551,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Marketing. Année du cursus : 1. Tarif TTC annuel : 6551. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 575, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 — Licence nationale en Marketing (TTC/an)",
          "montant": 6879,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Marketing. Année du cursus : 2. Tarif TTC annuel : 6879. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 608, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 — Licence nationale en Marketing (TTC/an)",
          "montant": 7222,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Marketing. Année du cursus : 3. Tarif TTC annuel : 7222. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 642, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 — Licence nationale en Finance (TTC/an)",
          "montant": 6551,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Finance. Année du cursus : 1. Tarif TTC annuel : 6551. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 575, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 — Licence nationale en Finance (TTC/an)",
          "montant": 6879,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Finance. Année du cursus : 2. Tarif TTC annuel : 6879. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 608, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 — Licence nationale en Finance (TTC/an)",
          "montant": 7222,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Finance. Année du cursus : 3. Tarif TTC annuel : 7222. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 642, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 — Licence nationale en Managment (TTC/an)",
          "montant": 6551,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Managment. Année du cursus : 1. Tarif TTC annuel : 6551. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 575, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 — Licence nationale en Managment (TTC/an)",
          "montant": 6879,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Managment. Année du cursus : 2. Tarif TTC annuel : 6879. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 608, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 — Licence nationale en Managment (TTC/an)",
          "montant": 7222,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence nationale en Managment. Année du cursus : 3. Tarif TTC annuel : 7222. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 642, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Licence en Sciences Économiques - Business Economics",
      "description": "Licence nationale en Business Economics. Tarifs : À vérifier auprès du service financier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Admission selon les conditions publiées par l'ISB.",
      "prerequis": "Baccalauréat."
    },
    {
      "nom": "Licence en Sciences Économiques - Transport et Logistique",
      "description": "Licence en Transport et Logistique. Tarifs : À vérifier auprès du service financier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Admission selon les conditions publiées par l'ISB.",
      "prerequis": "Baccalauréat."
    },
    {
      "nom": "Licence Nationale en Droit des Affaires",
      "description": "Licence nationale en Droit des Affaires. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer.",
      "niveau": "Licence",
      "duree": "3 ans",
      "admission": "Admission selon les conditions publiées par l'ISB.",
      "prerequis": "Baccalauréat.",
      "specialites": [
        {
          "nom": "Droit des Affaires",
          "programmes": [
            {
              "nom": "Droit des Affaires",
              "annee": 1,
              "description": " Plan détaillé : À vérifier auprès de la direction des études."
            }
          ]
        },
        {
          "nom": "Droit Privé",
          "programmes": [
            {
              "nom": "Droit Privé",
              "annee": 1,
              "description": " Plan détaillé : À vérifier auprès de la direction des études."
            }
          ]
        }
      ],
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 6551,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence en Droit des affaire. Année du cursus : 1. Tarif TTC annuel : 6551. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 575, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 6878,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence en Droit des affaire. Année du cursus : 2. Tarif TTC annuel : 6878. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 608, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 3 (TTC/an)",
          "montant": 7221,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Licence en Droit des affaire. Année du cursus : 3. Tarif TTC annuel : 7221. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 642, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Mastère en Marketing Digital",
      "description": "Mastère professionnel en Marketing Digital. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans",
      "prerequis": "Licence.",
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 6823,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro Marketing Digital. Année du cursus : 1. Tarif TTC annuel : 6823. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 602, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 7164,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro Marketing Digital. Année du cursus : 2. Tarif TTC annuel : 7164. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 636, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Master in Business Administration (MBA)",
      "description": "MBA de l'International School of Business. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "MBA",
      "duree": "2 ans",
      "prerequis": "Licence ou diplôme admissible selon le programme.",
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 11769,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : MBA: Master in Business Administration. Année du cursus : 1. Tarif TTC annuel : 11769. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 1097, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 12357,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : MBA: Master in Business Administration. Année du cursus : 2. Tarif TTC annuel : 12357. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 1156, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Mastère en Comptabilité",
      "description": "Mastère professionnel en comptabilité. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier. Mastère professionnel en français, 120 crédits annoncés. Source : https://isb.tn/program-mpc/. Date de rentrée et validité : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans",
      "prerequis": "Licence en comptabilité. Source : https://isb.tn/program-mpc/.",
      "specialites": [
        {
          "nom": "Cursus Comptabilité",
          "programmes": [
            {
              "nom": "1ère année",
              "annee": 1,
              "matieres": [
                {
                  "code": "ISB-MPC-S1-01",
                  "nom": "Normes internationales d’information financière -1-",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-02",
                  "nom": "Évaluation et regroupements d’entreprises",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-03",
                  "nom": "Droit des sociétés commerciales approfondi",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-04",
                  "nom": "Fiscalité approfondie",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-05",
                  "nom": "Marchés financiers et évaluation des actifs",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-06",
                  "nom": "Contrôle de gestion (approfondi et stratégique)",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-07",
                  "nom": "Économie internationale",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S1-08",
                  "nom": "Anglais des affaires",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 1,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-01",
                  "nom": "Normes internationales d’information financière -2-",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-02",
                  "nom": "Audit financier et éthique professionnelle -1-",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-03",
                  "nom": "Droit des procédures collectives",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-04",
                  "nom": "Expertise judiciaire et arbitrage",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-05",
                  "nom": "Les avantages fiscaux",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-06",
                  "nom": "Ingénierie financière",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S2-07",
                  "nom": "Finance d’entreprise",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 2,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                }
              ],
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/program-mpc/ "
            },
            {
              "nom": "2ème année",
              "annee": 2,
              "matieres": [
                {
                  "code": "ISB-MPC-S3-01",
                  "nom": "Consolidation des états financiers",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-02",
                  "nom": "Audit financier et éthique professionnelle -2-",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-03",
                  "nom": "Commissariat (aux comptes et aux apports)",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-04",
                  "nom": "Droit pénal des affaires",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-05",
                  "nom": "Fiscalité internationale",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-06",
                  "nom": "Contrôle et contentieux en matière fiscale",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-07",
                  "nom": "Finance internationale",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S3-08",
                  "nom": "Stratégie de l’entreprise",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 3,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                },
                {
                  "code": "ISB-MPC-S4-01",
                  "nom": "Soutenance de mémoire de stage, PFE, Rapport de stage",
                  "credits": null,
                  "coefficient": null,
                  "semestre": 4,
                  "description": "Type : liste publiée ; caractère obligatoire à vérifier. Source : https://isb.tn/program-mpc/. Code interne. Crédits et coefficient non communiqués. "
                }
              ],
              "description": "Liste publiée ; crédits individuels, coefficients, options et validité : À vérifier. https://isb.tn/program-mpc/ "
            }
          ]
        }
      ],
      "admission": "Licence en comptabilité ; examen du dossier par la commission puis entretien. Source : https://isb.tn/program-mpc/.",
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 9552,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro en Comptabilité. Année du cursus : 1. Tarif TTC annuel : 9552. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 875, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 10029,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro en Comptabilité. Année du cursus : 2. Tarif TTC annuel : 10029. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 923, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Mastère Finance d'Entreprise et Ingénierie Financière",
      "description": "Mastère professionnel en finance d'entreprise et ingénierie financière. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans",
      "prerequis": "Licence ou maîtrise en gestion, finance ou comptabilité, ou diplôme équivalent.",
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 6806,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro Finance d'entreprise et Ingénierie Financière. Année du cursus : 1. Tarif TTC annuel : 6806. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 601, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 7146,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro Finance d'entreprise et Ingénierie Financière. Année du cursus : 2. Tarif TTC annuel : 7146. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 635, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Master of Science (MSc) in Digital Marketing",
      "description": "Master of Science in Digital Marketing. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "MSc",
      "duree": "2 ans",
      "prerequis": "Licence ou diplôme admissible selon le programme."
    },
    {
      "nom": "Master of Science (MSc) in Finance",
      "description": "Master of Science in Finance. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "MSc",
      "duree": "2 ans",
      "prerequis": "Licence ou diplôme admissible selon le programme."
    },
    {
      "nom": "Master in Business Law",
      "description": "Master in Business Law. Tarifs 2026-2027 : document ISB DC-RF-01 du 01/07/2026 ; voir les lignes tarifaires et leurs modalités. Devise à confirmer. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Master",
      "duree": "2 ans",
      "prerequis": "Licence ou diplôme admissible selon le programme.",
      "tarifs": [
        {
          "libelle": "Scolarité ISB 2026-2027 — année 1 (TTC/an)",
          "montant": 9792,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro Business Law. Année du cursus : 1. Tarif TTC annuel : 9792. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 899, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        },
        {
          "libelle": "Scolarité ISB 2026-2027 — année 2 (TTC/an)",
          "montant": 10281,
          "modalitesPaiement": "Source : Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01, version 01 du 01/07/2026. Intitulé source : Master pro Business Law. Année du cursus : 2. Tarif TTC annuel : 10281. Frais d’inscription affichés : 800. Échéancier affiché : 10 tranches mensuelles de 948, de septembre 2026 à juin 2027. Paiement intégral à l’inscription ; réduction de 5 % pour règlement intégral avant le 20/10/2026. Alternative : 4 échéances de 25 % (au plus tard une semaine avant les DS S1, avant les examens S1, avant les DS S2, avant les examens S2). Devise et articulation exacte entre tarif TTC, frais d’inscription, mensualités et assiette de la remise à confirmer ; montants repris tels quels, sans recalcul ni ajout des frais."
        }
      ]
    },
    {
      "nom": "Marketing des Produits et Services de Santé",
      "description": "Programme de mastère publié dans le catalogue de l'ISB. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans"
    },
    {
      "nom": "Marketing : Distribution et Relation Client",
      "description": "Programme de mastère publié dans le catalogue de l'ISB. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans"
    },
    {
      "nom": "Management et Marketing des Produits Agroalimentaires",
      "description": "Programme de mastère publié dans le catalogue de l'ISB. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans"
    },
    {
      "nom": "Audit Interne",
      "description": "Programme de mastère publié dans le catalogue de l'ISB. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans"
    },
    {
      "nom": "Finance Islamique",
      "description": "Programme de mastère publié dans le catalogue de l'ISB. Tarifs : À vérifier auprès du service financier. Conditions détaillées d’admission : À vérifier. Plan semestriel détaillé : À vérifier.",
      "niveau": "Mastère",
      "duree": "2 ans"
    }
  ]
};

// =========================================================
// ÉTABLISSEMENTS
// =========================================================

async function getOrCreateEtablissement(
  db: Prisma.TransactionClient,
  code: string,
  nom: string,
  description: string,
) {
  return db.etablissement.upsert({
    where: { code },
    update: { nom, description },
    create: { code, nom, description },
  });
}

// =========================================================
// MATIÈRES
// =========================================================

async function upsertMatiere(
  db: Prisma.TransactionClient,
  programmeId: number,
  matiereData: {
    code: string;
    nom: string;
    credits?: number | null;
    semestre?: number | null;
    coefficient?: number | null;
    description?: string;
  },
) {
  const matiere = await db.matiere.upsert({
    where: { code: matiereData.code },
    update: {
      nom: matiereData.nom,
      credits: matiereData.credits,
      description: matiereData.description ?? "Matière issue du plan d'études officiel publié par l'IIT.",
    },
    create: {
      code: matiereData.code,
      nom: matiereData.nom,
      credits: matiereData.credits,
      description: matiereData.description ?? "Matière issue du plan d'études officiel publié par l'IIT.",
    },
  });

  await db.programmeMatiere.upsert({
    where: {
      programmeId_matiereId: {
        programmeId,
        matiereId: matiere.id,
      },
    },
    update: {
      semestre: matiereData.semestre,
      coefficient: matiereData.coefficient ?? null,
    },
    create: {
      programmeId,
      matiereId: matiere.id,
      semestre: matiereData.semestre,
      coefficient: matiereData.coefficient ?? null,
    },
  });
}

// =========================================================
// FORMATIONS, CONDITIONS, PRÉREQUIS, TARIFS,
// SPÉCIALITÉS, PROGRAMMES ET MATIÈRES
// =========================================================

async function upsertFormation(
  db: Prisma.TransactionClient,
  etablissementId: number,
  data: FormationSeed,
) {
  let formation = await db.formation.findFirst({
    where: {
      etablissementId,
      nom: data.nom,
    },
  });

  if (formation) {
    formation = await db.formation.update({
      where: { id: formation.id },
      data: {
        description: data.description,
        niveau: data.niveau,
        duree: data.duree,
        statut: "PUBLIE",
      },
    });
  } else {
    formation = await db.formation.create({
      data: {
        etablissementId,
        nom: data.nom,
        description: data.description,
        niveau: data.niveau,
        duree: data.duree,
        statut: "PUBLIE",
      },
    });
  }

  // Archiver uniquement les valeurs historiques explicitement approuvées, sans supprimer les lignes.
  if (data.nom === "Architecture") {
    await db.tarif.updateMany({ where: { formationId: formation.id, libelle: "Frais de scolarité annuels - guide officiel", montant: 3300 }, data: { statutPublication: "ARCHIVE" } });
  }
  if (data.nom === "Cycle Préparatoire aux Études d'Ingénieurs") {
    await db.tarif.updateMany({ where: { formationId: formation.id, libelle: "Frais de scolarité annuels - tarif indicatif", montant: 2900 }, data: { statutPublication: "ARCHIVE" } });
  }
  if (data.nom === "Cycle Préparatoire aux Études d'Ingénieurs") await db.conditionAdmission.updateMany({ where: { formationId: formation.id, description: "Accès au cycle préparatoire selon les conditions d'admission publiées par l'IIT." }, data: { statutPublication: "ARCHIVE" } });
  if (data.nom === "Cycle Préparatoire aux Études d'Ingénieurs") { const old = await db.prerequis.findFirst({where: {formationId: formation.id, description: "Baccalauréat ou diplôme admis selon les conditions de l'IIT."}}); const current = await db.prerequis.findFirst({where: {formationId: formation.id, description: "Baccalauréat mathématiques, sciences expérimentales, informatique ou technique. Source : https://iit.tn/prepa/."}}); if (old && !current) await db.prerequis.update({where: {id: old.id}, data: {description: "Baccalauréat mathématiques, sciences expérimentales, informatique ou technique. Source : https://iit.tn/prepa/."}}); }
  if (data.nom === "Architecture") await db.conditionAdmission.updateMany({ where: { formationId: formation.id, description: "Admission en première année selon les conditions publiées par l'ISA." }, data: { statutPublication: "ARCHIVE" } });
  if (data.nom === "Licence in Business Administration") await db.conditionAdmission.updateMany({ where: { formationId: formation.id, description: "Baccalauréat." }, data: { statutPublication: "ARCHIVE" } });
  if (data.nom === "Licence in Business Intelligence") await db.conditionAdmission.updateMany({ where: { formationId: formation.id, description: "Admission selon les conditions publiées par l'ISB." }, data: { statutPublication: "ARCHIVE" } });

  if (data.nom === "Licence Nationale en Gestion") await db.conditionAdmission.updateMany({ where: { formationId: formation.id, description: "Admission selon les conditions publiées par l'ISB." }, data: { statutPublication: "ARCHIVE" } });
  if (data.nom === "Mastère en Comptabilité") { const old = await db.prerequis.findFirst({where: {formationId: formation.id, description: "Licence."}}); const current = await db.prerequis.findFirst({where: {formationId: formation.id, description: "Licence en comptabilité. Source : https://isb.tn/program-mpc/."}}); if (old && !current) await db.prerequis.update({where: {id: old.id}, data: {description: "Licence en comptabilité. Source : https://isb.tn/program-mpc/."}}); }
  // Conditions d'admission
  if (data.admission) {
    const existingAdmission =
      await db.conditionAdmission.findFirst({
        where: {
          formationId: formation.id,
          description: data.admission,
        },
      });

    if (existingAdmission) {
      await db.conditionAdmission.update({
        where: { id: existingAdmission.id },
        data: {
          statutPublication: "PUBLIE",
        },
      });
    } else {
      await db.conditionAdmission.create({
        data: {
          formationId: formation.id,
          description: data.admission,
          statutPublication: "PUBLIE",
        },
      });
    }
  }

  // Prérequis
  if (data.prerequis) {
    const existingPrerequis = await db.prerequis.findFirst({
      where: {
        formationId: formation.id,
        description: data.prerequis,
      },
    });

    if (existingPrerequis) {
      await db.prerequis.update({
        where: { id: existingPrerequis.id },
        data: {
          niveau: data.niveau,
        },
      });
    } else {
      await db.prerequis.create({
        data: {
          formationId: formation.id,
          description: data.prerequis,
          niveau: data.niveau,
        },
      });
    }
  }

  // Tarifs
  for (const tarif of data.tarifs ?? (data.tarif ? [data.tarif] : [])) {
    const existingTarif = await db.tarif.findFirst({
      where: {
        formationId: formation.id,
        libelle: tarif.libelle,
      },
    });

    if (existingTarif) {
      await db.tarif.update({
        where: { id: existingTarif.id },
        data: {
          montant: tarif.montant,
          modalitesPaiement: tarif.modalitesPaiement,
          statutPublication: "PUBLIE",
        },
      });
    } else {
      await db.tarif.create({
        data: {
          formationId: formation.id,
          libelle: tarif.libelle,
          montant: tarif.montant,
          modalitesPaiement: tarif.modalitesPaiement,
          statutPublication: "PUBLIE",
        },
      });
    }
  }

  // Spécialités
  for (const specialiteData of data.specialites ?? []) {
    let specialite = await db.specialite.findFirst({
      where: {
        formationId: formation.id,
        nom: specialiteData.nom,
      },
    });

    if (specialite) {
      specialite = await db.specialite.update({
        where: { id: specialite.id },
        data: {
          description: specialiteData.description,
        },
      });
    } else {
      specialite = await db.specialite.create({
        data: {
          formationId: formation.id,
          nom: specialiteData.nom,
          description: specialiteData.description,
        },
      });
    }

    // Programmes
    for (const programmeData of specialiteData.programmes ?? []) {
      let programme = await db.programme.findFirst({
        where: {
          specialiteId: specialite.id,
          nom: programmeData.nom,
        },
      });

      if (programme) {
        programme = await db.programme.update({
          where: { id: programme.id },
          data: {
            description: programmeData.description,
            annee: programmeData.annee,
          },
        });
      } else {
        programme = await db.programme.create({
          data: {
            specialiteId: specialite.id,
            nom: programmeData.nom,
            description: programmeData.description,
            annee: programmeData.annee,
          },
        });
      }

      // Matières du programme
      for (const matiere of programmeData.matieres ?? []) {
        await upsertMatiere(db, programme.id, matiere);
      }
    }
  }
}

// =========================================================
// RESPONSABLES_NAU
// =========================================================

async function seedResponsables(
  etablissements: Record<
    string,
    Awaited<ReturnType<typeof getOrCreateEtablissement>>
  >,
) {
  const responsables = [
    {
      code: "IIT",
      email: "responsable.nau.iit@gmail.com",
      prenom: "IIT",
      fonction: "Responsable_NAU",
      service: "NAU",
    },
    {
      code: "ISA",
      email: "responsable.nau.isa@gmail.com",
      prenom: "ISA",
      fonction: "Responsable_NAU",
      service: "NAU",
    },
    {
      code: "ISB",
      email: "responsable.nau.isb@gmail.com",
      prenom: "ISB",
      fonction: "Responsable_NAU",
      service: "NAU",
    },
  ];

  // Les secrets initiaux sont propres à chaque installation et établissement.
  // Aucun mot de passe ou rôle existant n'est remplacé par le seed.
  for (const data of responsables) {
    const etablissement = etablissements[data.code];
    if (!etablissement) {
      throw new Error(`Établissement introuvable : ${data.code}`);
    }
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      include: { responsable: true },
    });
    if (existing) {
      if (existing.role !== "RESPONSABLE" ||
          existing.responsable?.etablissementId !== etablissement.id) {
        throw new Error(`Compte existant incompatible : ${data.email}. Vérification manuelle nécessaire.`);
      }
      console.log(`ℹ️ Responsable ${data.email} déjà associé à ${data.code}. Aucun changement.`);
      continue;
    }
    const key = `RESPONSABLE_${data.code}_PASSWORD`;
    const password = process.env[key];
    if (!password || password.length < 12) {
      throw new Error(`Variable ${key} manquante ou invalide.`);
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          nom: "Responsable_NAU",
          prenom: data.prenom,
          role: "RESPONSABLE",
        },
      });
      await tx.responsable.create({
        data: {
          userId: user.id,
          etablissementId: etablissement.id,
          fonction: data.fonction,
          service: data.service,
        },
      });
    });
    console.log(`✅ Responsable ${data.email} associé à ${data.code}.`);
  }
}

// =========================================================
// ADMIN INITIAL
// =========================================================

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const nom = process.env.ADMIN_NOM;
  const prenom = process.env.ADMIN_PRENOM;

  if (!email || !password || !nom || !prenom) {
    throw new Error("Missing ADMIN environment variables.");
  }

  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    if (existingUser.role !== "ADMIN") {
      throw new Error(
        `The email ${email} already belongs to a non-admin account.`,
      );
    }

    console.log(`ℹ️ ADMIN ${email} already exists. No changes made.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.create({
    data: {
      email,
      passwordHash,
      nom,
      prenom,
      role: "ADMIN",
    },
  });

  console.log(`✅ Initial ADMIN ${email} created.`);
}


// =========================================================
// MAIN
// =========================================================

async function seedCatalogue() {
  return prisma.$transaction(async (db) => {
  const iit = await getOrCreateEtablissement(db,
    "IIT",
    "Institut International de Technologie",
    "Institut International de Technologie de Sfax (IIT).",
  );

  const isa = await getOrCreateEtablissement(db,
    "ISA",
    "International School of Architecture",
    "International School of Architecture (ISA), département architecture de l'IIT.",
  );

  const isb = await getOrCreateEtablissement(db,
    "ISB",
    "International School of Business",
    "International School of Business (ISB), Sfax.",
  );

  console.log("✅ Établissements IIT, ISA et ISB configurés.");

  const etablissements: Record<
    string,
    Awaited<ReturnType<typeof getOrCreateEtablissement>>
  > = {
    IIT: iit,
    ISA: isa,
    ISB: isb,
  };

  // -------------------------------------------------------
  // 3. Chargement du catalogue de formations
  // -------------------------------------------------------

  for (const [code, formations] of Object.entries(catalogue)) {
    const etablissement = etablissements[code];

    if (!etablissement) {
      throw new Error(
        `Établissement ${code} introuvable dans la configuration.`,
      );
    }

    console.log(
      `📚 Chargement de ${formations.length} formations pour ${code}...`,
    );

    for (const formation of formations) {
      await upsertFormation(db, etablissement.id, formation);
    }
  }

  console.log("✅ Catalogue de formations chargé.");

  return etablissements;
  }, { timeout: 180_000, maxWait: 10_000 });
}

async function main() {
  console.log("🌱 Début du peuplement officiel SmartCampus...");
  if (process.argv.includes("--catalogue-only")) {
    await seedCatalogue();
    console.log("Catalogue mis à jour. Aucun compte modifié.");
    return;
  }

  // Valider les identifiants avant toute écriture du peuplement initial.
  for (const key of ["ADMIN_EMAIL", "ADMIN_NOM", "ADMIN_PRENOM"]) {
    if (!process.env[key]?.trim()) throw new Error(`Variable ${key} manquante.`);
  }
  const passwordKeys = ["ADMIN_PASSWORD", "RESPONSABLE_IIT_PASSWORD", "RESPONSABLE_ISA_PASSWORD", "RESPONSABLE_ISB_PASSWORD"];
  const passwords = passwordKeys.map((key) => {
    const value = process.env[key];
    if (!value || value.length < 12 || Buffer.byteLength(value, "utf8") > 72) {
      throw new Error(`Variable ${key} manquante ou invalide (12 caractères minimum, 72 octets maximum).`);
    }
    return value;
  });
  if (new Set(passwords).size !== passwords.length) {
    throw new Error("Les mots de passe initiaux doivent être distincts.");
  }

  // -------------------------------------------------------
  // 1. Migration des anciens établissements fictifs
  // -------------------------------------------------------

  const ancienCampus = await prisma.etablissement.findUnique({
    where: { code: "CAMPUS-DEMO" },
  });

  if (ancienCampus) {
    await prisma.etablissement.update({
      where: { id: ancienCampus.id },
      data: {
        code: "IIT",
        nom: "Institut International de Technologie",
        description:
          "Institut International de Technologie de Sfax (IIT).",
      },
    });

    console.log("✅ Ancien établissement CAMPUS-DEMO renommé en IIT.");
  }

  const ancienIsb = await prisma.etablissement.findUnique({
    where: { code: "ISB-DEMO" },
  });

  if (ancienIsb) {
    await prisma.etablissement.update({
      where: { id: ancienIsb.id },
      data: {
        code: "ISB",
        nom: "International School of Business",
        description:
          "International School of Business (ISB), Sfax.",
      },
    });

    console.log("✅ Ancien établissement ISB-DEMO renommé en ISB.");
  }

  // -------------------------------------------------------
  // 2. Création / mise à jour des trois établissements
  // -------------------------------------------------------

  const etablissements = await seedCatalogue();

  // -------------------------------------------------------
  // 4. Création / mise à jour des comptes Responsable_NAU
  // -------------------------------------------------------

  await seedResponsables(etablissements);

  // 5. Création du compte ADMIN initial
  await seedAdmin();
  // Aucun compte historique supprimé automatiquement.


  console.log("🎉 Peuplement officiel de la base terminé !");
}

main()
  .catch((error) => {
    console.error("❌ Erreur pendant le seed :", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
