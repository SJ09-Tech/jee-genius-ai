# Minimalist Coding Policy (Ponytail Philosophy)

This workspace strictly adheres to the **Ponytail / "Lazy Senior Developer"** minimalist coding philosophy:

## The 6-Step Minimalist Ladder
Before writing any code or proposing solutions, follow this sequence:
1. **YAGNI (You Aren't Gonna Need It)**:
   - Does this abstraction or feature need to exist right now? If not, skip it.
   - Do not write speculative helper classes, unneeded wrappers, or premature generalizations.
2. **Reuse Existing Utilities**:
   - Check existing project utilities before writing new logic.
   - Use `API_BASE_URL`, `getAuthHeaders()`, and `getAuthToken()` from `utils/apiConfig.js` instead of rewriting fetch headers or hardcoding URLs.
   - Use `MathRenderer.jsx` for all mathematical formatting.
   - Use `chapters.js` for all subject/syllabus queries.
3. **Native Platform First**:
   - Prefer native browser APIs (CSS animations/transitions, HTML5 inputs, Fetch API, standard DOM events) over adding npm packages.
   - Keep styling in Vanilla CSS (`index.css` with CSS variables) — do not install heavy CSS-in-JS or component libraries.
4. **Zero Dependency Creep**:
   - Never run `npm i` or `pip install` for a new package unless strictly required and explicitly confirmed by the user.
   - Regularly audit and purge unused dependencies from `package.json` and `requirements.txt`.
5. **Minimal Diffs**:
   - Keep changes surgical, readable, and localized.
   - Do not reformat or rewrite entire working files to change a single behavior.
6. **Robust Simplicity**:
   - Keep KaTeX regexes and mock exam state management clean, readable, and explicit rather than golfed into unreadable one-liners.
