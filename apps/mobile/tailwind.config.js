const { hairlineWidth } = require("nativewind/theme");

// Theme tokens are CSS variables in src/global.css. The named colors, sizes, and
// fonts below come from the same design. A new font size or radius name must also
// be listed in src/lib/utils.ts, or cn() will not know it conflicts with others.
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Quiet dividers and placeholder text.
        line: "#EBE7E1",
        subtle: "#6A7878",
        "primary-pressed": "#0F4D38",
        lime: "#D0FF64",
        "positive-soft": "#C4F5DB",
        "destructive-soft": "#FCEFF1",
        // Spending is close to income or to a limit.
        caution: "#825B16",
        "caution-soft": "#FFFAE6",
        "caution-strong": "#FFDD99",
      },
      // One family per weight: React Native does not pick a file by weight.
      fontFamily: {
        body: ["Inter_400Regular"],
        "body-medium": ["Inter_500Medium"],
        "body-semibold": ["Inter_600SemiBold"],
        display: ["CalSansUI-Medium"],
        "display-semibold": ["CalSansUI-SemiBold"],
      },
      fontSize: {
        heading: ["27px", "32px"],
        title: ["36px", "44px"],
        hero: ["48px", "56px"],
      },
      borderRadius: {
        control: "12px",
        sheet: "20px",
        panel: "24px",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      borderWidth: {
        hairline: hairlineWidth(),
      },
    },
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [require("tailwindcss-animate")],
};
