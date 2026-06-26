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
