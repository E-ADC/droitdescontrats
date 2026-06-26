import { Routes, Route } from "react-router-dom";
import { useContent } from "./hooks/useContent";
import { ContentContext } from "./context/ContentContext";
import Navbar from "./components/Navbar";
import Synthese from "./pages/Synthese";
import QCM from "./pages/QCM";
import Flashcards from "./pages/Flashcards";

export default function App() {
  const { content, loading, error } = useContent();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        Chargement des cours...
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="flex items-center justify-center min-h-screen text-red-500 text-center px-4">
        <div>
          <p className="font-semibold mb-2">Contenu introuvable.</p>
          <p className="text-sm text-gray-500">
            Lance d'abord :{" "}
            <code className="bg-gray-100 px-1 rounded">python3 extract.py</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <ContentContext.Provider value={content}>
      <div className="min-h-screen">
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Synthese />} />
            <Route path="/qcm" element={<QCM />} />
            <Route path="/flashcards" element={<Flashcards />} />
          </Routes>
        </main>
      </div>
    </ContentContext.Provider>
  );
}
