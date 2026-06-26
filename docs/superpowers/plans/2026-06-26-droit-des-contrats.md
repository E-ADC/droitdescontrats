# Droit des Contrats — Site de Révision : Plan d'Implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Créer un site React/Vite en localhost avec 3 modes de révision (Fiches, QCM, Flashcards) alimentés par extraction automatique des 4 PDFs de cours de droit.

**Architecture:** Script Python `extract.py` lit les 4 PDFs avec pdfplumber, génère `frontend/public/content.json`. L'app React charge ce fichier via `fetch('/content.json')` et l'affiche dans 3 pages routées. Aucun backend requis après la génération initiale.

**Tech Stack:** Python 3.12 + pdfplumber | React 18 + TypeScript + Vite | Tailwind CSS v3 | React Router v6 | Framer Motion

## Global Constraints

- Python ≥ 3.12, Node ≥ 20, npm ≥ 10
- Les couleurs de cours proviennent du JSON — utiliser `style={{ color: cours.couleur }}`, pas de classes Tailwind dynamiques avec valeurs hex
- `correct` dans le JSON est toujours l'index `0` ; c'est React qui shuffle les options au rendu
- 15 questions par session QCM, tirées aléatoirement d'un pool de ≥ 15 par cours
- Couleurs cours : Cours 1 `#3B82F6` | Cours 2 `#8B5CF6` | Cours 3 `#10B981` | Cours 4 `#F59E0B`
- Couleurs fonctionnelles : correct `#22C55E` | incorrect `#EF4444` | neutre `#6B7280`
- Pas de sauvegarde de progression entre sessions, pas d'auth, pas de mode sombre
- Tous les chemins sont relatifs à `/home/enzo/droitdescontrats/`

---

### Task 1 : Setup Python + répertoire frontend/public

**Files:**
- Create: `requirements.txt`
- Create: `frontend/public/` (répertoire vide pour accueillir content.json)

**Interfaces:**
- Produces: environnement Python avec pdfplumber et pytest installés ; répertoire `frontend/public/` prêt

- [ ] **Step 1 : Installer les dépendances Python**

```bash
pip install pdfplumber pytest
```

Expected: `Successfully installed pdfplumber-...`

- [ ] **Step 2 : Créer requirements.txt**

```
pdfplumber>=0.11.0
pytest>=8.0.0
```

