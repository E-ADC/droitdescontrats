# Droit des Contrats — Site de Révision

Site de révision interactif pour les cours de droit des contrats.  
Trois modes : **Fiches de synthèse**, **QCM**, **Flashcards**.

---

## Ce qu'il faut avoir installé

- **Python 3.12+** — [python.org](https://www.python.org/downloads/)
- **Node.js 20+** — [nodejs.org](https://nodejs.org/)

Vérifier les versions :
```bash
python3 --version   # doit afficher 3.12 ou plus
node --version      # doit afficher v20 ou plus
```

---

## Installation (une seule fois)

### 1. Installer les dépendances Python

```bash
python3 -m pip install pdfplumber pytest
```

> Si tu es sur Ubuntu/Debian et que pip n'est pas disponible :
> ```bash
> curl -sS https://bootstrap.pypa.io/get-pip.py | python3 - --user --break-system-packages
> python3 -m pip install pdfplumber pytest --break-system-packages
> ```

### 2. Générer le contenu depuis les PDFs

Place-toi dans le dossier du projet, puis lance :
```bash
python3 extract.py
```

Tu dois voir :
```
✓ content.json généré : 4 cours
  Cours 1: ... fiches | ... QCM | ... flashcards
  ...
```

### 3. Installer les dépendances du site

```bash
cd frontend
npm install
```

---

## Lancer le site

```bash
cd frontend
npm run dev
```

Ouvre ensuite **http://localhost:5173** dans ton navigateur.

---

## Ce que fait chaque section

| Section | Description |
|---------|-------------|
| **Fiches** | Résumés des cours, organisés par chapitre. Clique sur une section pour la dérouler. |
| **QCM** | 15 questions tirées aléatoirement. Filtre par cours si tu veux te concentrer sur un seul. |
| **Flashcards** | Cartes à retourner. "Je savais" pour passer, "À revoir" pour les revoir à la fin du deck. |

---

## Structure du projet

```
droitdescontrats/
├── Cours n_1.pdf       ← les cours (ne pas déplacer)
├── Cours n_2.pdf
├── Cours n_3.pdf
├── Cours n_4.pdf
├── extract.py          ← génère le contenu depuis les PDFs
└── frontend/           ← le site web
```

> **Note :** si tu modifies les PDFs ou ajoutes du contenu, relance `python3 extract.py` pour mettre à jour le site.
