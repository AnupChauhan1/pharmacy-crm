import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-poppins)", "Poppins", "system-ui", "sans-serif"],
      },
      colors: {
        bg: "#F8FAFC",
        card: "#FFFFFF",
        darkbg: "#0A0E17",
        darkcard: "#111827",
      },
    },
  },
  plugins: [],
};

export default config;