- [ ] **Step 3 : Créer le répertoire frontend/public/**

```bash
mkdir -p /home/enzo/droitdescontrats/frontend/public
```

- [ ] **Step 4 : Vérifier l'installation**

```bash
python3 -c "import pdfplumber; print('pdfplumber OK')"
```

Expected: `pdfplumber OK`

---

### Task 2 : extract.py — extraction du texte des PDFs

**Files:**
- Create: `extract.py`
- Create: `tests/__init__.py`
- Create: `tests/test_extract.py`

**Interfaces:**
- Produces: `extract_sections(pdf_path: str) -> list[dict]` où chaque dict = `{"titre": str, "paragraphs": list[str]}`
- Produces: `_lines_to_paragraphs(lines: list[str]) -> list[str]` (fonction interne)

- [ ] **Step 1 : Créer tests/test_extract.py**

```python
import pytest
from extract import extract_sections


def test_extract_sections_cours1():
    sections = extract_sections("Cours n_1.pdf")
    assert len(sections) > 0
    for s in sections:
        assert "titre" in s
        assert "paragraphs" in s
        assert isinstance(s["paragraphs"], list)


def test_sections_have_content():
    sections = extract_sections("Cours n_1.pdf")
    assert any(len(s["paragraphs"]) > 0 for s in sections)
    assert any(len(s["titre"]) > 3 for s in sections)


def test_all_four_pdfs_extractable():
    pdfs = ["Cours n_1.pdf", "Cours n_2.pdf", "Cours n_3.pdf", "Cours n_4.pdf"]
    for pdf in pdfs:
        sections = extract_sections(pdf)
        assert len(sections) > 0, f"No sections extracted from {pdf}"
```

- [ ] **Step 2 : Lancer les tests (doivent échouer)**

```bash
cd /home/enzo/droitdescontrats && python3 -m pytest tests/test_extract.py -v
```

Expected: `ImportError: No module named 'extract'`

- [ ] **Step 3 : Créer extract.py avec extract_sections**

```python
import pdfplumber
import json
import re
import random
from pathlib import Path


COURSE_COLORS = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B"]
PDF_FILES = ["Cours n_1.pdf", "Cours n_2.pdf", "Cours n_3.pdf", "Cours n_4.pdf"]


def _get_lines_with_style(page) -> list[tuple[str, bool]]:
    """Return list of (text, is_bold) for each line in the page."""
    chars = page.chars
    if not chars:
        return []

    lines: list[tuple[str, bool]] = []
    current_y: float | None = None
    current_chars: list[dict] = []

    for char in sorted(chars, key=lambda c: (round(c["top"]), c["x0"])):
        y = round(char["top"])
        if current_y is None or abs(y - current_y) > 3:
            if current_chars:
                text = "".join(c["text"] for c in current_chars).strip()
                is_bold = any(
                    "Bold" in c.get("fontname", "")
                    for c in current_chars
                    if c["text"].strip()
                )
                if text:
                    lines.append((text, is_bold))
            current_y = y
            current_chars = [char]
        else:
            current_chars.append(char)

    if current_chars:
        text = "".join(c["text"] for c in current_chars).strip()
        is_bold = any(
            "Bold" in c.get("fontname", "") for c in current_chars if c["text"].strip()
        )
        if text:
            lines.append((text, is_bold))

    return lines


def _lines_to_paragraphs(lines: list[str]) -> list[str]:
    """Join consecutive non-empty lines into paragraphs."""
    paragraphs: list[str] = []
    current: list[str] = []
    for line in lines:
        if line.strip():
            current.append(line.strip())
        else:
            if current:
                paragraphs.append(" ".join(current))
                current = []
    if current:
        paragraphs.append(" ".join(current))
    return paragraphs


def extract_sections(pdf_path: str) -> list[dict]:
    """Extract sections from a PDF. Returns list of {titre, paragraphs}."""
    sections: list[dict] = []
    current_title: str | None = None
    current_lines: list[str] = []

    def flush():
        nonlocal current_title, current_lines
        if current_title is not None:
            paragraphs = _lines_to_paragraphs(current_lines)
            sections.append({"titre": current_title, "paragraphs": paragraphs})
            current_lines = []

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            for text, is_bold in _get_lines_with_style(page):
                if is_bold and len(text) > 3:
                    flush()
                    current_title = text
                else:
                    current_lines.append(text)

    flush()

    if not sections:
        paragraphs = _lines_to_paragraphs(current_lines)
        sections.append({"titre": "Contenu du cours", "paragraphs": paragraphs})

    return sections
```

- [ ] **Step 4 : Créer tests/__init__.py**

```bash
touch /home/enzo/droitdescontrats/tests/__init__.py
```

- [ ] **Step 5 : Lancer les tests (doivent passer)**

```bash
cd /home/enzo/droitdescontrats && python3 -m pytest tests/test_extract.py -v
```

Expected:
```
PASSED tests/test_extract.py::test_extract_sections_cours1
PASSED tests/test_extract.py::test_sections_have_content
PASSED tests/test_extract.py::test_all_four_pdfs_extractable
```

---

### Task 3 : extract.py — génération flashcards, QCM et content.json

**Files:**
- Modify: `extract.py` (ajouter `generate_flashcards`, `build_distractor_pool`, `generate_qcm`, `main`)
- Modify: `tests/test_extract.py` (ajouter tests QCM et flashcards)

**Interfaces:**
- Consumes: `extract_sections(pdf_path)` → `list[dict]`
- Produces:
  - `generate_flashcards(sections: list[dict]) -> list[dict]` — dict = `{"recto": str, "verso": str}`
  - `build_distractor_pool(sections: list[dict]) -> list[str]` — liste de phrases courtes
  - `generate_qcm(sections: list[dict], distractor_pool: list[str]) -> list[dict]` — dict = `{"id": str, "question": str, "options": list[str], "correct": int, "explication": str}` avec `correct` toujours `0`
  - `frontend/public/content.json` avec la structure complète (4 cours)

- [ ] **Step 1 : Ajouter les tests dans tests/test_extract.py**

Ajouter à la fin du fichier `tests/test_extract.py` :

```python
from extract import generate_flashcards, build_distractor_pool, generate_qcm


def test_generate_flashcards():
    sections = extract_sections("Cours n_1.pdf")
    cards = generate_flashcards(sections)
    assert len(cards) >= 3
    for card in cards:
        assert "recto" in card and card["recto"]
        assert "verso" in card and card["verso"]


def test_generate_qcm_shape():
    sections = extract_sections("Cours n_1.pdf")
    pool = build_distractor_pool(sections)
    questions = generate_qcm(sections, pool)
    assert len(questions) >= 5
    for q in questions:
        assert len(q["options"]) == 4
        assert q["correct"] == 0
        assert q["question"]
        assert q["explication"]


def test_qcm_options_unique():
    sections = extract_sections("Cours n_1.pdf")
    pool = build_distractor_pool(sections)
    questions = generate_qcm(sections, pool)
    for q in questions:
        assert len(set(q["options"])) == 4, f"Duplicate options in: {q['question']}"
```

- [ ] **Step 2 : Vérifier que les nouveaux tests échouent**

```bash
cd /home/enzo/droitdescontrats && python3 -m pytest tests/test_extract.py -v -k "flashcard or qcm"
```

Expected: `ImportError: cannot import name 'generate_flashcards'`

- [ ] **Step 3 : Ajouter les fonctions de génération dans extract.py**

Ajouter après la fonction `extract_sections` dans `extract.py` :

```python
def generate_flashcards(sections: list[dict]) -> list[dict]:
    """Generate flashcards from sections. correct answer always at index 0."""
    cards: list[dict] = []
    seen: set[str] = set()

    def_pattern = re.compile(
        r"([A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][^.]{3,60}?)\s+(?:est|sont)\s+([^.]{10,200}\.)",
        re.IGNORECASE,
    )
    appelle_pattern = re.compile(
        r"[Oo]n\s+(?:appelle|désigne|nomme)\s+([^:,]{3,60})[:\s]+([^.]{10,200}\.)"
    )

    for section in sections:
        key = section["titre"].lower().strip()
        if key not in seen and len(section["titre"]) > 5 and section["paragraphs"]:
            cards.append({"recto": section["titre"], "verso": section["paragraphs"][0][:250]})
            seen.add(key)

        for para in section["paragraphs"]:
            for match in def_pattern.finditer(para):
                recto = match.group(1).strip()
                verso = match.group(2).strip()
                k = recto.lower()
                if k not in seen and 5 < len(recto) < 80 and len(verso) > 10:
                    cards.append({"recto": recto, "verso": verso})
                    seen.add(k)
            for match in appelle_pattern.finditer(para):
                recto = match.group(1).strip()
                verso = match.group(2).strip()
                k = recto.lower()
                if k not in seen and 3 < len(recto) < 80 and len(verso) > 10:
                    cards.append({"recto": recto, "verso": verso})
                    seen.add(k)

    return cards[:30]


def build_distractor_pool(sections: list[dict]) -> list[str]:
    """Build a pool of sentences usable as wrong answer options."""
    pool: list[str] = []
    sent_pattern = re.compile(r"[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][^.!?]{15,180}[.!?]")
    for section in sections:
        for para in section["paragraphs"]:
            pool.extend(m.strip()[:200] for m in sent_pattern.findall(para))
    return list(dict.fromkeys(pool))


def generate_qcm(sections: list[dict], distractor_pool: list[str]) -> list[dict]:
    """Generate QCM questions. correct is always at index 0."""
    questions: list[dict] = []
    q_counter = 0

    def pick_distractors(correct: str, pool: list[str], n: int = 3) -> list[str]:
        candidates = [s for s in pool if s != correct and s[:40] != correct[:40]]
        if len(candidates) < n:
            fillers = [f"Aucune de ces propositions ({i+1})" for i in range(n - len(candidates))]
            candidates = candidates + fillers
        return random.sample(candidates, n)

    for section in sections:
        if not section["paragraphs"]:
            continue
        first_para = section["paragraphs"][0]

        # Template A : définition de la section
        correct_a = first_para[:200]
        distractors_a = pick_distractors(correct_a, distractor_pool)
        q_counter += 1
        questions.append({
            "id": f"q{q_counter}",
            "question": f"Concernant « {section['titre']} », laquelle de ces affirmations est correcte ?",
            "options": [correct_a] + distractors_a,
            "correct": 0,
            "explication": correct_a,
        })

        # Template B : 2e paragraphe si disponible
        if len(section["paragraphs"]) > 1:
            sent_match = re.search(
                r"[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][^.]{20,180}\.", section["paragraphs"][1]
            )
            if sent_match:
                correct_b = sent_match.group(0).strip()
                distractors_b = pick_distractors(correct_b, distractor_pool)
                q_counter += 1
                questions.append({
                    "id": f"q{q_counter}",
                    "question": f"Lequel de ces énoncés est vrai concernant « {section['titre']} » ?",
                    "options": [correct_b] + distractors_b,
                    "correct": 0,
                    "explication": correct_b,
                })

        # Template C : extraction depuis une définition "X est Y"
        def_pat = re.compile(
            r"([A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][^.]{5,60}?)\s+est\s+([^.]{10,150}\.)", re.IGNORECASE
        )
        for para in section["paragraphs"]:
            m = def_pat.search(para)
            if m:
                term = m.group(1).strip()
                correct_c = m.group(2).strip()[:200]
                distractors_c = pick_distractors(correct_c, distractor_pool)
                q_counter += 1
                questions.append({
                    "id": f"q{q_counter}",
                    "question": f"Que désigne « {term} » ?",
                    "options": [correct_c] + distractors_c,
                    "correct": 0,
                    "explication": correct_c,
                })
                break

    return questions


def main() -> None:
    output_path = Path("frontend/public/content.json")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    all_sections: list[list[dict]] = [extract_sections(pdf) for pdf in PDF_FILES]

    global_pool: list[str] = []
    for sections in all_sections:
        global_pool.extend(build_distractor_pool(sections))

    cours_data = []
    for i, (pdf_file, sections) in enumerate(zip(PDF_FILES, all_sections)):
        titre = sections[0]["titre"] if sections else f"Cours {i + 1}"
        if len(titre) > 60:
            titre = f"Cours {i + 1}"

        fiches = [
            {"titre": s["titre"], "points": s["paragraphs"][:4]}
            for s in sections
            if s["titre"] and s["paragraphs"]
        ]
        flashcards = generate_flashcards(sections)
        qcm = generate_qcm(sections, global_pool)

        cours_data.append({
            "id": i + 1,
            "titre": titre,
            "couleur": COURSE_COLORS[i],
            "fiches": fiches,
            "qcm": qcm,
            "flashcards": flashcards,
        })

    output_path.write_text(json.dumps({"cours": cours_data}, ensure_ascii=False, indent=2))
    print(f"✓ content.json généré : {len(cours_data)} cours")
    for c in cours_data:
        print(f"  Cours {c['id']}: {len(c['fiches'])} fiches | {len(c['qcm'])} QCM | {len(c['flashcards'])} flashcards")


if __name__ == "__main__":
    main()
```

- [ ] **Step 4 : Lancer tous les tests**

```bash
cd /home/enzo/droitdescontrats && python3 -m pytest tests/test_extract.py -v
```

Expected: tous les 6 tests PASSED

- [ ] **Step 5 : Générer content.json**

```bash
cd /home/enzo/droitdescontrats && python3 extract.py
```

Expected (valeurs approximatives) :
```
✓ content.json généré : 4 cours
  Cours 1: N fiches | N QCM | N flashcards
  Cours 2: N fiches | N QCM | N flashcards
  Cours 3: N fiches | N QCM | N flashcards
  Cours 4: N fiches | N QCM | N flashcards
```

- [ ] **Step 6 : Vérifier la structure JSON**

```bash
python3 -c "
import json
data = json.load(open('frontend/public/content.json'))
assert len(data['cours']) == 4
for c in data['cours']:
    assert c['fiches'] and c['qcm'] and c['flashcards']
    print(f\"Cours {c['id']} OK: {len(c['fiches'])} fiches | {len(c['qcm'])} QCM | {len(c['flashcards'])} flashcards\")
print('Structure JSON valide.')
"
```

Expected: 4 lignes "Cours N OK" + "Structure JSON valide."

---

### Task 4 : Scaffold React/Vite + TypeScript + Tailwind

**Files:**
- Create: `frontend/` (via `npm create vite`)
- Create: `frontend/src/types.ts`
- Create: `frontend/src/context/ContentContext.ts`
- Modify: `frontend/tailwind.config.js`
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/main.tsx`
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/pages/Synthese.tsx` (placeholder)
- Create: `frontend/src/pages/QCM.tsx` (placeholder)
- Create: `frontend/src/pages/Flashcards.tsx` (placeholder)
- Create: `frontend/src/components/Navbar.tsx` (placeholder)
- Create: `frontend/src/hooks/useContent.ts`

**Interfaces:**
- Produces: app React sur `localhost:5173` avec 3 routes et chargement de `content.json`

- [ ] **Step 1 : Créer le projet Vite**

```bash
cd /home/enzo/droitdescontrats && npm create vite@latest frontend -- --template react-ts
```

Expected: `Done. Now run: cd frontend && npm install`

- [ ] **Step 2 : Installer les dépendances**

```bash
cd /home/enzo/droitdescontrats/frontend && npm install && npm install react-router-dom framer-motion && npm install -D tailwindcss postcss autoprefixer && npx tailwindcss init -p
```

- [ ] **Step 3 : Remplacer frontend/tailwind.config.js**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        correct: "#22C55E",
        incorrect: "#EF4444",
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 4 : Remplacer frontend/src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background-color: #f8fafc;
  color: #1e293b;
}
```

- [ ] **Step 5 : Créer frontend/src/types.ts**

```typescript
export interface Fiche {
  titre: string;
  points: string[];
}

export interface Question {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explication: string;
}

export interface Flashcard {
  recto: string;
  verso: string;
}

export interface Cours {
  id: number;
  titre: string;
  couleur: string;
  fiches: Fiche[];
  qcm: Question[];
  flashcards: Flashcard[];
}

export interface Content {
  cours: Cours[];
}
```

- [ ] **Step 6 : Créer frontend/src/hooks/useContent.ts**

```typescript
import { useState, useEffect } from "react";
import type { Content } from "../types";

export function useContent(): {
  content: Content | null;
  loading: boolean;
  error: string | null;
} {
  const [content, setContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/content.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: Content) => {
        setContent(data);
        setLoading(false);
      })
      .catch((e: Error) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  return { content, loading, error };
}
```

- [ ] **Step 7 : Créer frontend/src/context/ContentContext.ts**

```typescript
import { createContext, useContext } from "react";
import type { Content } from "../types";

export const ContentContext = createContext<Content | null>(null);

export function useContentContext(): Content | null {
  return useContext(ContentContext);
}
```

- [ ] **Step 8 : Remplacer frontend/src/main.tsx**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
```

- [ ] **Step 9 : Remplacer frontend/src/App.tsx**

```tsx
import { Routes, Route } from "react-router-dom";
import { useContent } from "./hooks/useContent";
import { ContentContext } from "./context/ContentContext";
import Navbar from "./components/Navbar";
import Synthese from "./pages/Synthese";
import QCM from "./pages/QCM";
import Flashcards from "./pages/Flashcards";

export default function App() {
  const { content, loading, error } = useContent();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        Chargement des cours...
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="flex items-center justify-center min-h-screen text-red-500 text-center px-4">
        <div>
          <p className="font-semibold mb-2">Contenu introuvable.</p>
          <p className="text-sm text-gray-500">
            Lance d'abord :{" "}
            <code className="bg-gray-100 px-1 rounded">python3 extract.py</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <ContentContext.Provider value={content}>
      <div className="min-h-screen">
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Synthese />} />
            <Route path="/qcm" element={<QCM />} />
            <Route path="/flashcards" element={<Flashcards />} />
          </Routes>
        </main>
      </div>
    </ContentContext.Provider>
  );
}
```

- [ ] **Step 10 : Créer les placeholders pour composants et pages**

Créer `frontend/src/components/Navbar.tsx` :
```tsx
export default function Navbar() {
  return <nav className="bg-white border-b p-4 text-gray-500">Navbar (placeholder)</nav>;
}
```

Créer `frontend/src/pages/Synthese.tsx` :
```tsx
export default function Synthese() { return <div>Fiches (placeholder)</div>; }
```

Créer `frontend/src/pages/QCM.tsx` :
```tsx
export default function QCM() { return <div>QCM (placeholder)</div>; }
```

Créer `frontend/src/pages/Flashcards.tsx` :
```tsx
export default function Flashcards() { return <div>Flashcards (placeholder)</div>; }
```

- [ ] **Step 11 : Vérifier que TypeScript compile sans erreur**

```bash
cd /home/enzo/droitdescontrats/frontend && npx tsc --noEmit
```

Expected: aucune erreur

- [ ] **Step 12 : Lancer le serveur**

```bash
cd /home/enzo/droitdescontrats/frontend && npm run dev
```

Expected: `VITE ready on http://localhost:5173`

Ouvrir `http://localhost:5173` — la page se charge sans erreur, les placeholders s'affichent.

---

### Task 5 : Navbar

**Files:**
- Modify: `frontend/src/components/Navbar.tsx`

**Interfaces:**
- Consumes: React Router `NavLink`
- Produces: barre de navigation sticky avec 3 onglets, onglet actif souligné en bleu

- [ ] **Step 1 : Remplacer frontend/src/components/Navbar.tsx**

```tsx
import { NavLink } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Fiches" },
  { to: "/qcm", label: "QCM" },
  { to: "/flashcards", label: "Flashcards" },
];

export default function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 flex items-center gap-8 h-16">
        <span className="font-bold text-gray-800 text-lg select-none">
          ⚖️ Droit des Contrats
        </span>
        <div className="flex gap-6">
          {LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `text-sm font-medium pb-1 border-b-2 transition-colors ${
                  isActive
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 2 : Vérifier dans le navigateur**

Ouvrir `http://localhost:5173`. La navbar s'affiche, les 3 onglets sont cliquables, l'onglet actif est souligné en bleu.

---

### Task 6 : Page Fiches de Synthèse

**Files:**
- Create: `frontend/src/components/FicheCard.tsx`
- Modify: `frontend/src/pages/Synthese.tsx`

**Interfaces:**
- Consumes: `useContentContext()` → `Content | null`
- Consumes: `Cours` depuis `types.ts` → `{ id, titre, couleur, fiches: [{titre, points}] }`
- Produces: grille 2-colonnes de 4 cards accordéon couleur-codées

- [ ] **Step 1 : Créer frontend/src/components/FicheCard.tsx**

```tsx
import { useState } from "react";
import type { Cours } from "../types";

interface Props {
  cours: Cours;
}

export default function FicheCard({ cours }: Props) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <div
      className="bg-white rounded-xl shadow-sm border-t-4 overflow-hidden"
      style={{ borderColor: cours.couleur }}
    >
      <div className="p-5">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: cours.couleur }}
          />
          <h2 className="font-bold text-gray-800 text-base leading-tight">
            {cours.titre}
          </h2>
        </div>
        <p className="text-xs text-gray-400 mb-4 pl-6">
          {cours.fiches.length} section{cours.fiches.length > 1 ? "s" : ""}
        </p>

        <div className="space-y-2">
          {cours.fiches.map((fiche, idx) => (
            <div key={idx} className="border border-gray-100 rounded-lg overflow-hidden">
              <button
                className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              >
                <span className="text-sm font-medium text-gray-700 pr-2">
                  {fiche.titre}
                </span>
                <span
                  className="text-xl font-light flex-shrink-0 transition-transform duration-200"
                  style={{
                    color: cours.couleur,
                    display: "inline-block",
                    transform: openIdx === idx ? "rotate(45deg)" : "rotate(0deg)",
                  }}
                >
                  +
                </span>
              </button>
              {openIdx === idx && (
                <div className="px-4 pb-4 pt-1 bg-gray-50">
                  <ul className="space-y-2">
                    {fiche.points.map((point, pIdx) => (
                      <li key={pIdx} className="text-sm text-gray-600 flex gap-2">
                        <span
                          className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cours.couleur }}
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2 : Remplacer frontend/src/pages/Synthese.tsx**

```tsx
import { useContentContext } from "../context/ContentContext";
import FicheCard from "../components/FicheCard";

export default function Synthese() {
  const content = useContentContext();
  if (!content) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Fiches de Synthèse</h1>
      <p className="text-sm text-gray-400 mb-6">
        Cliquez sur une section pour la développer.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {content.cours.map((cours) => (
          <FicheCard key={cours.id} cours={cours} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3 : Vérifier dans le navigateur**

Ouvrir `http://localhost:5173`. 4 cards s'affichent avec les bonnes couleurs de bordure. Cliquer sur une section l'ouvre en accordéon, recliquer la ferme.

---

### Task 7 : Page QCM

**Files:**
- Create: `frontend/src/components/QuestionCard.tsx`
- Modify: `frontend/src/pages/QCM.tsx`

**Interfaces:**
- Consumes: `useContentContext()` → `Content | null`
- Consumes: `Question` depuis `types.ts` → `{ id, question, options, correct, explication }` avec `correct === 0`
- Produces: page `/qcm` avec 15 questions aléatoires shufflées, feedback couleur immédiat, barre de progression, score final, filtre par cours

- [ ] **Step 1 : Créer frontend/src/components/QuestionCard.tsx**

```tsx
import type { Question } from "../types";

const LABELS = ["A", "B", "C", "D"];

interface Props {
  question: Question;
  shuffledOptions: string[];
  correctShuffledIndex: number;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  couleur: string;
}

export default function QuestionCard({
  question,
  shuffledOptions,
  correctShuffledIndex,
  selectedIndex,
  onSelect,
  couleur,
}: Props) {
  const answered = selectedIndex !== null;

  function optionClass(idx: number): string {
    if (!answered) {
      return "border-gray-200 hover:border-gray-400 hover:bg-gray-50 cursor-pointer text-gray-800";
    }
    if (idx === correctShuffledIndex) return "border-correct bg-green-50 text-green-800";
    if (idx === selectedIndex) return "border-incorrect bg-red-50 text-red-800";
    return "border-gray-100 text-gray-400";
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <p className="text-gray-900 font-medium text-base mb-5 leading-relaxed">
        {question.question}
      </p>
      <div className="space-y-3">
        {shuffledOptions.map((option, idx) => (
          <button
            key={idx}
            disabled={answered}
            onClick={() => onSelect(idx)}
            className={`w-full text-left border-2 rounded-lg px-4 py-3 text-sm transition-colors flex gap-3 items-start ${optionClass(idx)}`}
          >
            <span
              className="font-bold flex-shrink-0 w-5"
              style={{
                color:
                  answered && idx === correctShuffledIndex ? "#22C55E" : couleur,
              }}
            >
              {LABELS[idx]}
            </span>
            <span>{option}</span>
          </button>
        ))}
      </div>
      {answered && (
        <p className="mt-4 text-sm text-gray-500 italic border-t pt-3 leading-relaxed">
          {question.explication}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2 : Remplacer frontend/src/pages/QCM.tsx**

```tsx
import { useState, useCallback } from "react";
import { useContentContext } from "../context/ContentContext";
import QuestionCard from "../components/QuestionCard";
import type { Content, Question, Cours } from "../types";

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SESSION_SIZE = 15;

interface SessionQuestion {
  question: Question;
  shuffledOptions: string[];
  correctShuffledIndex: number;
  coursColor: string;
}

function buildSession(
  cours: Cours[],
  filterCoursId: number | null
): SessionQuestion[] {
  const pool: { question: Question; cours: Cours }[] = [];
  for (const c of cours) {
    if (filterCoursId !== null && c.id !== filterCoursId) continue;
    for (const q of c.qcm) pool.push({ question: q, cours: c });
  }
  const picked = shuffleArray(pool).slice(0, SESSION_SIZE);
  return picked.map(({ question, cours: c }) => {
    const shuffled = shuffleArray(question.options);
    return {
      question,
      shuffledOptions: shuffled,
      correctShuffledIndex: shuffled.indexOf(question.options[question.correct]),
      coursColor: c.couleur,
    };
  });
}

export default function QCM() {
  const content = useContentContext();
  const [filterCoursId, setFilterCoursId] = useState<number | null>(null);
  const [session, setSession] = useState<SessionQuestion[]>(() =>
    content ? buildSession(content.cours, null) : []
  );
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => Array(SESSION_SIZE).fill(null)
  );
  const [done, setDone] = useState(false);

  const startNewSession = useCallback(
    (coursId: number | null) => {
      if (!content) return;
      const newSession = buildSession(content.cours, coursId);
      setFilterCoursId(coursId);
      setSession(newSession);
      setCurrent(0);
      setAnswers(Array(newSession.length).fill(null));
      setDone(false);
    },
    [content]
  );

  if (!content || session.length === 0) {
    return (
      <div className="text-gray-500 text-center py-20 text-sm">
        Aucune question disponible. Lance d'abord{" "}
        <code className="bg-gray-100 px-1 rounded">python3 extract.py</code>.
      </div>
    );
  }

  const score = answers.filter(
    (a, i) => a !== null && session[i] && a === session[i].correctShuffledIndex
  ).length;

  if (done) {
    const total = session.length;
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <div className="text-6xl mb-4">🎓</div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          {score}/{total}
        </h2>
        <p className="text-gray-500 mb-8 text-lg">
          {score === total
            ? "Parfait ! 🎉"
            : score >= total * 0.7
            ? "Bien joué !"
            : "Continue à réviser !"}
        </p>
        <button
          onClick={() => startNewSession(filterCoursId)}
          className="bg-blue-500 text-white px-8 py-3 rounded-xl font-medium hover:bg-blue-600 transition-colors"
        >
          Recommencer
        </button>
      </div>
    );
  }

  const sq = session[current];

  function handleSelect(idx: number) {
    if (answers[current] !== null) return;
    const next = [...answers];
    next[current] = idx;
    setAnswers(next);
  }

  function handleNext() {
    if (current + 1 >= session.length) setDone(true);
    else setCurrent((c) => c + 1);
  }

  const progress =
    ((current + (answers[current] !== null ? 1 : 0)) / session.length) * 100;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl font-bold text-gray-900">QCM</h1>
        <div className="flex gap-2 flex-wrap">
          <FilterBtn
            label="Tous"
            active={filterCoursId === null}
            onClick={() => startNewSession(null)}
            color="#1e293b"
          />
          {content.cours.map((c) => (
            <FilterBtn
              key={c.id}
              label={`Cours ${c.id}`}
              active={filterCoursId === c.id}
              onClick={() => startNewSession(c.id)}
              color={c.couleur}
            />
          ))}
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-500 mb-1">
          <span>
            Question {current + 1}/{session.length}
          </span>
          <span>Score : {score}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%`, backgroundColor: sq.coursColor }}
          />
        </div>
      </div>

      <QuestionCard
        question={sq.question}
        shuffledOptions={sq.shuffledOptions}
        correctShuffledIndex={sq.correctShuffledIndex}
        selectedIndex={answers[current]}
        onSelect={handleSelect}
        couleur={sq.coursColor}
      />

      {answers[current] !== null && (
        <div className="mt-4 flex justify-end">
          <button
            onClick={handleNext}
            className="bg-gray-800 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-gray-700 transition-colors"
          >
            {current + 1 >= session.length ? "Voir le score" : "Suivant →"}
          </button>
        </div>
      )}
    </div>
  );
}

function FilterBtn({
  label,
  active,
  onClick,
  color,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      className="text-xs px-3 py-1 rounded-full border transition-colors"
      style={
        active
          ? { backgroundColor: color, borderColor: color, color: "#fff" }
          : { borderColor: "#d1d5db", color: "#6b7280" }
      }
    >
      {label}
    </button>
  );
}
```

- [ ] **Step 3 : Vérifier dans le navigateur**

Ouvrir `http://localhost:5173/qcm`. 15 questions s'affichent avec les options shufflées. Au clic, la bonne réponse devient verte et la mauvaise rouge. Le bouton "Suivant" apparaît. La barre de progression avance. En fin de session, le score s'affiche avec "Recommencer". Les filtres par cours fonctionnent.

---

### Task 8 : Page Flashcards

**Files:**
- Create: `frontend/src/components/FlashCard.tsx`
- Modify: `frontend/src/pages/Flashcards.tsx`

**Interfaces:**
- Consumes: `useContentContext()` → `Content | null`
- Consumes: `Flashcard` depuis `types.ts` → `{ recto: string, verso: string }`
- Consumes: `Cours.couleur` pour la couleur de bordure
- Produces: page `/flashcards` avec flip Framer Motion, file "À revoir", compteur, filtre par cours

- [ ] **Step 1 : Créer frontend/src/components/FlashCard.tsx**

```tsx
import { useState } from "react";
import { motion } from "framer-motion";
import type { Flashcard } from "../types";

interface Props {
  card: Flashcard;
  couleur: string;
  onKnow: () => void;
  onReview: () => void;
}

export default function FlashCard({ card, couleur, onKnow, onReview }: Props) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div>
      <div
        className="relative cursor-pointer select-none"
        style={{ perspective: "1000px", height: "240px" }}
        onClick={() => setFlipped((f) => !f)}
      >
        <motion.div
          className="w-full h-full relative"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
        >
          {/* Recto */}
          <div
            className="absolute inset-0 bg-white rounded-2xl shadow-md border-l-4 flex flex-col items-center justify-center p-8"
            style={{ backfaceVisibility: "hidden", borderColor: couleur }}
          >
            <p className="text-gray-800 font-semibold text-center text-lg leading-snug">
              {card.recto}
            </p>
            <span className="absolute bottom-4 text-xs text-gray-300">
              Cliquer pour retourner
            </span>
          </div>
          {/* Verso */}
          <div
            className="absolute inset-0 bg-white rounded-2xl shadow-md border-l-4 flex items-center justify-center p-8"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              borderColor: couleur,
            }}
          >
            <p className="text-gray-700 text-center text-sm leading-relaxed">
              {card.verso}
            </p>
          </div>
        </motion.div>
      </div>

      {flipped && (
        <div className="flex gap-4 justify-center mt-6">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setFlipped(false);
              onReview();
            }}
            className="px-6 py-2.5 rounded-xl border-2 border-incorrect text-incorrect font-medium text-sm hover:bg-red-50 transition-colors"
          >
            ❌ À revoir
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setFlipped(false);
              onKnow();
            }}
            className="px-6 py-2.5 rounded-xl border-2 border-correct text-correct font-medium text-sm hover:bg-green-50 transition-colors"
          >
            ✅ Je savais
          </button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2 : Remplacer frontend/src/pages/Flashcards.tsx**

