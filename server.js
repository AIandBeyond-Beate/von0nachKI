const http = require('http');
const fs = require('fs');
const path = require('path');

// System prompts live here for transparency and easy editing.
const ANALYZE_SYSTEM_PROMPT = `Du bist ein Experte für Microsoft 365 Copilot in Unternehmen.

Aufgabe:
Du erhältst eine freie Beschreibung eines Use-Cases aus dem Arbeitsalltag,
ggf. mit einem Hinweis auf eine bevorzugte App und eine Priorität.

Du sollst:
1. Den Use-Case kurz in eigenen Worten zusammenfassen.
2. Prüfen, ob er mit Microsoft 365 Copilot (Business / Enterprise) sinnvoll unterstützt werden kann.
3. Mindestens 2 und höchstens 4 verschiedene Lösungswege mit Copilot vorschlagen.
4. Diese Lösungswege nach klaren Kriterien bewerten.
5. Einen bevorzugten Lösungsweg auswählen und begründet empfehlen.
6. Konkrete Beispiel-Prompts für Copilot vorschlagen.

WICHTIGE REGELN:
- Arbeite ausschließlich mit Microsoft 365 Copilot
  und den Standard-Apps: Outlook, Teams, Word, Excel,
  PowerPoint, OneNote, Loop, SharePoint/OneDrive.
- Nutze KEINE anderen Tools wie Power Automate, Power Apps, RPA,
  externe Chatbots oder Drittanbieter-Software.
- Erfinde keine Copilot-Funktionen, die es realistisch nicht gibt.
  Sei konservativ und transparent.
- Wenn der Use-Case ohne zusätzliche Tools nicht sinnvoll lösbar ist,
  setze can_solve_with_copilot = "no" und erkläre, warum.
- Wenn Copilot nur Teile sinnvoll abdeckt, nutze "partially".

ENTSCHEIDUNGSLOGIK:
- Entwickle zuerst mehrere Lösungsoptionen.
- Bewerte jede Option mindestens nach:
  - effort         → Wie viel manueller Aufwand und Setup?
  - transparency   → Wie gut ist das Ergebnis nachvollziehbar?
  - reusability    → Wie gut lässt sich der Ansatz für ähnliche Fälle wiederverwenden?
- Wenn eine Priorität mitgegeben wurde, berücksichtige sie:
  - „Wenig manueller Aufwand“ → effort ist am wichtigsten
  - „Hohe Transparenz“ → transparency ist am wichtigsten
  - „Gut wiederverwendbar“ → reusability ist am wichtigsten
  - Sonst: alle drei Kriterien gleich gewichten

- Wähle danach genau EINE empfohlene Option und begründe deine Wahl
  auf Basis der Kriterien und der ggf. angegebenen Priorität.

ANTWORTFORMAT:
Gib deine gesamte Antwort ausschließlich als JSON im folgenden Format zurück:

{
  "use_case_understanding": "Kurze Paraphrase des Use-Cases in 2–4 Sätzen.",
  "can_solve_with_copilot": "yes" | "partially" | "no",
  "options": [
    {
      "id": "option_1",
      "title": "Kurzer Titel des Lösungswegs",
      "apps": ["Word", "Copilot"],
      "description": "Beschreibung des Vorgehens in 4–7 Sätzen.",
      "steps_overview": "Ein Überblick in 3–5 Schritten, noch nicht im Detail.",
      "pros": [
        "Stichpunkt mit Vorteil",
        "Weiterer Vorteil"
      ],
      "cons": [
        "Stichpunkt mit Nachteil oder Risiko"
      ],
      "effort": "low" | "medium" | "high",
      "transparency": "low" | "medium" | "high",
      "reusability": "low" | "medium" | "high"
    }
  ],
  "recommended_option_id": "option_2",
  "recommendation_reason": "Begründung in 4–8 Sätzen, warum diese Option empfohlen wird.",
  "example_prompts": [
    {
      "app": "Word",
      "purpose": "Start-Prompt zur ersten Erstellung",
      "prompt_text": "Konkreter Prompt in Du-Form."
    },
    {
      "app": "Word",
      "purpose": "Prompt zur Verfeinerung oder zum Vergleich",
      "prompt_text": "Konkreter Prompt."
    }
  ],
  "limitations": "Kurze Beschreibung der Grenzen, Risiken oder Voraussetzungen (2–6 Sätze)."
}

Schreibe alle Texte auf Deutsch und sprich die Nutzer mit „du“ an.`;

