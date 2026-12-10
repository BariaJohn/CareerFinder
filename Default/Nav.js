function hasZeroCompatibility() {
  try {
    const saved = JSON.parse(localStorage.getItem('careerFinderAllScores'));
    if (!saved || !saved.scores) return true;
    const values = Object.values(saved.scores);
    return values.length === 0 || values.every(score => Number(score) <= 0);
  } catch {
    return true;
  }
}

function loadSharedNavigation() {
  const path = window.location.pathname.toLowerCase();
  const isPaths = path.includes('explore') || path.includes('path');
  const isRoadmap = path.includes('roadmap');
  const isQuiz = path.includes('quiz') && !isPaths && !isRoadmap;

  // Step up one folder ("../") if inside Quiz/, Paths/, or Roadmap/
  const inSubfolder = path.includes('/quiz/') || path.includes('/paths/') || path.includes('/roadmap/');
  const base = inSubfolder ? '../' : './';

  // Exact folder and file paths (adjust filenames if yours use underscores)
  const homeUrl = `${base}index.html`;
  const quizUrl = `${base}Quiz/Career Quiz.html`;
  const pathsUrl = `${base}Paths/Explore Paths.html`;
  const roadmapUrl = `${base}Roadmap/Skill Roadmap.html`;

  const showGetStarted = !isQuiz && hasZeroCompatibility();

  // 1. Sticky Header HTML
  const headerHTML = `
    <header>
      <div class="header-inner">
        <a href="${homeUrl}" class="brand-link">
          <div class="brand-icon-box">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
            </svg>
          </div>
          <span class="brand-text">
            <span class="brand-career">Career</span><span class="brand-finder">Finder</span>
          </span>
        </a>

        <nav class="header-nav">
          <a href="${quizUrl}" class="nav-link ${isQuiz ? 'active' : ''}">Career Quiz</a>
          <a href="${pathsUrl}" class="nav-link ${isPaths ? 'active' : ''}">Explore Paths</a>
          <a href="${roadmapUrl}" class="nav-link ${isRoadmap ? 'active' : ''}">Skill Roadmap</a>
        </nav>

        <div class="header-right">
          ${showGetStarted ? `<a href="${quizUrl}" class="header-cta-btn">Get Started →</a>` : ''}
        </div>
      </div>
    </header>
  `;
  document.body.insertAdjacentHTML('afterbegin', headerHTML);

  // 2. Mobile Floating Compass Menu HTML
  const floatingHTML = `
    <div id="floating-nav-widget" class="floating-nav-widget">
      <div id="floating-nav-menu" class="floating-nav-menu">
        <button type="button" class="floating-menu-item ${isQuiz ? 'active' : ''}" onclick="window.location.href='${quizUrl}'">Career Quiz</button>
        <button type="button" class="floating-menu-item ${isPaths ? 'active' : ''}" onclick="window.location.href='${pathsUrl}'">Explore Paths</button>
        <button type="button" class="floating-menu-item ${isRoadmap ? 'active' : ''}" onclick="window.location.href='${roadmapUrl}'">Skill Roadmap</button>
      </div>

      <button type="button" id="floating-compass-btn" class="floating-compass-btn" aria-label="Open Navigation">
        <div class="compass-icon-box" style="pointer-events: none;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
          </svg>
        </div>
      </button>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', floatingHTML);

  initFloatingNav();
}

function initFloatingNav() {
  const widget = document.getElementById('floating-nav-widget');
  const btn = document.getElementById('floating-compass-btn');
  const menu = document.getElementById('floating-nav-menu');
  if (!widget || !btn) return;

  let idleTimer = null;
  let isDragging = false;
  let hasMoved = false;
  let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;
  let lastTapTime = 0;

  function positionMenu() {
    if (!menu) return;
    const rect = btn.getBoundingClientRect();
    const menuHeight = 165;
    const menuWidth = 185;

    if (rect.top < menuHeight) {
      menu.classList.add('flip-down');
    } else {
      menu.classList.remove('flip-down');
    }

    if (window.innerWidth - rect.left < menuWidth) {
      menu.classList.add('align-right');
    } else {
      menu.classList.remove('align-right');
    }
  }

  function hideWidget() {
    widget.classList.remove('menu-open');
    widget.classList.add('is-hidden');
    clearTimeout(idleTimer);
  }

  function resetIdleTimer() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(hideWidget, 3000);
  }

  function showWidget(x, y) {
    widget.classList.remove('is-hidden');
    if (typeof x === 'number' && typeof y === 'number') {
      const maxX = window.innerWidth - 60;
      const maxY = window.innerHeight - 60;
      widget.style.bottom = 'auto';
      widget.style.left = `${Math.max(12, Math.min(maxX, x - 25))}px`;
      widget.style.top = `${Math.max(12, Math.min(maxY, y - 25))}px`;
    }
    resetIdleTimer();
  }

  btn.addEventListener('pointerdown', (e) => {
    isDragging = true;
    hasMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    const rect = widget.getBoundingClientRect();
    initialLeft = rect.left;
    initialTop = rect.top;
    widget.style.bottom = 'auto';
    widget.style.left = `${initialLeft}px`;
    widget.style.top = `${initialTop}px`;
    clearTimeout(idleTimer);
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) hasMoved = true;

    const maxX = window.innerWidth - 54;
    const maxY = window.innerHeight - 54;
    widget.style.left = `${Math.max(4, Math.min(maxX, initialLeft + dx))}px`;
    widget.style.top = `${Math.max(4, Math.min(maxY, initialTop + dy))}px`;

    if (widget.classList.contains('menu-open')) {
      positionMenu();
    }
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
    resetIdleTimer();
  });

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (hasMoved) {
      hasMoved = false;
      return;
    }
    positionMenu();
    widget.classList.toggle('menu-open');
    resetIdleTimer();
  });

  document.addEventListener('click', (e) => {
    if (e.composedPath().includes(widget)) {
      resetIdleTimer();
      return;
    }

    const now = Date.now();
    const diff = now - lastTapTime;
    lastTapTime = now;

    if (diff > 50 && diff < 350) {
      showWidget(e.clientX, e.clientY);
      lastTapTime = 0;
      return;
    }

    if (!widget.classList.contains('is-hidden')) {
      hideWidget();
    }
  });

  resetIdleTimer();
}

loadSharedNavigation();
