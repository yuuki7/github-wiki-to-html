// PostCSS configuration: Tailwind CSS v4 runs as a PostCSS
// plugin. The stylesheet itself is CSS-first (src/app/globals.css);
// there is no tailwind.config.js.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
