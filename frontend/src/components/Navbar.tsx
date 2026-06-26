import { NavLink } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Fiches" },
  { to: "/qcm", label: "QCM" },
  { to: "/flashcards", label: "Flashcards" },
];

export default function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 flex items-center gap-8 h-16">
        <span className="font-bold text-gray-800 text-lg select-none">
          ⚖️ Droit des Contrats
        </span>
        <div className="flex gap-6">
          {LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `text-sm font-medium pb-1 border-b-2 transition-colors ${
                  isActive
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}
