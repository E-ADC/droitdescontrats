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
