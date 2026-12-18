import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0B0B0B",
        charcoal: "#171717",
        ivory: "#F5F0E8",
        ember: "#D65A2F",
        gold: "#C6A56B",
        ash: "#8B8781",
        smoke: "#232323",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        hindi: ["var(--font-hindi)", "var(--font-body)", "sans-serif"],
      },
      fontSize: {
        "display-sm": ["clamp(2rem, 5vw, 3rem)", { lineHeight: "0.98", letterSpacing: "-0.02em" }],
        "display-md": ["clamp(2.75rem, 7vw, 4.5rem)", { lineHeight: "0.95", letterSpacing: "-0.03em" }],
        "display-lg": ["clamp(3.25rem, 10vw, 7.5rem)", { lineHeight: "0.9", letterSpacing: "-0.035em" }],
      },
      boxShadow: {
        brutal: "6px 6px 0 0 #0B0B0B",
        "brutal-sm": "3px 3px 0 0 #0B0B0B",
        "brutal-gold": "6px 6px 0 0 #C6A56B",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(18px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
        marquee: "marquee 28s linear infinite",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};

export default config;
