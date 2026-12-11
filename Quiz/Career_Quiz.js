const STORAGE_KEY = 'careerFinderProgress';

function saveProgress() {
  const state = {
    selectedHobbies: Array.from(selectedHobbies),
    currentSlideIndex,
    answers,
    slides
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadProgress() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return false;

  try {
    const state = JSON.parse(saved);
    selectedHobbies = new Set(state.selectedHobbies || []);
    answers = state.answers || {};
    slides = state.slides || [];
    currentSlideIndex = state.currentSlideIndex || 0;

    if (slides.length > 0 && currentSlideIndex < slides.length) {
      return true;
    }
  } catch (e) {
    localStorage.removeItem(STORAGE_KEY);
  }
  return false;
}

let selectedHobbies = new Set();
let slides = [];
let currentSlideIndex = 0;
let answers = {};

function toggleMobileNav() {
  const mobileNav = document.getElementById('mobile-nav');
  if (mobileNav) {
    mobileNav.classList.toggle('open');
  }
}

// Fisher-Yates shuffle helper (returns a new shuffled array without mutating quiz-data.js)
function shuffleArray(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDeck() {
  const chosen = hobbyCatalog.filter(h => selectedHobbies.has(h.id));
  const deck = [];

  // Step 0: Multi-select Hobbies
  deck.push({
    id: 'hobbies-select',
    stepIndex: 0,
    type: 'hobbies'
  });

  // Step 1: Collect all Action Likeliness questions across selected hobbies, then shuffle them
  const likertSlides = [];
  chosen.forEach((hobby) => {
    hobby.actions.forEach((actionText, aIdx) => {
      likertSlides.push({
        id: `likert-${hobby.id}-${aIdx}`,
        stepIndex: 1,
        type: 'likert',
        hobbyName: hobby.name,
        hobbyIcon: hobby.icon,
        careerKey: hobby.careerKey,
        prompt: actionText
      });
    });
  });
  deck.push(...shuffleArray(likertSlides));

  // Step 2: Collect all Problem Solving cards across selected hobbies, shuffle their options, then shuffle card order
  const problemSlides = [];
  chosen.forEach((hobby) => {
    hobby.problems.forEach((probObj, pIdx) => {
      problemSlides.push({
        id: `problem-${hobby.id}-${pIdx}`,
        stepIndex: 2,
        type: 'problem',
        hobbyName: hobby.name,
        hobbyIcon: hobby.icon,
        careerKey: hobby.careerKey,
        problem: {
          ...probObj,
          options: shuffleArray(probObj.options)
        }
      });
    });
  });
  deck.push(...shuffleArray(problemSlides));

  // Step 3: Final Career Match & Achievement Path
  deck.push({
    id: 'final-results',
    stepIndex: 3,
    type: 'results'
  });

  slides = deck;
}

function resetQuiz() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('careerFinderAllScores');
  selectedHobbies.clear();
  currentSlideIndex = 0;
  answers = {};
  buildDeck();
  renderCurrentSlide();
}

function backToStart() {
  currentSlideIndex = 0;
  saveProgress();
  renderCurrentSlide();
}

function toggleHobby(hobbyId) {
  if (selectedHobbies.has(hobbyId)) {
    selectedHobbies.delete(hobbyId);

    // Clear saved answers for the unchecked hobby
    Object.keys(answers).forEach((key) => {
      if (key.startsWith(`likert-${hobbyId}-`) || key.startsWith(`problem-${hobbyId}-`)) {
        delete answers[key];
      }
    });

    // Clear saved career compatibility scores if all hobbies are unchecked
    if (selectedHobbies.size === 0) {
      localStorage.removeItem('careerFinderAllScores');
    } else {
      const hobby = hobbyCatalog.find(h => h.id === hobbyId);
      if (hobby) {
        try {
          const savedScores = JSON.parse(localStorage.getItem('careerFinderAllScores'));
          if (savedScores && savedScores.scores) {
            delete savedScores.scores[hobby.careerKey];
            if (savedScores.topKey === hobby.careerKey) {
              const remainingKeys = Object.keys(savedScores.scores);
              savedScores.topKey = remainingKeys.sort(
                (a, b) => savedScores.scores[b] - savedScores.scores[a]
              )[0] || null;
            }
            localStorage.setItem('careerFinderAllScores', JSON.stringify(savedScores));
          }
        } catch (e) {
          localStorage.removeItem('careerFinderAllScores');
        }
      }
    }
  } else {
    selectedHobbies.add(hobbyId);
  }
  buildDeck();
  saveProgress();
  renderCurrentSlide();
}

function selectLikert(slideId, score) {
  answers[slideId] = score;
  saveProgress();
  renderCurrentSlide();
}

function selectProblemOption(slideId, optIdx) {
  answers[slideId] = optIdx;
  saveProgress();
  renderCurrentSlide();
}

function nextSlide() {
  if (currentSlideIndex < slides.length - 1) {
    currentSlideIndex++;
    saveProgress();
    renderCurrentSlide();
  }
}

function prevSlide() {
  if (currentSlideIndex > 0) {
    currentSlideIndex--;
    saveProgress();
    renderCurrentSlide();
  }
}

function updateStepper(activeStepIndex) {
  const totalSlides = slides.length;
  const pct = totalSlides > 1 ? Math.round((currentSlideIndex / (totalSlides - 1)) * 100) : 0;

  const badgeEl = document.getElementById('card-badge');
  if (badgeEl) {
    badgeEl.textContent = `Card ${currentSlideIndex + 1} of ${totalSlides}`;
  }
  document.getElementById('overall-percent').textContent = `${pct}%`;
  document.getElementById('overall-bar-fill').style.width = `${pct}%`;
  document.getElementById('timeline-fill').style.height = `${Math.min(100, (activeStepIndex / 3) * 100)}%`;

  document.querySelectorAll('#stepper-container .step-row').forEach((row) => {
    const stepNum = Number(row.getAttribute('data-step'));
    row.classList.remove('completed', 'active');

    if (stepNum < activeStepIndex || (stepNum === 3 && activeStepIndex === 3)) {
      row.classList.add('completed');
    } else if (stepNum === activeStepIndex) {
      row.classList.add('active');
    }
  });
}

function calculateMatch() {
  const scores = {};
  const minPossible = {};
  const maxPossible = {};

  Object.keys(careerProfiles).forEach(key => {
    scores[key] = 0;
    minPossible[key] = 0;
    maxPossible[key] = 0;
  });

  // Base interest points from chosen hobbies (+3)
  selectedHobbies.forEach(hobbyId => {
    const h = hobbyCatalog.find(item => item.id === hobbyId);
    if (h && scores[h.careerKey] !== undefined) {
      scores[h.careerKey] += 3;
      minPossible[h.careerKey] += 3;
      maxPossible[h.careerKey] += 3;
    }
  });

  // Action Likeliness & Problem Solving with Balanced Min/Max Range
  slides.forEach(slide => {
    if (slide.type === 'likert') {
      minPossible[slide.careerKey] -= 2;
      maxPossible[slide.careerKey] += 2;

      if (answers[slide.id] !== undefined) {
        scores[slide.careerKey] += answers[slide.id];
      }
    }

    if (slide.type === 'problem') {
      minPossible[slide.careerKey] -= 4;
      maxPossible[slide.careerKey] += 4;

      if (answers[slide.id] !== undefined) {
        const chosenOpt = slide.problem.options[answers[slide.id]];
        if (chosenOpt) {
          scores[slide.careerKey] += chosenOpt.points;
        }
      }
    }
  });

  // Rank only the career tracks that were actually evaluated
  const evaluatedKeys = Object.keys(maxPossible).filter(k => maxPossible[k] > 0);
  const candidateKeys = evaluatedKeys.length > 0 ? evaluatedKeys : Object.keys(careerProfiles);

  const sorted = candidateKeys
    .map(key => {
      const earned = scores[key];
      const min = minPossible[key];
      const max = maxPossible[key];
      const span = max - min || 1;
      const normalizedPct = Math.round(((earned - min) / span) * 100);
      const clampedPct = Math.min(100, Math.max(0, normalizedPct));
      return { key, earned, pct: clampedPct };
    })
    .sort((a, b) => b.pct - a.pct || b.earned - a.earned);

  const topEntry = sorted[0];
  const hasRunnerUp = selectedHobbies.size > 1;
  const runnerUpEntry = hasRunnerUp ? sorted[1] : null;

  return {
    primary: careerProfiles[topEntry.key],
    topKey: topEntry.key,
    runnerUp: runnerUpEntry ? careerProfiles[runnerUpEntry.key] : null,
    matchScore: topEntry.pct,
    runnerUpScore: runnerUpEntry ? runnerUpEntry.pct : null,
    allSorted: sorted
  };
}

function renderCurrentSlide() {
  const slide = slides[currentSlideIndex];
  const stage = document.getElementById('card-stage');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  updateStepper(slide.stepIndex);
  prevBtn.disabled = currentSlideIndex === 0;

  // 1. MULTI-SELECT HOBBIES CARD
  if (slide.type === 'hobbies') {
    nextBtn.disabled = selectedHobbies.size === 0;
    nextBtn.textContent = `Continue (${selectedHobbies.size} selected) →`;

    stage.innerHTML = `
      <div class="presentation-card">
        <div class="eyebrow">Step 1 • Select One or More Hobbies</div>
        <h1 class="question-heading">Which activities or subjects do you genuinely enjoy?</h1>
        <p class="question-sub">Pick all that apply. Your action-likeliness and real-life problem cards will adapt to your choices.</p>

        <div class="hobbies-grid">
          ${hobbyCatalog.map(h => {
            const active = selectedHobbies.has(h.id);
            return `
              <button type="button" class="hobby-btn ${active ? 'selected' : ''}" onclick="toggleHobby('${h.id}')">
                <div class="hobby-left">
                  <div class="hobby-icon">${h.icon}</div>
                  <div>
                    <div class="hobby-title">${h.name}</div>
                    <div class="hobby-desc">${h.desc}</div>
                  </div>
                </div>
                <div class="check-circle">✓</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // 2. HORIZONTAL 1–5 RATING SCALE CARD (1 = Hate it, 5 = Love it)
  else if (slide.type === 'likert') {
    const selectedVal = answers[slide.id];
    nextBtn.disabled = selectedVal === undefined;
    nextBtn.textContent = 'Next →';

    const scaleItems = [
      { score: 1, hint: 'Hate it' },
      { score: 2, hint: '' },
      { score: 3, hint: 'Neutral' },
      { score: 4, hint: '' },
      { score: 5, hint: 'Love it' }
    ];

    stage.innerHTML = `
      <div class="presentation-card">
        <div class="eyebrow">${slide.hobbyIcon} Based on: ${slide.hobbyName}</div>
        <div class="likert-prompt-prefix">Rate from 1 to 5 how much you would enjoy doing this:</div>
        <h2 class="question-heading">${slide.prompt}</h2>
        <p class="question-sub">1 means you hate doing this action, and 5 means you love doing it.</p>

        <div class="likert-scale-wrapper">
          <div class="likert-anchors">
            <span class="likert-anchor-tag">1 = Hate it</span>
            <span class="likert-anchor-tag">5 = Love it</span>
          </div>

          <div class="likert-row">
            ${scaleItems.map(item => {
              const isSelected = selectedVal === item.score;
              return `
                <button type="button" class="likert-num-btn ${isSelected ? 'selected' : ''}" onclick="selectLikert('${slide.id}', ${item.score})">
                  <span class="likert-digit">${item.score}</span>
                  ${item.hint ? `<span class="likert-subtext">${item.hint}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // 3. REAL-LIFE SCENARIO OR MATH PROBLEM CARD (2x2 Grid Layout with Shuffled Options)
  else if (slide.type === 'problem') {
    const selectedOptIdx = answers[slide.id];
    const isLastQuestion = currentSlideIndex === slides.length - 2;
    nextBtn.disabled = selectedOptIdx === undefined;
    nextBtn.textContent = isLastQuestion ? 'Reveal Career Match →' : 'Next →';

    stage.innerHTML = `
      <div class="presentation-card">
        <div class="eyebrow">${slide.hobbyIcon} ${slide.problem.badge} • ${slide.problem.type}</div>
        <div class="scenario-box">${slide.problem.prompt}</div>

        <div class="options-grid-2x2">
          ${slide.problem.options.map((opt, idx) => {
            const isSelected = selectedOptIdx === idx;
            const letter = String.fromCharCode(65 + idx);
            return `
              <button type="button" class="choice-btn ${isSelected ? 'selected' : ''}" onclick="selectProblemOption('${slide.id}', ${idx})">
                <span class="key-box">${letter}</span>
                <span>${opt.text}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // 4. FINAL CAREER MATCH & HOW TO ACHIEVE THE JOB CARD
  else if (slide.type === 'results') {
    nextBtn.disabled = true;
    nextBtn.textContent = 'Completed ✓';

    const result = calculateMatch();

    const allScores = {};
    result.allSorted.forEach(entry => {
      allScores[entry.key] = entry.pct;
    });

    localStorage.setItem('careerFinderAllScores', JSON.stringify({
      topKey: result.topKey,
      scores: allScores
    }));

    stage.innerHTML = `
      <div class="presentation-card result-card">
        <div class="result-header">
          <div>
            <div class="eyebrow">Best Career Match</div>
            <h2 class="question-heading" style="margin-bottom: 4px;">${result.primary.title}</h2>
            <p class="result-tagline">${result.primary.tagline}</p>
          </div>
          <div class="match-pill">
            <strong>${result.matchScore}%</strong>
            <span>Compatibility</span>
          </div>
        </div>

        <div class="result-two-col">
          <div class="achievement-box">
            <div class="achievement-title">How to Achieve This Job (Step-by-Step)</div>
            <ol class="achievement-steps">
              ${result.primary.howToAchieve.map((stepText, idx) => `
                <li>
                  <span class="step-num-badge">${idx + 1}</span>
                  <span>${stepText}</span>
                </li>
              `).join('')}
            </ol>
          </div>

          <div class="side-details-box">
            <div class="detail-panel">
              <div class="stat-label">Career Role Variations</div>
              <div class="skills-wrap">
                ${result.primary.variations.map(v => `<span class="variation-tag">${v}</span>`).join('')}
              </div>
            </div>

            <div class="detail-panel">
              <div class="stat-label">Core Skills &amp; Competencies</div>
              <div class="skills-wrap">
                ${result.primary.skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="result-footer">
          <span style="color: var(--slate-600);">
            Runner-up path: <strong style="color: var(--slate-950);">${
              result.runnerUp
                ? `${result.runnerUp.title} (${result.runnerUpScore}%)`
                : 'None'
            }</strong>
          </span>
          <button type="button" class="retake-link" onclick="backToStart()">↻ Retake with different hobbies</button>
        </div>

      </div>
    `;
  }
}

document.addEventListener('keydown', (e) => {
  const slide = slides[currentSlideIndex];
  if (!slide) return;

  if (slide.type === 'likert' && ['1', '2', '3', '4', '5'].includes(e.key)) {
    selectLikert(slide.id, Number(e.key));
  } else if (slide.type === 'problem') {
    const numMap = { '1': 0, '2': 1, '3': 2, '4': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
    const idx = numMap[e.key.toLowerCase()];
    if (idx !== undefined && slide.problem.options[idx]) {
      selectProblemOption(slide.id, idx);
    }
  }

  if (e.key === 'Enter' && !document.getElementById('next-btn').disabled) {
    nextSlide();
  }
});

if (loadProgress()) {
  renderCurrentSlide();
} else {
  resetQuiz();
}
