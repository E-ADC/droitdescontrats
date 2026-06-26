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
