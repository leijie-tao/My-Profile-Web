// Portfolio — Full-page Slide Navigation

const API_BASE_URL = 'http://localhost:8000/api';

document.addEventListener('DOMContentLoaded', function() {
    initFullPage();
    initBackgroundOrbs();
});

// ===== Full-page Slide Controller =====
function initFullPage() {
    const sections = document.querySelectorAll('.fp-section');
    const dots = document.querySelectorAll('.fp-dot');
    const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
    const navbar = document.getElementById('mainNav');
    let currentSection = 0;
    let isAnimating = false;

    // --- Go to a specific section ---
    function goToSection(index) {
        if (index < 0 || index >= sections.length || index === currentSection || isAnimating) return;
        isAnimating = true;

        const goingDown = index > currentSection;

        // Always enter a section at its top, so the title is visible
        const incomingScroller = sections[index].querySelector('.fp-scroll-wrap') || sections[index];
        incomingScroller.scrollTop = 0;

        // Prepare incoming section position
        sections[index].style.transition = 'none';
        sections[index].classList.remove('exit-up', 'exit-down', 'active');
        sections[index].style.transform = goingDown ? 'translateY(100%)' : 'translateY(-100%)';
        sections[index].style.opacity = '0';

        // Force reflow
        void sections[index].offsetHeight;

        // Re-enable transition
        sections[index].style.transition = '';

        // Exit current
        sections[currentSection].classList.remove('active');
        sections[currentSection].classList.add(goingDown ? 'exit-up' : 'exit-down');

        // Enter new
        sections[index].style.transform = '';
        sections[index].style.opacity = '';
        sections[index].classList.add('active');

        const prevIndex = currentSection;

        setTimeout(() => {
            sections[prevIndex].classList.remove('exit-up', 'exit-down');
            currentSection = index;
            isAnimating = false;
            updateUI();
            triggerAnimations(index);
        }, 700);
    }

    // --- Update dots, nav, navbar ---
    function updateUI() {
        dots.forEach(d => d.classList.toggle('active', parseInt(d.dataset.index) === currentSection));
        navLinks.forEach(l => l.classList.toggle('active', parseInt(l.dataset.index) === currentSection));
        navbar.classList.toggle('scrolled', currentSection > 0);
    }

    // --- Trigger entrance animations ---
    function triggerAnimations(index) {
        const items = sections[index].querySelectorAll('.anim-item:not(.animated)');
        items.forEach((item, i) => {
            setTimeout(() => item.classList.add('animated'), i * 120);
        });
    }

    // --- Mode: full-page slides on desktop, natural scrolling on phones/tablets ---
    const flowQuery = window.matchMedia('(max-width: 991.98px), (max-height: 560px)');
    const isFlowMode = () => flowQuery.matches;

    function showAllForFlow() {
        document.querySelectorAll('.anim-item').forEach(el => el.classList.add('animated'));
    }

    flowQuery.addEventListener('change', () => {
        if (isFlowMode()) {
            showAllForFlow();
        } else {
            window.scrollTo(0, 0);
            const scroller = getScroller(sections[currentSection]);
            if (scroller) scroller.scrollTop = 0;
        }
    });

    // Navigate: slide on desktop, smooth scroll on phones/tablets
    function navigate(index) {
        if (isFlowMode()) {
            const target = sections[index];
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            const menu = document.getElementById('navbarNav');
            if (menu && menu.classList.contains('show') && window.bootstrap) {
                window.bootstrap.Collapse.getOrCreateInstance(menu).hide();
            }
            return;
        }
        goToSection(index);
    }

    // --- Click handlers ---
    dots.forEach(dot => {
        dot.addEventListener('click', () => navigate(parseInt(dot.dataset.index)));
    });

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navigate(parseInt(link.dataset.index));
        });
    });

    document.querySelectorAll('[data-goto]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            navigate(parseInt(el.dataset.goto));
        });
    });

    // --- Wheel / trackpad / swipe paging (desktop mode) ---
    // A section with long content scrolls internally first; the page only
    // flips once that content is scrolled to its edge.
    const NAV_COOLDOWN = 1000;      // ms after a flip during which input is ignored
    const WHEEL_THRESHOLD = 40;
    const SWIPE_THRESHOLD = 60;
    let lastNavTime = 0;
    let wheelAccum = 0;

    function getScroller(section) {
        return section.querySelector('.fp-scroll-wrap') || section;
    }

    const EDGE_TOLERANCE = 4; // px; covers fractional scroll positions on high-DPI screens

    function atEdge(scroller, direction) {
        if (scroller.scrollHeight <= scroller.clientHeight + EDGE_TOLERANCE) return true;
        if (direction > 0) return Math.ceil(scroller.scrollTop + scroller.clientHeight) >= scroller.scrollHeight - EDGE_TOLERANCE;
        return scroller.scrollTop <= EDGE_TOLERANCE;
    }

    function tryPage(direction) {
        const now = Date.now();
        if (isAnimating || now - lastNavTime < NAV_COOLDOWN) return false;
        const next = currentSection + direction;
        if (next < 0 || next >= sections.length) return false;
        lastNavTime = now;
        goToSection(next);
        return true;
    }

    // A "gesture" is one swipe (or wheel spin) plus its trackpad momentum.
    // A new gesture starts after a pause (GESTURE_GAP), a change of direction,
    // or a fresh swipe during momentum: momentum only slows down, so a sudden
    // jump in speed means the user swiped again.
    // Only a gesture that STARTS at the edge may flip the page, and only once:
    // reaching the bottom of a long section never flips by itself;
    // the user swipes again from the bottom.
    const GESTURE_GAP = 180;
    let lastWheelTime = 0;
    let lastAbsDelta = 0;
    let gestureDirection = 0;
    let gestureCanFlip = false;
    let gestureFlipped = false;

    window.addEventListener('wheel', (e) => {
        if (isFlowMode() || e.ctrlKey || e.deltaY === 0) return;
        const now = Date.now();
        const direction = e.deltaY > 0 ? 1 : -1;
        const scroller = getScroller(sections[currentSection]);
        const edge = atEdge(scroller, direction);

        const absDelta = Math.abs(e.deltaY);
        const freshSwipe = absDelta >= 12 && absDelta > lastAbsDelta * 1.8 + 4;
        const blockedGesture = !gestureCanFlip || gestureFlipped;
        lastAbsDelta = absDelta;

        if (now - lastWheelTime > GESTURE_GAP || direction !== gestureDirection ||
            (freshSwipe && blockedGesture && now - lastNavTime >= NAV_COOLDOWN)) {
            gestureDirection = direction;
            gestureCanFlip = edge;
            gestureFlipped = false;
            wheelAccum = 0;
        }
        lastWheelTime = now;

        // While a flip is animating, and for the rest of the gesture that caused it,
        // swallow the leftover (momentum) events so they don't scroll the new page.
        if (gestureFlipped || isAnimating || now - lastNavTime < NAV_COOLDOWN) {
            e.preventDefault();
            return;
        }

        if (!edge) return; // let the section scroll itself

        e.preventDefault();
        if (!gestureCanFlip) return;
        wheelAccum += e.deltaY;
        if (Math.abs(wheelAccum) >= WHEEL_THRESHOLD) {
            wheelAccum = 0;
            if (tryPage(direction)) {
                gestureCanFlip = false;
                gestureFlipped = true;
            }
        }
    }, { passive: false });

    let touchStartY = null;
    let touchStartEdges = { up: false, down: false };

    window.addEventListener('touchstart', (e) => {
        if (isFlowMode() || e.touches.length !== 1) return;
        touchStartY = e.touches[0].clientY;
        const scroller = getScroller(sections[currentSection]);
        touchStartEdges = { up: atEdge(scroller, -1), down: atEdge(scroller, 1) };
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
        if (isFlowMode() || touchStartY === null) return;
        const dy = touchStartY - e.changedTouches[0].clientY;
        touchStartY = null;
        if (Math.abs(dy) < SWIPE_THRESHOLD) return;
        const direction = dy > 0 ? 1 : -1;
        // Only flip if the content was already at its edge when the swipe began
        if ((direction > 0 && touchStartEdges.down) || (direction < 0 && touchStartEdges.up)) {
            tryPage(direction);
        }
    }, { passive: true });

    // --- Keyboard navigation (desktop mode) ---
    document.addEventListener('keydown', function(e) {
        if (isFlowMode()) return;
        if (['ArrowDown', 'PageDown'].includes(e.key)) {
            e.preventDefault();
            goToSection(currentSection + 1);
        }
        if (['ArrowUp', 'PageUp'].includes(e.key)) {
            e.preventDefault();
            goToSection(currentSection - 1);
        }
    });

    // --- Initial state ---
    updateUI();
    if (isFlowMode()) {
        showAllForFlow();
    } else {
        triggerAnimations(0);
    }
}

