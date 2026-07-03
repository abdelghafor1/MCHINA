/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        canvas: "#F8FFFC",
        ink: "#10231D",
        muted: "#6B7C76",
        emerald: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
          900: "#064E3B",
        },
        indigo: {
          50: "#EEF2FF",
          500: "#6366F1",
          600: "#4F46E5",
          700: "#4338CA",
        },
        violet: {
          500: "#8B5CF6",
          600: "#7C3AED",
        },
        amber: {
          100: "#FEF3C7",
          500: "#F59E0B",
        },
      },
      boxShadow: {
        premium: "0 18px 45px rgba(6, 78, 59, 0.14)",
      },
      fontFamily: {
        display: ["System"],
        body: ["System"],
      },
    },
  },
  plugins: [],
};
