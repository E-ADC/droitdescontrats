import pdfplumber
import json
import re
import random
from pathlib import Path


COURSE_COLORS = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B"]
PDF_FILES = ["Cours n_1.pdf", "Cours n_2.pdf", "Cours n_3.pdf", "Cours n_4.pdf"]
COURSE_TITLES = [
    "Introduction au droit",
    "Formation du contrat",
    "Validité du contrat",
    "Effets du contrat",
]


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


def generate_flashcards(sections: list[dict]) -> list[dict]:
    """Generate flashcards from sections."""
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
    global_pool = list(dict.fromkeys(global_pool))

    cours_data = []
    for i, (_, sections) in enumerate(zip(PDF_FILES, all_sections)):
        titre = COURSE_TITLES[i]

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