// ===== Background Orbs =====
function initBackgroundOrbs() {
    const container = document.getElementById('bgOrbs');
    if (!container) return;

    const orbs = [
        { width: 700, height: 700, top: '-15%', left: '-10%', right: 'auto', animation: 'orbFloat1 30s ease-in-out infinite' },
        { width: 450, height: 450, top: '40%', left: '30%', right: 'auto', animation: 'orbFloat2 35s ease-in-out infinite' },
        { width: 280, height: 280, top: '25%', right: '5%', left: 'auto', animation: 'orbFloat1 25s ease-in-out infinite reverse' },
        { width: 650, height: 650, bottom: '-10%', right: '-10%', top: 'auto', left: 'auto', animation: 'orbFloat2 32s ease-in-out infinite' },
    ];

    const colors = [
        'radial-gradient(circle, rgba(140, 80, 220, 0.3) 0%, transparent 70%)',
        'radial-gradient(circle, rgba(0, 200, 170, 0.25) 0%, transparent 70%)',
        'radial-gradient(circle, rgba(0, 200, 170, 0.2) 0%, transparent 70%)',
        'radial-gradient(circle, rgba(70, 120, 235, 0.3) 0%, transparent 70%)',
    ];

    orbs.forEach((orb, i) => {
        const el = document.createElement('div');
        el.className = 'bg-orb';
        el.style.width = orb.width + 'px';
        el.style.height = orb.height + 'px';
        el.style.background = colors[i];
        el.style.animation = orb.animation;
        if (orb.top !== 'auto') el.style.top = orb.top;
        if (orb.bottom) el.style.bottom = orb.bottom;
        if (orb.left !== 'auto') el.style.left = orb.left;
        if (orb.right !== 'auto') el.style.right = orb.right;
        container.appendChild(el);
    });
}