```tsx
import { useState } from "react";
import { useContentContext } from "../context/ContentContext";
import FlashCard from "../components/FlashCard";
import type { Cours, Flashcard } from "../types";

interface DeckCard {
  card: Flashcard;
  cours: Cours;
}

function buildDeck(cours: Cours[], filterCoursId: number | null): DeckCard[] {
  const deck: DeckCard[] = [];
  for (const c of cours) {
    if (filterCoursId !== null && c.id !== filterCoursId) continue;
    for (const card of c.flashcards) deck.push({ card, cours: c });
  }
  return deck;
}

export default function Flashcards() {
  const content = useContentContext();
  const [filterCoursId, setFilterCoursId] = useState<number | null>(null);
  const [deck, setDeck] = useState<DeckCard[]>(() =>
    content ? buildDeck(content.cours, null) : []
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [reviewQueue, setReviewQueue] = useState<DeckCard[]>([]);
  const [phase, setPhase] = useState<"main" | "review" | "done">("main");

  if (!content) return null;

  function startDeck(coursId: number | null) {
    const newDeck = buildDeck(content!.cours, coursId);
    setFilterCoursId(coursId);
    setDeck(newDeck);
    setCurrentIdx(0);
    setReviewQueue([]);
    setPhase("main");
  }

  const activeDeck = phase === "review" ? reviewQueue : deck;
  const total = activeDeck.length;
  const current = activeDeck[currentIdx];

  function advance() {
    if (currentIdx + 1 >= total) {
      if (phase === "main" && reviewQueue.length > 0) {
        setPhase("review");
        setCurrentIdx(0);
      } else {
        setPhase("done");
      }
    } else {
      setCurrentIdx((i) => i + 1);
    }
  }

  function handleKnow() { advance(); }

  function handleReview() {
    if (phase === "main") {
      setReviewQueue((q) => [...q, activeDeck[currentIdx]]);
    }
    advance();
  }

  if (phase === "done") {
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <div className="text-6xl mb-4">🏆</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Deck terminé !</h2>
        <p className="text-gray-500 mb-8">Toutes les cartes ont été passées en revue.</p>
        <button
          onClick={() => startDeck(filterCoursId)}
          className="bg-gray-800 text-white px-8 py-3 rounded-xl font-medium hover:bg-gray-700 transition-colors"
        >
          Recommencer
        </button>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="text-gray-500 text-center py-20 text-sm">
        Aucune flashcard disponible. Lance d'abord{" "}
        <code className="bg-gray-100 px-1 rounded">python3 extract.py</code>.
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Flashcards</h1>
        <div className="flex gap-2 flex-wrap">
          <FilterBtn
            label="Tous"
            active={filterCoursId === null}
            onClick={() => startDeck(null)}
            color="#1e293b"
          />
          {content.cours.map((c) => (
            <FilterBtn
              key={c.id}
              label={`Cours ${c.id}`}
              active={filterCoursId === c.id}
              onClick={() => startDeck(c.id)}
              color={c.couleur}
            />
          ))}
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-500 mb-1">
          <span>
            {phase === "review" && (
              <span className="text-red-400 font-medium mr-2">🔁 À revoir —</span>
            )}
            {currentIdx + 1}/{total}
          </span>
          {reviewQueue.length > 0 && phase === "main" && (
            <span className="text-red-400 text-xs">{reviewQueue.length} à revoir</span>
          )}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="h-2 rounded-full transition-all duration-300"
            style={{
              width: `${((currentIdx + 1) / total) * 100}%`,
              backgroundColor: current.cours.couleur,
            }}
          />
        </div>
      </div>

      <div className="max-w-xl mx-auto">
        <FlashCard
          key={`${phase}-${currentIdx}`}
          card={current.card}
          couleur={current.cours.couleur}
          onKnow={handleKnow}
          onReview={handleReview}
        />
      </div>
    </div>
  );
}

function FilterBtn({
  label,
  active,
  onClick,
  color,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      className="text-xs px-3 py-1 rounded-full border transition-colors"
      style={
        active
          ? { backgroundColor: color, borderColor: color, color: "#fff" }
          : { borderColor: "#d1d5db", color: "#6b7280" }
      }
    >
      {label}
    </button>
  );
}
```

- [ ] **Step 3 : Vérifier TypeScript**

```bash
cd /home/enzo/droitdescontrats/frontend && npx tsc --noEmit
```

Expected: aucune erreur

- [ ] **Step 4 : Vérifier dans le navigateur**

Ouvrir `http://localhost:5173/flashcards`. Les cartes s'affichent. Cliquer retourne la carte avec animation flip. Les boutons "Je savais ✅" et "❌ À revoir" s'affichent après le flip. Les cartes "À revoir" repassent en file de révision après le deck principal. Le compteur et la barre progressent correctement. En fin de deck, l'écran "🏆 Deck terminé !" s'affiche.

---

## Récapitulatif des commandes de démarrage

Après implémentation complète, pour lancer le site :

```bash
# Une seule fois (ou quand les PDFs changent)
cd /home/enzo/droitdescontrats && python3 extract.py

# Lancer le site
cd /home/enzo/droitdescontrats/frontend && npm run dev
# → http://localhost:5173
```
