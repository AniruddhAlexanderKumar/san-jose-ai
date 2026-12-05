(function() {
  'use strict';

  const doc = document;
  const body = doc.body;
  const header = doc.querySelector('.site-header');
  const backToTop = doc.querySelector('.back-to-top');
  const scrollProgress = doc.querySelector('.scroll-progress-bar');
  const menuTriggers = qsa('.menu-trigger');
  const megaMenu = doc.querySelector('.mega-menu');
  const menuClose = doc.querySelector('.menu-close');
  const searchTriggers = qsa('.search-trigger');
  const searchOverlay = doc.querySelector('.search-overlay');
  const searchClose = doc.querySelector('.search-close');
  const searchInput = doc.querySelector('#search-input');
  const searchForm = doc.querySelector('.search-form');
  const searchQuickLinks = doc.querySelector('.search-quick-links ul');
  const searchQuickLinksTitle = doc.querySelector('.search-quick-links h3');
  const navToggle = doc.querySelector('.nav-toggle');
  const mobileNav = doc.querySelector('.mobile-nav');
  const mobileOverlay = doc.querySelector('.mobile-nav-overlay');
  const mobileClose = doc.querySelector('.mobile-nav-close');

  /* ===== UTILITY ===== */
  function qs(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function qsa(sel, ctx) { return Array.from((ctx || doc).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { (typeof el === 'string' ? qsa(el) : [el]).forEach(e => e.addEventListener(ev, fn, opts || false)); }
  function delegate(parent, childSel, ev, fn) {
    (typeof parent === 'string' ? qs(parent) : parent).addEventListener(ev, function(e) {
      const target = e.target.closest(childSel);
      if (target && this.contains(target)) fn.call(target, e);
    });
  }
  function trapFocus(container) {
    const focusable = container.querySelectorAll('a, button, input, textarea, select, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    container.addEventListener('keydown', function handler(e) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (doc.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ===== CURRENT YEAR ===== */
  qsa('.current-year').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ===== SCROLL EVENTS ===== */
  let ticking = false;
  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(function() {
        const scrollY = window.scrollY;
        if (header) header.classList.toggle('scrolled', scrollY > 10);
        if (backToTop) backToTop.classList.toggle('visible', scrollY > 400);
        if (scrollProgress) {
          const docHeight = doc.documentElement.scrollHeight - window.innerHeight;
          scrollProgress.style.width = docHeight > 0 ? (scrollY / docHeight * 100) + '%' : '0';
        }
        ticking = false;
      });
      ticking = true;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ===== MOBILE NAV ===== */
  if (navToggle && mobileNav && mobileOverlay) {
    navToggle.addEventListener('click', function() {
      const isOpen = mobileNav.classList.toggle('open');
      mobileOverlay.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
      body.style.overflow = isOpen ? 'hidden' : '';
    });
    mobileOverlay.addEventListener('click', function() {
      mobileNav.classList.remove('open');
      mobileOverlay.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open navigation menu');
      body.style.overflow = '';
    });
    /* Mobile dropdowns */
    delegate(mobileNav, '.mobile-nav-link[aria-haspopup="true"]', 'click', function(e) {
      e.preventDefault();
      const toggle = this;
      const dropdown = toggle.nextElementSibling;
      if (!dropdown || !dropdown.classList.contains('mobile-dropdown')) return;
      const isOpen = dropdown.classList.contains('open');
      qsa('.mobile-dropdown.open').forEach(d => {
        if (d !== dropdown) { d.classList.remove('open'); if (d.previousElementSibling) d.previousElementSibling.setAttribute('aria-expanded', 'false'); }
      });
      dropdown.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(!isOpen));
    });
    if (mobileClose) {
      mobileClose.addEventListener('click', function() {
        mobileNav.classList.remove('open');
        mobileOverlay.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open navigation menu');
        body.style.overflow = '';
      });
    }
    /* Escape key */
    doc.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
        mobileNav.classList.remove('open');
        mobileOverlay.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        body.style.overflow = '';
      }
    });
  }

  /* ===== MEGA MENU ===== */
  if (menuTriggers.length && megaMenu && menuClose) {
    function openMega() {
      megaMenu.classList.add('open');
      body.style.overflow = 'hidden';
      menuClose.focus();
      trapFocus(megaMenu);
    }
    function closeMega() {
      megaMenu.classList.remove('open');
      body.style.overflow = '';
    }
    menuTriggers.forEach(function(t) { t.addEventListener('click', openMega); });
    menuClose.addEventListener('click', closeMega);
    megaMenu.addEventListener('click', function(e) {
      if (e.target === megaMenu) closeMega();
    });
    doc.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && megaMenu.classList.contains('open')) closeMega();
    });
  }

  /* ===== SEARCH OVERLAY ===== */
  if (searchTriggers.length && searchOverlay && searchClose) {
    const searchPages = [
      { title: 'Programs', href: 'programs.html', terms: 'students machine learning education science bowl courses' },
      { title: 'Upcoming events', href: 'upcoming-events.html', terms: 'events sessions register' },
      { title: 'Ongoing events', href: 'ongoing-events.html', terms: 'events current coaching' },
      { title: 'Past events', href: 'past-events.html', terms: 'events archive previous' },
      { title: 'Research', href: 'research.html', terms: 'papers publications computer vision language geolocation' },
      { title: 'Projects and tools', href: 'apps.html', terms: 'olympiados chessanalysis apps technology' },
      { title: 'About San Jose AI', href: 'about.html', terms: 'organization nonprofit mission' },
      { title: 'Our team', href: 'team.html', terms: 'leadership people mentors' },
      { title: 'Get involved', href: 'join-us.html', terms: 'volunteer hiring contribute' },
      { title: 'Books', href: 'books.html', terms: 'tessa chatbot thinking machine publications' },
      { title: 'AI journal', href: 'blog-ai.html', terms: 'articles artificial intelligence' },
      { title: 'Quantum journal', href: 'blog-quantum.html', terms: 'articles quantum computing' },
      { title: 'Contact', href: 'contact.html', terms: 'email connect contact us' }
    ];
    const defaultQuickLinks = searchQuickLinks ? Array.from(searchQuickLinks.querySelectorAll('a')).map(function(link) {
      return { title: link.textContent, href: link.getAttribute('href') };
    }) : [];
    let searchTriggerToRestore = null;
    let searchFocusTrapInstalled = false;
    function renderSearchLinks(links) {
      if (!searchQuickLinks) return;
      while (searchQuickLinks.firstChild) searchQuickLinks.removeChild(searchQuickLinks.firstChild);
      links.forEach(function(link) {
        const item = doc.createElement('li');
        const anchor = doc.createElement('a');
        anchor.href = link.href;
        anchor.textContent = link.title;
        item.appendChild(anchor);
        searchQuickLinks.appendChild(item);
      });
    }
    function openSearch() {
      searchTriggerToRestore = doc.activeElement;
      if (!searchFocusTrapInstalled) {
        trapFocus(searchOverlay);
        searchFocusTrapInstalled = true;
      }
      searchOverlay.classList.add('open');
      body.style.overflow = 'hidden';
      if (searchInput) { searchInput.value = ''; setTimeout(function() { searchInput.focus(); }, 100); }
      if (searchQuickLinksTitle) searchQuickLinksTitle.textContent = 'Quick links';
      renderSearchLinks(defaultQuickLinks);
    }
    function closeSearch() {
      searchOverlay.classList.remove('open');
      body.style.overflow = '';
      if (searchTriggerToRestore && searchTriggerToRestore.focus) searchTriggerToRestore.focus();
    }
    searchTriggers.forEach(function(t) { t.addEventListener('click', openSearch); });
    searchClose.addEventListener('click', closeSearch);
    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const query = searchInput.value.trim().toLowerCase();
        if (!query || !searchQuickLinks) return;
        const matches = searchPages.filter(function(page) {
          return (page.title + ' ' + page.terms).toLowerCase().includes(query);
        });
        if (searchQuickLinksTitle) searchQuickLinksTitle.textContent = matches.length ? 'Search results' : 'No results found';
        renderSearchLinks(matches);
      });
    }
    searchOverlay.addEventListener('click', function(e) {
      if (e.target === searchOverlay) closeSearch();
    });
    doc.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && searchOverlay.classList.contains('open')) closeSearch();
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); searchOverlay.classList.contains('open') ? closeSearch() : openSearch(); }
    });
  }

  /* ===== PROGRAM TABS ===== */
  var tabContainer = doc.querySelector('.program-tabs');
  if (tabContainer) {
    delegate('.program-tabs', '.tab-btn', 'click', function() {
      var tab = this;
      var panelId = tab.getAttribute('data-tab');
      if (!panelId) return;
      tabContainer.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      tab.classList.add('active'); tab.setAttribute('aria-selected', 'true');
      tabContainer.closest('.programs-section').querySelectorAll('.tab-panel').forEach(function(p) { p.classList.remove('active'); p.setAttribute('hidden', ''); });
      var panel = doc.getElementById(panelId);
      if (panel) { panel.classList.add('active'); panel.removeAttribute('hidden'); }
    });
  }

  /* ===== TEAM BIO OVERLAY ===== */
  var bioOverlay = doc.querySelector('.bio-overlay');
  var bioBack = doc.querySelector('#bio-overlay-back');
  var bioOAvatar = doc.querySelector('#bio-overlay-avatar');
  var bioOName = doc.querySelector('#bio-overlay-name');
  var bioORole = doc.querySelector('#bio-overlay-role');
  var bioOText = doc.querySelector('#bio-overlay-text');

  function openBio(member) {
    var img = member.querySelector('.team-card-media img');
    var name = member.querySelector('.team-card-name');
    var role = member.querySelector('.team-card-role');
    var bio = member.querySelector('.team-card-bio');
    if (!bio || !bio.textContent.trim()) return;
    bioOAvatar.src = img ? img.src : '';
    bioOAvatar.alt = name ? name.textContent : '';
    bioOName.textContent = name ? name.textContent : '';
    bioORole.textContent = role ? role.textContent : '';
    bioOText.textContent = bio.textContent;
    bioOverlay.classList.add('open');
    body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    bioBack.focus();
  }

  function closeBio() {
    bioOverlay.classList.remove('open');
    body.style.overflow = '';
  }

  if (bioOverlay && bioBack) {
    delegate('.team-section', '.team-card-bio', 'click', function(e) {
      var card = this.closest('.team-card');
      if (card) openBio(card);
    });
    bioBack.addEventListener('click', closeBio);
    bioOverlay.addEventListener('click', function(e) {
      if (e.target === bioOverlay) closeBio();
    });
    doc.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && bioOverlay.classList.contains('open')) closeBio();
    });
  }

  /* ===== BACK TO TOP ===== */
  if (backToTop) {
    backToTop.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ===== ANIMATIONS ===== */
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    qsa('.animate-in, .stagger-children').forEach(function(el) { observer.observe(el); });
  } else {
    qsa('.animate-in, .stagger-children').forEach(function(el) { el.classList.add('visible'); });
  }

  /* ===== STAT COUNT-UP ===== */
  var statEls = qsa('[data-count]');
  if (statEls.length) {
    var animateCount = function(el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var suffix = el.getAttribute('data-suffix') || '';
      if (isNaN(target)) return;
      var duration = 1500;
      var start = null;
      var step = function(timestamp) {
        if (start === null) start = timestamp;
        var progress = Math.min((timestamp - start) / duration, 1);
        var value = Math.floor(progress * target);
        el.textContent = value.toLocaleString() + suffix;
        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          el.textContent = target.toLocaleString() + suffix;
        }
      };
      window.requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      var statObserver = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            statObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      statEls.forEach(function(el) { statObserver.observe(el); });
    } else {
      statEls.forEach(function(el) { animateCount(el); });
    }
  }

  /* ===== LAZY LOADING (native fallback) ===== */
  if (!('loading' in HTMLImageElement.prototype)) {
    qsa('img[loading="lazy"]').forEach(function(img) {
      img.src = img.dataset.src || img.src;
    });
  }

  /* ===== NEWSLETTER FORM ===== */
  const nlForm = doc.querySelector('.newsletter-form');
  if (nlForm) {
    nlForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const email = nlForm.querySelector('input[type="email"]');
      const btn = nlForm.querySelector('button[type="submit"]');
      if (!email || !email.value) return;
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Subscribing...';
      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.value })
        });
        if (!res.ok) throw new Error('Failed');
        email.value = '';
        btn.textContent = 'Subscribed!';
        setTimeout(function() { btn.textContent = originalText; btn.disabled = false; }, 3000);
      } catch (err) {
        btn.textContent = 'Error - try again';
        setTimeout(function() { btn.textContent = originalText; btn.disabled = false; }, 3000);
      }
    });
  }

  /* ===== CONTACT FORM ===== */
  const contactForm = doc.querySelector('.contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const data = {};
      qsa('.contact-form .form-input, .contact-form .form-textarea').forEach(function(input) {
        data[input.name] = input.value;
      });
      const btn = contactForm.querySelector('button[type="submit"]');
      const errorEl = contactForm.querySelector('.form-error');
      const successEl = contactForm.querySelector('.form-success');
      if (errorEl) errorEl.textContent = '';
      if (successEl) successEl.style.display = 'none';
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending...';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('Failed');
        contactForm.reset();
        if (successEl) { successEl.textContent = 'Thank you! We will get back to you soon.'; successEl.style.display = 'block'; }
        btn.textContent = 'Sent!';
        setTimeout(function() { btn.textContent = originalText; btn.disabled = false; }, 3000);
      } catch (err) {
        if (errorEl) errorEl.textContent = 'Something went wrong. Please try again.';
        btn.textContent = originalText;
        btn.disabled = false;
      }
    });
  }

})();
