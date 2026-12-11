function getSavedScores() {
  try {
    return JSON.parse(localStorage.getItem('careerFinderAllScores')) || { topKey: null, scores: {} };
  } catch {
    return { topKey: null, scores: {} };
  }
}

const isRoadmapPage = window.location.pathname.toLowerCase().includes('roadmap');

function buildCareerCardHTML(key, isEnlarged = false) {
  const career = careerProfiles[key];
  const hobby = hobbyCatalog.find(h => h.careerKey === key);
  const saved = getSavedScores();
  const pct = saved.scores[key] !== undefined ? saved.scores[key] : 0;
  const isBestMatch = saved.topKey === key && pct > 0;

  const allowClick = !isEnlarged && !isRoadmapPage;

  return `
    <div class="${isEnlarged ? 'enlarged-card' : 'mini-full-card'} ${isBestMatch ? 'is-best' : ''}"
         ${!isEnlarged ? `onclick="enlargeCard('${key}')"` : ''}>
      ${isEnlarged ? `
        <button type="button" class="close-zoom-btn" onclick="closeEnlargedCard()" aria-label="Close">✕</button>
      ` : ''}

      <div class="mini-card-top">
        <div class="mini-title-group">
          ${isBestMatch
            ? `<div class="mini-eyebrow best">★ BEST CAREER MATCH</div>`
            : `<div class="mini-eyebrow">${hobby ? hobby.icon : '🧭'} ${hobby ? hobby.name : 'CAREER PATH'}</div>`
          }
          <h2 class="mini-career-title">${career.title}</h2>
          <p class="mini-tagline">${career.tagline}</p>
        </div>

        <div class="mini-match-pill">
          <strong>${pct}%</strong>
          <span>Compatibility</span>
        </div>
      </div>

      <div class="mini-body-grid">
        <div class="mini-achieve-box">
          <div class="mini-box-label">How to Achieve This Job (Step-by-Step)</div>
          <ol class="mini-steps">
            ${career.howToAchieve.map((stepText, idx) => `
              <li>
                <span class="mini-step-num">${idx + 1}</span>
                <span>${stepText}</span>
              </li>
            `).join('')}
          </ol>
        </div>

        <div class="mini-right-col">
          <div class="mini-info-panel">
            <div class="mini-panel-label">Career Role Variations</div>
            <div class="mini-tag-wrap">
              ${career.variations.map(v => `<span class="mini-var-tag">${v}</span>`).join('')}
            </div>
          </div>

          <div class="mini-info-panel">
            <div class="mini-panel-label">Core Skills &amp; Competencies</div>
            <div class="mini-tag-wrap">
              ${career.skills.map(s => `<span class="mini-skill-tag">${s}</span>`).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAllCareerCards() {
  const grid = document.getElementById('grid');
  if (!grid || typeof careerProfiles === 'undefined') return;

  const keys = Object.keys(careerProfiles);
  grid.innerHTML = keys.map((key) => buildCareerCardHTML(key, false)).join('');

  // Paywall Overlay on the Skill Roadmap page
  if (isRoadmapPage && !document.getElementById('roadmap-paywall')) {
    grid.style.position = 'relative';
    grid.insertAdjacentHTML('beforeend', `
      <div id="roadmap-paywall" class="roadmap-paywall-overlay">
        <div class="paywall-modal">
          <div class="paywall-icon">🔒</div>
          <h3>Premium Skill Roadmap</h3>
          <p>Please personally contact us for more information and quotation</p>
        </div>
      </div>
    `);
  }
}

function enlargeCard(key) {
  let overlay = document.getElementById('zoom-card-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'zoom-card-overlay';
    overlay.className = 'zoom-overlay';
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeEnlargedCard();
    });
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = buildCareerCardHTML(key, true);
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function closeEnlargedCard() {
  const overlay = document.getElementById('zoom-card-overlay');
  if (overlay) overlay.classList.remove('open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeEnlargedCard();
});

renderAllCareerCards();
