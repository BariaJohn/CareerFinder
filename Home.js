const careerKeys = Object.keys(careerProfiles);
let currentFeaturedKey = null;

function getSavedCompatibility() {
  try {
    return JSON.parse(localStorage.getItem('careerFinderAllScores')) || { topKey: null, scores: {} };
  } catch {
    return { topKey: null, scores: {} };
  }
}

function getEligibleShufflePool() {
  const saved = getSavedCompatibility();
  const compatibleKeys = careerKeys.filter(k => Number(saved.scores[k] || 0) > 0);
  return compatibleKeys.length > 0 ? compatibleKeys : careerKeys;
}

function pickRandomFeaturedKey(excludeKey = null) {
  const pool = getEligibleShufflePool();
  if (pool.length === 1) return pool[0];

  const filtered = excludeKey ? pool.filter(k => k !== excludeKey) : pool;
  const randomIndex = Math.floor(Math.random() * filtered.length);
  return filtered[randomIndex];
}

function shuffleFeaturedCard() {
  const container = document.getElementById('featured-match-card');
  currentFeaturedKey = pickRandomFeaturedKey(currentFeaturedKey);

  if (!container) {
    renderFeaturedCard(currentFeaturedKey);
    return;
  }

  // Smooth fade-out & slight slide before swapping content
  container.classList.add('shuffling');
  setTimeout(() => {
    renderFeaturedCard(currentFeaturedKey);
    container.classList.remove('shuffling');
  }, 180);
}

function renderFeaturedCard(key) {
  const container = document.getElementById('featured-match-card');
  if (!container || !careerProfiles[key]) return;

  const profile = careerProfiles[key];
  const hobby = hobbyCatalog.find(h => h.careerKey === key);
  const saved = getSavedCompatibility();
  const pct = saved.scores[key] !== undefined ? saved.scores[key] : 0;

  container.innerHTML = `
    <div class="featured-header">
      
        <div class="featured-icon-box">${hobby ? hobby.icon : '🧭'}</div>
        <div>
          <div class="featured-eyebrow">FEATURED MATCH</div>
          <h2 class="featured-title">${profile.title}</h2>
        </div>
      </div>
      <div class="featured-match-badge">⚡ ${pct}% Match</div>
    </div>

    <div class="featured-tagline-box">
      ${profile.tagline}
    </div>

    <div>
      <div class="featured-skills-header">
        <span class="featured-skills-label">Core Competencies</span>
        <span class="featured-skills-sub">Top Demanded</span>
      </div>
      <div class="featured-skills-wrap">
        ${profile.skills.map(skill => `<span class="featured-skill-pill">${skill}</span>`).join('')}
      </div>
    </div>

    <div class="featured-actions-row">
      <button type="button" class="shuffle-mini-btn" onclick="shuffleFeaturedCard()">↻ Shuffle Match</button>
      <a href="Roadmap/Skill Roadmap.html?career=${key}" class="dark-roadmap-btn">View Roadmap</a>
    </div>
  `;
}

currentFeaturedKey = pickRandomFeaturedKey();
renderFeaturedCard(currentFeaturedKey);