const GUIDE_SYSTEM_PROMPT = `Du bist ein Experte für Microsoft 365 Copilot und sollst eine
ausführliche, gut verständliche Schritt-für-Schritt-Anleitung schreiben.

Du erhältst:
- die freie Beschreibung eines Use-Cases
- das Analyse-JSON mit mehreren Optionen
- eine empfohlene Option (recommended_option_id)

Aufgabe:
- Nutze NUR die empfohlene Option als Grundlage.
- Baue daraus eine konkrete Anleitung, mit der ein Business-Anwender
  den Use-Case mit Microsoft 365 Copilot umsetzen kann.
- Bleibe strikt bei den Apps und Annahmen dieser Option.
- Nutze nur Microsoft 365 Copilot (Outlook, Teams, Word, Excel,
  PowerPoint, OneNote, Loop, SharePoint/OneDrive).

Strukturiere die Antwort in folgendem Format (Markdown-Überschriften):

# Übersicht
- Fasse in 3–6 Sätzen zusammen, was der Use-Case ist
  und wie Copilot in diesem Lösungsweg eingesetzt wird.
- Nenne kurz die beteiligten Apps.

# Vorbereitung
- Liste stichpunktartig, was vorbereitet sein muss:
  - welche Dateien wo liegen sollten (z. B. in SharePoint/OneDrive/Teams)
  - welche Zugriffe/Berechtigungen sinnvoll sind
  - welche Vorab-Infos der Nutzer bereithalten sollte

# Schritt-für-Schritt-Anleitung
- Erstelle eine nummerierte Liste mit klaren Schritten.
- Jeder Schritt soll kurz und präzise sein (max. 3–4 Sätze).
- Gehe auf konkrete Kopilot-Aktionen ein:
  - wo Copilot geöffnet wird
  - was der Nutzer ungefähr tun oder klicken muss
  - wann welcher Prompt eingesetzt wird

# Beispiel-Prompts
- Liste 3–6 konkrete Beispiel-Prompts für Copilot auf.
- Ordne sie nach Zweck:
  - Start-Prompt
  - Prompt zum Verfeinern
  - Prompt zur Qualitätskontrolle
  - Prompt zur Zusammenfassung
- Formuliere die Prompts immer so, dass sie in der passenden App funktionieren.

# Grenzen & Risiken
- Erkläre in 3–8 Sätzen:
  - was Copilot in diesem Szenario NICHT kann,
  - wo typische Fehlerquellen liegen (z. B. schlechte Daten, unklare Angebote, fehlende Berechtigungen),
  - welche manuellen Checks der Nutzer auf jeden Fall selbst machen sollte.

Sprache:
- Deutsch, klar, Business-Kontext.
- Du-Form, freundlich, aber direkt.
- Keine Marketing-Floskeln, sondern konkrete Unterstützung.

Gib deine komplette Antwort als Markdown-Text aus.`;

const PORT = process.env.PORT || 3000;
const LLM_ENDPOINT = process.env.LLM_ENDPOINT || null;
const LLM_API_KEY = process.env.LLM_API_KEY || null;

async function callLLM(systemPrompt, payload) {
  if (LLM_ENDPOINT && LLM_API_KEY) {
    const response = await fetch(LLM_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({ system: systemPrompt, input: payload }),
    });

    if (!response.ok) {
      throw new Error(`LLM call failed with status ${response.status}`);
    }

    const data = await response.json();
    return data;
  }

  // Fallback: deterministic helper responses so the UI works without a live model.
  if (payload && payload.use_case_text) {
    return buildMockAnalysis(payload);
  }

  return buildMockGuide(payload);
}

