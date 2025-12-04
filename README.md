# Copilot Use-Case Navigator

Eine kleine Single-Page-App, die Business-Anwender:innen dabei unterstützt, Use-Cases so zu formulieren, dass sie mit Microsoft 365 Copilot gelöst werden können. Die App bietet eine Kurz-Einschätzung mit mehreren Lösungswegen sowie eine detaillierte Schritt-für-Schritt-Anleitung für die empfohlene Option.

## Entwicklung & Start

1. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
2. App starten (entwicklerfreundlicher Express-Server mit API & statischen Dateien):
   ```bash
   npm start
   ```
3. Browser öffnen und `http://localhost:3000` aufrufen.

## API-Konfiguration

Die LLM-Aufrufe sind gekapselt und können über Umgebungsvariablen auf einen Provider umgestellt werden:

- `LLM_ENDPOINT` – URL des Modellendpunkts (POST, erwartet JSON)
- `LLM_API_KEY` – API-Key für den Provider

Ohne gesetzte Variablen liefert der Server deterministische Mock-Antworten, damit das UI nutzbar bleibt.

### System-Prompts
- Analyse: direkt in `server.js` in der Konstanten `ANALYZE_SYSTEM_PROMPT`
- Anleitung: in `server.js` in der Konstanten `GUIDE_SYSTEM_PROMPT`

## Frontend-Flow

- Use-Case eingeben, optional Haupt-App und Priorität wählen.
- **Kurz einschätzen** ruft `POST /api/analyzeUseCase` auf und zeigt Optionen, Ampel-Badge, Empfehlung und Beispiel-Prompts.
- **Schritt-für-Schritt-Anleitung** ruft `POST /api/guide` auf und rendert die Markdown-Antwort für die empfohlene Option.

## Beschränkungen

Alle vorgeschlagenen Lösungen nutzen ausschließlich Microsoft 365 Copilot und die Standard-Apps (Outlook, Teams, Word, Excel, PowerPoint, OneNote, Loop, SharePoint/OneDrive). Externe Tools oder Power Platform sind bewusst ausgeschlossen.
