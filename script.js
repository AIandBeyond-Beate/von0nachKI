const useCaseInput = document.getElementById('useCaseInput');
const mainAppSelect = document.getElementById('mainApp');
const prioritySelect = document.getElementById('priority');
const analyzeBtn = document.getElementById('analyzeBtn');
const guideBtn = document.getElementById('guideBtn');
const statusText = document.getElementById('statusText');
const feasibilityBadge = document.getElementById('feasibilityBadge');
const useCaseSummary = document.getElementById('useCaseSummary');
const optionsContainer = document.getElementById('optionsContainer');
const promptsContainer = document.getElementById('promptsContainer');
const limitationsContainer = document.getElementById('limitationsContainer');
const guideContent = document.getElementById('guideContent');

let analysisResult = null;

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.style.color = isError ? '#f05d6c' : '#9ea7c6';
}

function updateBadge(status) {
  feasibilityBadge.className = 'badge';
  switch (status) {
    case 'yes':
      feasibilityBadge.classList.add('success');
      feasibilityBadge.textContent = 'Mit Copilot gut machbar';
      break;
    case 'partially':
      feasibilityBadge.classList.add('warning');
      feasibilityBadge.textContent = 'Teilweise mit Copilot lösbar';
      break;
    case 'no':
      feasibilityBadge.classList.add('danger');
      feasibilityBadge.textContent = 'Nicht sinnvoll nur mit Copilot lösbar';
      break;
    default:
      feasibilityBadge.classList.add('muted');
      feasibilityBadge.textContent = 'Noch keine Einschätzung';
  }
}

function renderOptions(options, recommendedId) {
  optionsContainer.innerHTML = '';
  options.forEach((option) => {
    const card = document.createElement('div');
    card.className = 'option-card';

    const title = document.createElement('h3');
    title.textContent = option.title;
    card.appendChild(title);

    const apps = document.createElement('p');
    apps.className = 'apps';
    apps.textContent = `Apps: ${option.apps.join(', ')}`;
    card.appendChild(apps);

    const description = document.createElement('p');
    description.textContent = option.description;
    card.appendChild(description);

    const steps = document.createElement('p');
    steps.className = 'summary-text';
    steps.textContent = `Schritte: ${option.steps_overview}`;
    card.appendChild(steps);

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `
      <span>Aufwand: ${option.effort}</span>
      <span>Transparenz: ${option.transparency}</span>
      <span>Wiederverwendbar: ${option.reusability}</span>
    `;
    card.appendChild(meta);

    if (option.pros?.length) {
      const prosTitle = document.createElement('p');
      prosTitle.textContent = 'Pros';
      prosTitle.className = 'eyebrow';
      card.appendChild(prosTitle);
      const prosList = document.createElement('ul');
      prosList.className = 'list';
      option.pros.forEach((pro) => {
        const item = document.createElement('li');
        item.textContent = pro;
        prosList.appendChild(item);
      });
      card.appendChild(prosList);
    }

    if (option.cons?.length) {
      const consTitle = document.createElement('p');
      consTitle.textContent = 'Cons';
      consTitle.className = 'eyebrow';
      card.appendChild(consTitle);
      const consList = document.createElement('ul');
      consList.className = 'list';
      option.cons.forEach((con) => {
        const item = document.createElement('li');
        item.textContent = con;
        consList.appendChild(item);
      });
      card.appendChild(consList);
    }

    if (option.id === recommendedId) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = 'Empfohlener Weg';
      card.appendChild(tag);
    }

    optionsContainer.appendChild(card);
  });
}

function renderPrompts(prompts) {
  promptsContainer.innerHTML = '';
  prompts.forEach((prompt) => {
    const card = document.createElement('div');
    card.className = 'prompt-card';
    card.innerHTML = `
      <p class="eyebrow">${prompt.app}</p>
      <h4>${prompt.purpose}</h4>
      <p class="summary-text">${prompt.prompt_text}</p>
    `;
    promptsContainer.appendChild(card);
  });
}

function renderAnalysis(data) {
  updateBadge(data.can_solve_with_copilot);
  useCaseSummary.textContent = data.use_case_understanding;
  renderOptions(data.options, data.recommended_option_id);
  renderPrompts(data.example_prompts);
  limitationsContainer.textContent = data.limitations || '';
}

async function analyzeUseCase() {
  const use_case_text = useCaseInput.value.trim();
  const main_app_hint = mainAppSelect.value;
  const prioritySelection = prioritySelect.value;
  const priority = prioritySelection === 'Keine besondere Priorität' ? null : prioritySelection;

  if (!use_case_text) {
    setStatus('Bitte beschreibe deinen Use-Case.', true);
    return;
  }

  analyzeBtn.disabled = true;
  guideBtn.disabled = true;
  setStatus('Analyse läuft ...');

  try {
    const response = await fetch('/api/analyzeUseCase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ use_case_text, main_app_hint, priority }),
    });

    if (!response.ok) throw new Error('API-Fehler');

    const data = await response.json();
    analysisResult = data;
    renderAnalysis(data);
    setStatus('Analyse erfolgreich.');
    guideBtn.disabled = false;
  } catch (error) {
    console.error(error);
    setStatus('Da ist etwas schiefgelaufen. Versuch es bitte später noch einmal oder formuliere deinen Use-Case etwas konkreter.', true);
  } finally {
    analyzeBtn.disabled = false;
  }
}

async function fetchGuide() {
  if (!analysisResult) return;
  const use_case_text = useCaseInput.value.trim();
  guideBtn.disabled = true;
  setStatus('Anleitung wird erstellt ...');
  guideContent.innerHTML = '<p class="summary-text">Anleitung wird geladen ...</p>';

  try {
    const response = await fetch('/api/guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ use_case_text, analysis_result: analysisResult }),
    });

    if (!response.ok) throw new Error('API-Fehler');

    const text = await response.text();
    guideContent.innerHTML = marked.parse(text);
    setStatus('Anleitung bereit.');
  } catch (error) {
    console.error(error);
    setStatus('Da ist etwas schiefgelaufen. Versuch es bitte später noch einmal oder formuliere deinen Use-Case etwas konkreter.', true);
    guideContent.innerHTML = '<p class="summary-text">Keine Anleitung verfügbar.</p>';
  } finally {
    guideBtn.disabled = false;
  }
}

analyzeBtn.addEventListener('click', analyzeUseCase);
guideBtn.addEventListener('click', fetchGuide);
