import { useContentContext } from "../context/ContentContext";
import FicheCard from "../components/FicheCard";

export default function Synthese() {
  const content = useContentContext();
  if (!content) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Fiches de Synthèse</h1>
      <p className="text-sm text-gray-400 mb-6">
        Cliquez sur une section pour la développer.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {content.cours.map((cours) => (
          <FicheCard key={cours.id} cours={cours} />
        ))}
      </div>
    </div>
  );
}
