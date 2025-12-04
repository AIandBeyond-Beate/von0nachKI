const { useState } = React;

const USE_MOCK_API = true; // Toggle to false when real backend endpoints are available.

// System prompts live here to make provider swaps easy.
const ANALYZE_SYSTEM_PROMPT = `Du bist ein Experte für Microsoft 365 Copilot in Unternehmen... (vollständiger Prompt siehe Backend).`;
const GUIDE_SYSTEM_PROMPT = `Du bist ein Experte für Microsoft 365 Copilot und sollst eine ausführliche Anleitung schreiben... (vollständiger Prompt siehe Backend).`;

// Mock responses help during frontend development when no backend is present.
const mockAnalyzeResponse = {
  use_case_understanding:
    "Du möchtest täglich eingehende Kundenmails schneller beantworten und dabei Tonalität und Fakten konsistent halten.",
  can_solve_with_copilot: "yes",
  options: [
    {
      id: "option_1",
      title: "Antwortbibliothek in Outlook + Copilot nutzen",
      apps: ["Outlook", "Word", "Copilot"],
      description:
        "Organisiere typische Antworten in OneDrive/SharePoint und lass Copilot in Outlook passende Entwürfe generieren. Ergänze eine Word-Vorlage mit Stil- und Formulierungsregeln, die Copilot bei neuen Anfragen heranzieht.",
      steps_overview: "Vorlagen sammeln → Copilot in Outlook öffnen → Anfrage zusammenfassen lassen → Antwortentwurf erzeugen → Prüfen & senden",
      pros: ["Schnell startklar", "Bleibt direkt in Outlook"],
      cons: ["Manuelle Pflege der Vorlagen"],
      effort: "low",
      transparency: "medium",
      reusability: "medium",
    },
    {
      id: "option_2",
      title: "FAQ-Dokument in OneNote/Loop + Copilot-Abfragen",
      apps: ["OneNote", "Loop", "Teams", "Copilot"],
      description:
        "Baue ein gepflegtes FAQ-Dokument mit Beispielantworten und Richtlinien. Copilot fasst neue Anfragen zusammen, vergleicht sie mit den FAQs und erstellt individuelle Antworten, die du in Teams oder Outlook nutzen kannst.",
      steps_overview: "FAQ anlegen → Copilot mit Kontext füttern → Anfrage einordnen → Antwortvorschlag generieren → Qualität checken",
      pros: ["Hohe Transparenz durch gepflegtes FAQ", "Gut wiederverwendbar"],
      cons: ["Initialer Aufwand für FAQ-Struktur"],
      effort: "medium",
      transparency: "high",
      reusability: "high",
    },
    {
      id: "option_3",
      title: "Antwort-Varianten in Word verfeinern",
      apps: ["Word", "Copilot", "SharePoint"],
      description:
        "Nutze Word-Dokumente auf SharePoint als zentrale Wissensbasis. Copilot erstellt Varianten für unterschiedliche Kundensegmente, die du anschließend in Outlook einfügst.",
      steps_overview: "Wissensbasis sammeln → Copilot in Word starten → Varianten erzeugen → Beste Version auswählen → In Outlook einsetzen",
      pros: ["Flexibel bei verschiedenen Zielgruppen"],
      cons: ["Etwas mehr Klicks, da Wechsel zu Word"],
      effort: "medium",
      transparency: "medium",
      reusability: "medium",
    },
  ],
  recommended_option_id: "option_2",
  recommendation_reason:
    "Option 2 verbindet strukturierte FAQs mit Copilot und erfüllt damit dein Ziel, konsistente Antworten zu liefern. Sie bietet die höchste Transparenz und Wiederverwendbarkeit, weil du alle Regeln und Beispiele an einem Ort pflegst. Der Aufwand ist moderat und lohnt sich, sobald mehrere Kolleg:innen dieselben Antworten benötigen. Außerdem bleibst du in den Standard-M365-Apps ohne zusätzliche Tools.",
  example_prompts: [
    {
      app: "Teams",
      purpose: "Start-Prompt",
      prompt_text:
        "Fasse diese Kundenanfrage in 3 Sätzen zusammen und schlage eine passende Antwort basierend auf meinem FAQ-Notebook vor: [Text der Anfrage]",
    },
    {
      app: "Outlook",
      purpose: "Antwort generieren",
      prompt_text:
        "Erstelle einen professionellen Antwortentwurf auf Deutsch. Halte dich an den Ton und die Beispiele aus dem FAQ-Dokument im Team-Notizbuch.",
    },
    {
      app: "OneNote",
      purpose: "Qualitätscheck",
      prompt_text:
        "Prüfe die Antwort auf Widersprüche zu den FAQ-Einträgen und markiere fehlende Informationen, die ich nachtragen sollte.",
    },
  ],
  limitations:
    "Copilot ersetzt keine individuelle Freigabe. Prüfe heikle Aussagen manuell, stelle sicher, dass dein FAQ aktuell ist und du Zugriffe auf die relevanten Bereiche hast.",
};

