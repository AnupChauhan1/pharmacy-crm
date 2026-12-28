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
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          orange: "#F26522",
          peach: "#FFF3EC",
          espresso: "#1E1916",
          cream: "#F7F4F0",
          line: "#ECE7E1",
        },
      },
    },
  },
  plugins: [],
};

export default config;
