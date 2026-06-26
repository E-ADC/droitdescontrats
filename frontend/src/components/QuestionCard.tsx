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