const mockGuide = `# Übersicht\n- Du möchtest wiederkehrende Kundenmails effizient und konsistent beantworten.\n- Copilot nutzt ein FAQ-Notebook in OneNote/Loop als Wissensbasis.\n- Du arbeitest hauptsächlich in Teams und Outlook, ohne zusätzliche Tools.\n\n# Vorbereitung\n- Lege dein FAQ in OneNote oder Loop im passenden Team-Space ab (SharePoint/OneDrive).\n- Sammle Beispielantworten, Richtlinien, Formulierungen und Links zu Produktinfos.\n- Stelle sicher, dass alle Beteiligten Lesezugriff haben.\n- Halte typische Kundendaten bereit (Name, Anliegen, Bestellnummer).\n\n# Schritt-für-Schritt-Anleitung\n1. Öffne OneNote oder Loop und ergänze das FAQ mit den neuesten Fragen und geprüften Antworten.\n2. Starte Copilot in Teams: Bitte um eine Zusammenfassung der aktuellen Kundenanfrage und weise Copilot an, das FAQ-Notebook als Kontext zu nutzen.\n3. Lass Copilot die Anfrage den passenden FAQ-Einträgen zuordnen und einen ersten Antwortentwurf formulieren.\n4. Öffne Outlook, füge den Entwurf ein und bitte Copilot dort um eine stilistische Feinjustierung (Ton, Länge, nächste Schritte).\n5. Lies den finalen Entwurf komplett gegen, ergänze fehlende Details, und sende die Mail.\n\n# Beispiel-Prompts\n- Start-Prompt (Teams): "Fasse diese Kundenanfrage in 3 Sätzen zusammen und nenne, welche FAQ-Abschnitte relevant sind: [Text]"\n- Verfeinerung (Outlook): "Formuliere den Entwurf verbindlicher, halte dich an die Stilregeln im FAQ und füge einen nächsten Schritt hinzu."\n- Qualitätskontrolle (OneNote): "Prüfe den Entwurf auf Widersprüche zu unseren FAQ-Richtlinien und markiere offene Punkte."\n- Zusammenfassung (Teams): "Erstelle eine kurze Zusammenfassung der Antwort für mein Team-Update."\n\n# Grenzen & Risiken\n- Copilot kennt nur Inhalte, auf die du und das Team Zugriff haben. Fehlende oder veraltete FAQ-Einträge führen zu schwächeren Antworten.\n- Prüfe rechtliche oder preisliche Angaben immer manuell.\n- Bei sensiblen Themen oder Eskalationen sollte eine zweite Person die Antwort gegenlesen.\n- Sprachstil hängt vom gepflegten FAQ ab: Aktualisiere es regelmäßig, damit Copilot konsistent bleibt.`;

function LoadingDots() {
  return (
    <span className="loading" aria-live="polite">
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
      <span>Wird geladen ...</span>
    </span>
  );
}

