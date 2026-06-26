/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        correct: "#22C55E",
        incorrect: "#EF4444",
      },
    },
  },
  plugins: [],
};
