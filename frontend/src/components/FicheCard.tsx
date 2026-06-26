import { useState } from "react";
import type { Cours } from "../types";

interface Props {
  cours: Cours;
}

export default function FicheCard({ cours }: Props) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <div
      className="bg-white rounded-xl shadow-sm border-t-4 overflow-hidden"
      style={{ borderColor: cours.couleur }}
    >
      <div className="p-5">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: cours.couleur }}
          />
          <h2 className="font-bold text-gray-800 text-base leading-tight">
            {cours.titre}
          </h2>
        </div>
        <p className="text-xs text-gray-400 mb-4 pl-6">
          {cours.fiches.length} section{cours.fiches.length > 1 ? "s" : ""}
        </p>

        <div className="space-y-2">
          {cours.fiches.map((fiche, idx) => (
            <div key={idx} className="border border-gray-100 rounded-lg overflow-hidden">
              <button
                className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              >
                <span className="text-sm font-medium text-gray-700 pr-2">
                  {fiche.titre}
                </span>
                <span
                  className="text-xl font-light flex-shrink-0 transition-transform duration-200"
                  style={{
                    color: cours.couleur,
                    display: "inline-block",
                    transform: openIdx === idx ? "rotate(45deg)" : "rotate(0deg)",
                  }}
                >
                  +
                </span>
              </button>
              {openIdx === idx && (
                <div className="px-4 pb-4 pt-1 bg-gray-50">
                  <ul className="space-y-2">
                    {fiche.points.map((point, pIdx) => (
                      <li key={pIdx} className="text-sm text-gray-600 flex gap-2">
                        <span
                          className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cours.couleur }}
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
