import pytest
from extract import extract_sections, generate_flashcards, build_distractor_pool, generate_qcm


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
