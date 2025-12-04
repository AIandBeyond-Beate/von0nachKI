# Copilot Use-Case Navigator

Eine einfache Single-Page-App, mit der Business-Anwender ihren Use-Case beschreiben und passende Lösungswege mit Microsoft 365 Copilot finden können. Die App liefert eine Kurz-Einschätzung, schlägt mehrere Copilot-Workflows vor, empfiehlt den besten Weg und erzeugt auf Knopfdruck eine Schritt-für-Schritt-Anleitung.

## Features
- Eingabeformular mit optionalen Hinweisen zur Haupt-App und Priorität
- API-Stub-Aufrufe für `/api/analyzeUseCase` und `/api/guide` (Mock-Daten für lokale Nutzung, später austauschbar)
- Anzeige der JSON-Analyse inkl. Ampelstatus, Optionen, Pros/Cons und Beispiel-Prompts
- Markdown-Rendering der Detail-Anleitung
- Modernes, responsives UI in Deutsch

## Entwicklung
1. Öffne `index.html` im Browser. Die App nutzt React über CDN und liefert Mock-Antworten, solange `USE_MOCK_API = true` in `script.js` gesetzt ist.
2. Wenn ein Backend verfügbar ist, setze `USE_MOCK_API = false`. Die App erwartet zwei POST-Endpunkte:
   - `/api/analyzeUseCase` mit dem System-Prompt `ANALYZE_SYSTEM_PROMPT`
   - `/api/guide` mit dem System-Prompt `GUIDE_SYSTEM_PROMPT`
3. Hinterlege API-Key und Endpoint später im Backend; die System-Prompts sind in `script.js` kommentiert.

## Anpassung
- Styling: `styles.css`
- UI/Logik: `script.js`
- Assets/Fonts: CDN-Einbindungen in `index.html`
