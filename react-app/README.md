# AIOU Coaching — React front-end (preview)

A React 18 + Vite + HTML5 + CSS3 front-end that lists the standalone tools in `/tools`.
It is **additive**: nothing outside `react-app/` is changed, and the existing static site keeps working.

## Develop
```bash
cd react-app
npm install
npm run dev      # local dev server
npm run build    # production build in react-app/dist
npm run preview  # preview the production build
```

## Structure
```text
react-app/
├── index.html
├── vite.config.js
└── src/
    ├── main.jsx            # entry
    ├── App.jsx             # hash-based routing (#/home, #/tools, #/about)
    ├── styles.css          # CSS3 variables, responsive, dark mode, reduced motion
    ├── components/         # Header, Footer, ToolCard
    ├── pages/              # Home, Tools, About
    └── data/tools.js       # tool catalog (add new tools here)
```

Tool links point to `/tools/<file>.html`, so serve the build from the same site root as the existing `tools/` folder.

## Notes
- Independent project, not affiliated with AIOU (disclaimer is in the footer and About page).
- `tools/humanizer.html` is intentionally not listed pending an academic-integrity review.
- Not deployed. Deployment/Netlify/Firebase config is unchanged.