function ErrorBanner({ message }) {
  if (!message) return null;
  return <div className="error">{message}</div>;
}

function OptionCard({ option, recommended }) {
  return (
    <div className={`option-card ${recommended ? "highlight" : ""}`}>
      <h4>{option.title}</h4>
      <div className="app-chips">
        {option.apps.map((app) => (
          <span key={app} className="chip">
            {app}
          </span>
        ))}
      </div>
      <p>{option.description}</p>
      <p className="helper-text">{option.steps_overview}</p>
      <div className="meta">
        <span>Aufwand: {option.effort}</span>
        <span>Transparenz: {option.transparency}</span>
        <span>Wiederverwendbar: {option.reusability}</span>
      </div>
      <div>
        <strong>Pros:</strong>
        <ul className="list">
          {option.pros.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
        <strong>Cons:</strong>
        <ul className="list">
          {option.cons.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
      {recommended && <div className="badge green">Empfohlener Weg</div>}
    </div>
  );
}

function Badge({ status }) {
  if (!status) return null;
  const map = {
    yes: { label: "Mit Copilot gut machbar", className: "green" },
    partially: { label: "Teilweise mit Copilot lösbar", className: "yellow" },
    no: { label: "Nicht sinnvoll nur mit Copilot lösbar", className: "red" },
  };
  const cfg = map[status] || map.partially;
  return <div className={`badge ${cfg.className}`}>{cfg.label}</div>;
}

function ExamplePrompts({ prompts }) {
  if (!prompts || !prompts.length) return null;
  return (
    <div>
      <h4>Beispiel-Prompts</h4>
      <div className="options-grid">
        {prompts.map((p, idx) => (
          <div key={idx} className="option-card">
            <div className="chip">{p.app}</div>
            <strong>{p.purpose}</strong>
            <p className="helper-text">{p.prompt_text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MarkdownView({ content }) {
  if (!content) return null;
  const html = marked.parse(content);
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}

function App() {
  const [useCaseText, setUseCaseText] = useState("");
  const [mainAppHint, setMainAppHint] = useState("Unklar / egal");
  const [priority, setPriority] = useState("Keine besondere Priorität");
  const [analysis, setAnalysis] = useState(null);
  const [guide, setGuide] = useState("");
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingGuide, setLoadingGuide] = useState(false);
  const [error, setError] = useState("");

  const payloadBase = {
    use_case_text: useCaseText,
    main_app_hint: mainAppHint === "Unklar / egal" ? null : mainAppHint,
    priority: priority === "Keine besondere Priorität" ? null : priority,
  };

  async function analyzeUseCase() {
    if (!useCaseText.trim()) return;
    setError("");
    setLoadingAnalysis(true);
    setGuide("");
    try {
      let result;
      if (USE_MOCK_API) {
        // Simulate latency
        await new Promise((res) => setTimeout(res, 600));
        result = mockAnalyzeResponse;
      } else {
        const response = await fetch("/api/analyzeUseCase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadBase),
        });
        if (!response.ok) throw new Error("API-Fehler");
        result = await response.json();
      }
      setAnalysis(result);
    } catch (err) {
      console.error(err);
      setError(
        "Da ist etwas schiefgelaufen. Versuch es bitte später noch einmal oder formuliere deinen Use-Case etwas konkreter."
      );
    } finally {
      setLoadingAnalysis(false);
    }
  }

  async function fetchGuide() {
    if (!analysis) return;
    setError("");
    setLoadingGuide(true);
    try {
      let result;
      if (USE_MOCK_API) {
        await new Promise((res) => setTimeout(res, 600));
        result = { guide_markdown: mockGuide };
      } else {
        const response = await fetch("/api/guide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payloadBase, analysis_result: analysis }),
        });
        if (!response.ok) throw new Error("API-Fehler");
        result = await response.json();
      }
      setGuide(result.guide_markdown || result.guide || "");
    } catch (err) {
      console.error(err);
      setError(
        "Da ist etwas schiefgelaufen. Versuch es bitte später noch einmal oder formuliere deinen Use-Case etwas konkreter."
      );
    } finally {
      setLoadingGuide(false);
    }
  }

  return (
    <main>
      <div className="header">
        <h1>Copilot Use-Case Navigator</h1>
        <p>Finde den besten Weg, deinen Use-Case mit Microsoft 365 Copilot zu lösen.</p>
      </div>

      <div className="grid">
        <section className="card">
          <h3 className="section-title">Use-Case eingeben</h3>
          <label htmlFor="usecase">Beschreibe deinen Use-Case im Arbeitsalltag so konkret wie möglich.</label>
          <textarea
            id="usecase"
            placeholder="Beispiel: Ich bekomme jeden Tag viele ähnliche Kundenanfragen per E-Mail und möchte mit Copilot schnell passende Antworten schreiben."
            value={useCaseText}
            onChange={(e) => setUseCaseText(e.target.value)}
          />
          <p className="helper-text">Alle Texte bleiben in deinem Browser, bis du einen API-Call auslöst.</p>

          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "12px" }}>
            <div>
              <label>Haupt-App (optional)</label>
              <select value={mainAppHint} onChange={(e) => setMainAppHint(e.target.value)}>
                {["Unklar / egal", "Outlook", "Teams", "Word", "Excel", "PowerPoint", "OneNote", "Loop", "SharePoint / OneDrive"].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label>Was ist dir am wichtigsten?</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {["Wenig manueller Aufwand", "Hohe Transparenz der Entscheidung", "Gut wiederverwendbar für ähnliche Fälle", "Keine besondere Priorität"].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="controls">
            <button className="primary" onClick={analyzeUseCase} disabled={!useCaseText.trim() || loadingAnalysis}>
              {loadingAnalysis ? <LoadingDots /> : "Kurz einschätzen"}
            </button>
            <button
              className="secondary"
              onClick={fetchGuide}
              disabled={!analysis || loadingGuide}
              aria-disabled={!analysis}
            >
              {loadingGuide ? <LoadingDots /> : "Schritt-für-Schritt-Anleitung anzeigen"}
            </button>
          </div>
          <ErrorBanner message={error} />
          <p className="helper-text">
            API-Endpunkte: POST /api/analyzeUseCase (System-Prompt im Code) und POST /api/guide. Provider & Keys kannst du
            später über Umgebungsvariablen hinterlegen.
          </p>
        </section>

        <section className="card">
          <h3 className="section-title">Kurz-Einschätzung</h3>
          {loadingAnalysis && <LoadingDots />}
          {!analysis && !loadingAnalysis && <p className="helper-text">Hier siehst du gleich die Bewertung und Optionen.</p>}
          {analysis && (
            <div>
              <Badge status={analysis.can_solve_with_copilot} />
              <p className="analysis-summary">{analysis.use_case_understanding}</p>
              <p>
                <strong>Empfehlung:</strong> {analysis.recommendation_reason}
              </p>
              <h4>Optionen</h4>
              <div className="options-grid">
                {analysis.options.map((opt) => (
                  <OptionCard
                    key={opt.id}
                    option={opt}
                    recommended={opt.id === analysis.recommended_option_id}
                  />
                ))}
              </div>
              <ExamplePrompts prompts={analysis.example_prompts} />
              <div style={{ marginTop: "12px" }}>
                <h4>Grenzen & Risiken</h4>
                <p className="helper-text">{analysis.limitations}</p>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: "16px" }}>
        <h3 className="section-title">Detail-Anleitung</h3>
        {loadingGuide && <LoadingDots />}
        {!guide && !loadingGuide && <p className="helper-text">Starte eine Analyse und klicke dann auf die Detail-Anleitung.</p>}
        {guide && <MarkdownView content={guide} />}
      </section>

      <p className="footer-hint">
        System-Prompts sind im Code hinterlegt. Tausche den LLM-Provider über API-Key/Endpoint-Variablen aus, sobald ein Backend
        verfügbar ist.
      </p>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
