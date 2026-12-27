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
        bg: "#FAFAFA",
        card: "#FFFFFF",
        darkbg: "#09090B",
        darkcard: "#111113",
      },
    },
  },
  plugins: [],
};

export default config;