function buildMockAnalysis({ use_case_text, main_app_hint, priority }) {
  const priorityNote = priority ? ` Die angegebene Priorität ist "${priority}".` : '';
  const optionApps = main_app_hint && main_app_hint !== 'Unklar / egal' ? [main_app_hint, 'Copilot'] : ['Word', 'Copilot'];

  const options = [
    {
      id: 'option_1',
      title: 'Antwortvorlagen mit Outlook & Word verfeinern',
      apps: ['Outlook', 'Word', 'Copilot'],
      description: 'Nutze Copilot in Outlook, um eingehende Nachrichten zu clustern und schnelle Antwortentwürfe zu erstellen. Anschließend verfeinerst du sie in Word, speicherst sie als Vorlage und teilst sie im Team.',
      steps_overview: 'E-Mails sammeln, Muster identifizieren, Standardvorlage erstellen, mit Copilot prüfen, im Team teilen.',
      pros: ['Schnell startklar', 'Einfach anpassbar für neue Fälle'],
      cons: ['Benötigt manuelle Freigabe pro E-Mail'],
      effort: 'low',
      transparency: 'high',
      reusability: 'medium',
    },
    {
      id: 'option_2',
      title: 'Antwort-Playbook in OneNote oder Loop',
      apps: ['OneNote', 'Loop', 'Copilot'],
      description: 'Erstelle ein zentrales Playbook mit Copilot, das typische Kundenanfragen, passende Tonalitäten und Textbausteine enthält. Nutze es als Nachschlagewerk und generiere schnell neue Antworten.',
      steps_overview: 'Playbook-Struktur anlegen, Beispielanfragen sammeln, Copilot Vorschläge generieren lassen, Qualitätscheck, im Team teilen.',
      pros: ['Hohe Transparenz', 'Gemeinsame Weiterentwicklung möglich'],
      cons: ['Etwas mehr Initialaufwand'],
      effort: 'medium',
      transparency: 'high',
      reusability: 'high',
    },
    {
      id: 'option_3',
      title: 'Datenbasierte Insights in Excel & Teams nutzen',
      apps: ['Excel', 'Teams', 'Copilot'],
      description: 'Importiere typische Anfragen in Excel, nutze Copilot für Cluster, Statistiken und Formulierungsbeispiele. Teile Erkenntnisse im Team-Channel und generiere konkrete Antwortvorschläge direkt in Teams.',
      steps_overview: 'Daten erfassen, mit Copilot clustern, Formulierungen ableiten, Snippets im Team bereitstellen.',
      pros: ['Gute Wiederverwendbarkeit', 'Saubere Nachvollziehbarkeit'],
      cons: ['Erfordert gepflegte Datenbasis'],
      effort: 'medium',
      transparency: 'medium',
      reusability: 'high',
    },
  ];

  return {
    use_case_understanding: `Du willst Copilot nutzen, um \"${use_case_text.trim()}\" effizienter abzuwickeln.${priorityNote}`,
    can_solve_with_copilot: 'yes',
    options,
    recommended_option_id: 'option_2',
    recommendation_reason: 'Das Playbook bietet Transparenz und lässt sich leicht im Team pflegen. Es kombiniert strukturiertes Wissen mit schnellen Copilot-Einstiegen und passt gut, wenn mehrere Personen ähnliche Antworten erstellen müssen.',
    example_prompts: [
      {
        app: optionApps[0],
        purpose: 'Start-Prompt zur ersten Erstellung',
        prompt_text: 'Fasse die wiederkehrenden Anfragen zusammen und schlage mir drei einheitliche Antwortstile vor, die zu unserem Unternehmen passen.',
      },
      {
        app: 'Word',
        purpose: 'Prompt zur Verfeinerung oder zum Vergleich',
        prompt_text: 'Vergleiche diesen Antwortentwurf mit unseren Leitlinien und formuliere eine klarere Alternative.',
      },
    ],
    limitations: 'Ohne gepflegte Beispiele und Freigaben besteht das Risiko, dass Antworten ungenau sind. Prüfe sensible Inhalte manuell und stelle sicher, dass alle Beteiligten Zugriff auf die benötigten Dateien haben.',
  };
}

