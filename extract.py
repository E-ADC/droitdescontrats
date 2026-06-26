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
