# Design : Site de révision Droit des Contrats

**Date :** 2026-06-26
**Statut :** Approuvé

---

## Objectif

Créer un site web localhost pour réviser les 4 cours de droit des contrats. Le contenu est extrait automatiquement des PDFs. Le site propose trois modes de révision : fiches de synthèse, QCM et flashcards, avec une UI visuelle et des codes couleur par cours.

---

## Architecture

```
droitdescontrats/
├── extract.py              # Script Python (lancé une seule fois)
├── frontend/               # App React + Vite
│   ├── public/
│   │   └── content.json    # Généré par extract.py, servi comme asset statique
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Synthese.tsx
│   │   │   ├── QCM.tsx
│   │   │   └── Flashcards.tsx
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── FicheCard.tsx
│   │   │   ├── QuestionCard.tsx
│   │   │   └── FlashCard.tsx
│   │   └── styles/
│   │       └── index.css
│   ├── index.html
│   └── package.json
└── docs/
    └── superpowers/specs/
        └── 2026-06-26-droit-des-contrats-design.md
```

**Workflow de démarrage :**
1. `python extract.py` → lit les 4 PDFs, génère `frontend/public/content.json`
2. `cd frontend && npm install && npm run dev` → site disponible sur `localhost:5173`
3. React charge les données via `fetch('/content.json')` au démarrage

---

## Extraction des PDFs (`extract.py`)

- Librairie : `pdfplumber` (meilleure extraction de texte structuré que PyPDF2)
- Traitement : découpage par cours (Cours 1 à 4), puis par sections/titres détectés (lignes en gras ou tout-caps)
- Génération du contenu :
  - **Fiches** : sections extraites et structurées (titre + points clés bullet)
  - **QCM** : pool de ~30 questions par cours (120 au total). Générées via 3 templates de question (définition, vrai/faux reformulé, "lequel parmi ces éléments") appliqués sur chaque concept clé extrait. Chaque concept génère jusqu'à 3 questions différentes.
  - **Flashcards** : ~25 cartes par cours (100 au total), terme → définition, extraites des définitions explicites du cours (pattern "X est Y" ou "On appelle X :")

**Variance du QCM :**
- Pool 3x plus grand que le nombre de questions affichées par session (15 questions tirées parmi 45+)
- Options de réponse mélangées à chaque affichage (Fisher-Yates shuffle)
- Ordre des questions aléatoire à chaque session

---

## UI et codes couleur

### Palette par cours
| Cours | Couleur | Hex |
|-------|---------|-----|
| Cours 1 — Introduction au droit | Bleu | `#3B82F6` |
| Cours 2 | Violet | `#8B5CF6` |
| Cours 3 | Vert | `#10B981` |
| Cours 4 | Orange | `#F59E0B` |

### Couleurs fonctionnelles
- Correct / Maîtrisé : `#22C55E` (vert)
- Faux / À revoir : `#EF4444` (rouge)
- Neutre / En attente : `#6B7280` (gris)

### Navigation
Barre fixe en haut avec 3 onglets : **Fiches** | **QCM** | **Flashcards**. Onglet actif souligné avec la couleur du cours sélectionné.

---

## Pages

### 1. Fiches de Synthèse
- Grille de 4 cards (une par cours), couleur-codées
- Clic sur une card → expand avec les sections du cours (accordéon)
- Chaque section affiche : titre, liste de points clés, définitions importantes en gras

### 2. QCM
- 15 questions tirées aléatoirement du pool à chaque session
- Affichage : question + 4 options (A/B/C/D)
- Feedback immédiat au clic : option correcte en vert, option choisie en rouge si fausse
- Barre de progression en haut (ex : `4/15`)
- Score affiché en fin de session avec option "Recommencer"
- Filtre optionnel : "Tous les cours" ou par cours individuel

### 3. Flashcards
- Carte avec animation flip (recto : terme/question, verso : définition/réponse)
- Couleur de bordure selon le cours
- Après le flip : boutons "Je savais ✅" (vert) et "À revoir ❌" (rouge)
- Les cartes "à revoir" repassent en fin de deck automatiquement
- Compteur : `7/20` et indicateur de progression

---

## Stack technique

| Élément | Choix | Raison |
|---------|-------|--------|
| Frontend | React 18 + Vite | UI interactive, animations faciles |
| Styles | Tailwind CSS | Codes couleur rapides, responsive |
| Routing | React Router v6 | Navigation entre les 3 sections |
| Extraction PDF | pdfplumber (Python) | Meilleure fidélité texte |
| Format données | JSON statique | Simple, pas de backend requis |
| Animations | CSS transitions + Framer Motion (flip card) | Flip card fluide |

---

## Format du fichier `content.json`

```json
{
  "cours": [
    {
      "id": 1,
      "titre": "Introduction au droit",
      "couleur": "#3B82F6",
      "fiches": [
        {
          "titre": "La règle de droit",
          "points": ["Générale et abstraite", "Coercitive", "..."]
        }
      ],
      "qcm": [
        {
          "id": "q1",
          "question": "Qu'est-ce que la règle 'praeter legem' ?",
          "options": ["A", "B", "C", "D"],
          "correct": 1,
          "explication": "..."
        }
      ],
      "flashcards": [
        {
          "recto": "Contra legem",
          "verso": "Coutume qui combat une loi tombée en désuétude"
        }
      ]
    }
  ]
}
```

---

## Ce qui est hors scope

- Authentification / comptes utilisateurs
- Sauvegarde de progression entre sessions
- Mode sombre
- Export PDF des fiches
- Synchronisation en ligne