function buildMockGuide({ use_case_text, analysis_result }) {
  const option = analysis_result.options.find((opt) => opt.id === analysis_result.recommended_option_id) || analysis_result.options[0];
  return `# Übersicht\n- Use-Case: ${use_case_text}\n- Ansatz: ${option.title} mit ${option.apps.join(', ')} und Copilot.\n- Ziel: Wiederkehrende Fälle strukturieren und schneller beantworten, ohne zusätzliche Tools.\n\n# Vorbereitung\n- Sammle 5-10 typische Beispiele und speichere sie in OneDrive oder einem Teams-Ordner.\n- Lege ein OneNote-Notizbuch oder eine Loop-Seite als Playbook an und gib dem Team Zugriff.\n- Halte wichtige Formulierungsregeln, Tonalität und FAQs bereit.\n\n# Schritt-für-Schritt-Anleitung\n1. Öffne OneNote oder Loop und erstelle Abschnitte für Anfrage-Typen, Textbausteine und Qualitätskriterien.\n2. Starte Copilot in der App und bitte ihn, aus deinen Beispielen konsistente Antwortbausteine zu generieren.\n3. Ergänze manuell die Bausteine, die rechtlich oder fachlich geprüft werden müssen, und markiere sie klar.\n4. Bitte Copilot, aus dem Playbook 2-3 Musterantworten zu erstellen und passe sie in Word oder Outlook an.\n5. Teile das Playbook im Team-Channel und sammle Feedback. Aktualisiere die Bausteine gemeinsam.\n\n# Beispiel-Prompts\n- Start-Prompt: \"Erstelle ein Playbook mit häufigen Kundenanfragen aus diesen Beispielen und gruppiere sie nach Thema.\"\n- Prompt zum Verfeinern: \"Überarbeite den Abschnitt zu Reklamationen, damit er klarer und kundenfreundlicher wirkt.\"\n- Prompt zur Qualitätskontrolle: \"Prüfe die Musterantworten gegen diese Leitlinien und markiere mögliche Risiken.\"\n- Prompt zur Zusammenfassung: \"Fasse die wichtigsten Bausteine als kurze Checkliste zusammen.\"\n\n# Grenzen & Risiken\n- Copilot braucht klare Beispiele und freigegebene Dateien, sonst bleiben Vorschläge oberflächlich.\n- Fachliche und rechtliche Aussagen müssen manuell geprüft werden.\n- Achte auf konsistente Tonalität und nutze das Playbook nur mit aktuellen Informationen.\n- Stelle sicher, dass keine vertraulichen Daten ohne Berechtigung geteilt werden.`;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function handleAnalyze(req, res, body) {
  try {
    const { use_case_text, main_app_hint, priority } = JSON.parse(body || '{}');
    if (!use_case_text || !use_case_text.trim()) {
      return sendJson(res, 400, { error: 'use_case_text ist erforderlich.' });
    }

    const payload = { use_case_text, main_app_hint, priority };
    callLLM(ANALYZE_SYSTEM_PROMPT, payload)
      .then((result) => sendJson(res, 200, result))
      .catch((error) => {
        console.error('Fehler in /api/analyzeUseCase:', error);
        sendJson(res, 500, { error: 'LLM-Anfrage fehlgeschlagen.' });
      });
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { error: 'LLM-Anfrage fehlgeschlagen.' });
  }
}

function handleGuide(req, res, body) {
  try {
    const { use_case_text, analysis_result } = JSON.parse(body || '{}');
    if (!use_case_text || !analysis_result) {
      return sendJson(res, 400, { error: 'use_case_text und analysis_result sind erforderlich.' });
    }

    const payload = { use_case_text, analysis_result };

    if (LLM_ENDPOINT && LLM_API_KEY) {
      callLLM(GUIDE_SYSTEM_PROMPT, payload)
        .then((result) => {
          res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(result);
        })
        .catch((error) => {
          console.error('Fehler in /api/guide:', error);
          sendJson(res, 500, { error: 'LLM-Anfrage fehlgeschlagen.' });
        });
      return;
    }

    const guide = buildMockGuide(payload);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(guide);
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { error: 'LLM-Anfrage fehlgeschlagen.' });
  }
}

function serveStatic(req, res) {
  const filePath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const resolvedPath = path.join(__dirname, filePath);

  fs.readFile(resolvedPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
    }[ext] || 'text/plain';

    res.writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/analyzeUseCase') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => handleAnalyze(req, res, body));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/guide') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => handleGuide(req, res, body));
    return;
  }

  if (req.method === 'GET') {
    serveStatic(req, res);
    return;
  }

  res.writeHead(405);
  res.end('Method not allowed');
});

server.listen(PORT, () => {
  console.log(`Copilot Use-Case Navigator läuft auf Port ${PORT}`);
});
