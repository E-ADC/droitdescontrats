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
