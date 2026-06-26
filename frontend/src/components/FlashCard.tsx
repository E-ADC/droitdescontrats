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
