(function () {
  'use strict';

  const doc = document;
  const body = doc.body;
  const header = doc.querySelector('.site-header');
  const backToTop = doc.querySelector('.back-to-top');
  const navToggle = doc.querySelector('.nav-toggle');
  const mobileNav = doc.querySelector('.mobile-nav');
  const mobileOverlay = doc.querySelector('.mobile-nav-overlay');
  const mobileClose = doc.querySelector('.mobile-nav-close');
  const searchOverlay = doc.querySelector('.search-overlay');
  const searchClose = doc.querySelector('.search-close');
  const searchInput = doc.querySelector('#search-input');
  const searchForm = doc.querySelector('.search-form');
  const searchLinks = doc.querySelector('.search-quick-links ul');
  const searchLinksTitle = doc.querySelector('.search-quick-links h2');
  let restoreFocusTo = null;
  let openSearch = null;

  function all(selector, context) {
    return Array.from((context || doc).querySelectorAll(selector));
  }

  function trapFocus(container, event) {
    if (event.key !== 'Tab') return;
    const focusable = all('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter(function (element) { return !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true'; });
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  all('.current-year').forEach(function (element) {
    element.textContent = String(new Date().getFullYear());
  });

  const currentPage = location.pathname.split('/').pop() || 'index.html';
  all('[data-page-link]').forEach(function (link) {
    if (link.getAttribute('href') === currentPage) link.setAttribute('aria-current', 'page');
  });

  let scrollQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () {
      if (header) header.classList.toggle('scrolled', window.scrollY > 8);
      if (backToTop) backToTop.classList.toggle('visible', window.scrollY > 420);
      scrollQueued = false;
    });
  }, { passive: true });

  function closeSearch(restoreFocus) {
    if (!searchOverlay || !searchOverlay.classList.contains('open')) return;
    searchOverlay.classList.remove('open');
    searchOverlay.setAttribute('aria-hidden', 'true');
    body.style.overflow = '';
    if (restoreFocus && restoreFocusTo && typeof restoreFocusTo.focus === 'function') restoreFocusTo.focus();
  }

  function closeMobileNav(restoreFocus) {
    if (!mobileNav || !navToggle || !mobileOverlay) return;
    mobileNav.classList.remove('open');
    mobileOverlay.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
    body.style.overflow = '';
    if (restoreFocus) navToggle.focus();
  }

  if (navToggle && mobileNav && mobileOverlay) {
    navToggle.addEventListener('click', function () {
      if (mobileNav.classList.contains('open')) {
        closeMobileNav(true);
        return;
      }
      closeSearch(false);
      restoreFocusTo = navToggle;
      mobileNav.classList.add('open');
      mobileOverlay.classList.add('open');
      mobileNav.setAttribute('aria-hidden', 'false');
      navToggle.setAttribute('aria-expanded', 'true');
      navToggle.setAttribute('aria-label', 'Close navigation menu');
      body.style.overflow = 'hidden';
      if (mobileClose) {
        window.requestAnimationFrame(function () {
          if (mobileNav.classList.contains('open')) mobileClose.focus();
        });
      }
    });
    mobileOverlay.addEventListener('click', function () { closeMobileNav(true); });
    if (mobileClose) mobileClose.addEventListener('click', function () { closeMobileNav(true); });
    all('.mobile-nav-link').forEach(function (link) {
      link.addEventListener('click', function () { closeMobileNav(false); });
    });
  }

  if (searchOverlay && searchClose) {
    const searchPages = [
      { title: 'Education programs', href: 'programs.html', terms: 'students machine learning education science bowl courses' },
      { title: 'Upcoming sessions', href: 'upcoming-events.html', terms: 'events sessions registration' },
      { title: 'Ongoing sessions', href: 'ongoing-events.html', terms: 'events current coaching' },
      { title: 'Past programs', href: 'past-events.html', terms: 'events archive previous' },
      { title: 'Research', href: 'research.html', terms: 'papers publications computer vision language geolocation' },
      { title: 'Technology', href: 'apps.html', terms: 'olympiados chessanalysis tools projects' },
      { title: 'About San Jose AI', href: 'about.html', terms: 'organization nonprofit mission' },
      { title: 'Our team', href: 'team.html', terms: 'leadership people mentors' },
      { title: 'Get involved', href: 'join-us.html', terms: 'volunteer hiring contribute' },
      { title: 'Books', href: 'books.html', terms: 'tessa chatbot thinking machine publications' },
      { title: 'AI journal', href: 'blog-ai.html', terms: 'articles artificial intelligence' },
      { title: 'Quantum journal', href: 'blog-quantum.html', terms: 'articles quantum computing' },
      { title: 'Contact', href: 'contact.html', terms: 'email connect contact us' }
    ];
    const defaultLinks = searchLinks ? all('a', searchLinks).map(function (link) {
      return { title: link.textContent.trim(), href: link.getAttribute('href') };
    }) : [];

    function renderSearchLinks(links) {
      if (!searchLinks) return;
      searchLinks.replaceChildren();
      links.forEach(function (item) {
        const row = doc.createElement('li');
        const anchor = doc.createElement('a');
        anchor.href = item.href;
        anchor.textContent = item.title;
        row.appendChild(anchor);
        searchLinks.appendChild(row);
      });
    }

    openSearch = function (trigger) {
      closeMobileNav(false);
      restoreFocusTo = trigger || doc.activeElement;
      searchOverlay.classList.add('open');
      searchOverlay.setAttribute('aria-hidden', 'false');
      body.style.overflow = 'hidden';
      if (searchInput) {
        searchInput.value = '';
        window.requestAnimationFrame(function () {
          if (searchOverlay.classList.contains('open')) searchInput.focus();
        });
      }
      if (searchLinksTitle) searchLinksTitle.textContent = 'Explore';
      renderSearchLinks(defaultLinks);
    };

    all('.search-trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function () { openSearch(trigger); });
    });
    searchClose.addEventListener('click', function () { closeSearch(true); });
    searchOverlay.addEventListener('click', function (event) {
      if (event.target === searchOverlay) closeSearch(true);
    });
    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const query = searchInput.value.trim().toLowerCase();
        if (!query || !searchLinks) return;
        const matches = searchPages.filter(function (page) {
          return (page.title + ' ' + page.terms).toLowerCase().includes(query);
        });
        if (searchLinksTitle) searchLinksTitle.textContent = matches.length ? 'Search results' : 'No results';
        renderSearchLinks(matches);
      });
    }
  }

  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (searchOverlay && searchOverlay.classList.contains('open')) closeSearch(true);
      if (mobileNav && mobileNav.classList.contains('open')) closeMobileNav(true);
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && searchOverlay && openSearch) {
      event.preventDefault();
      if (searchOverlay.classList.contains('open')) closeSearch(true);
      else openSearch(doc.activeElement);
    }
    if (mobileNav && mobileNav.classList.contains('open')) trapFocus(mobileNav, event);
    if (searchOverlay && searchOverlay.classList.contains('open')) trapFocus(searchOverlay, event);
  });

  const tabContainer = doc.querySelector('.program-tabs');
  if (tabContainer) {
    const tabs = all('[role="tab"]', tabContainer);
    const panels = all('[role="tabpanel"]', tabContainer.parentElement);

    function activateTab(tab, moveFocus) {
      const panel = doc.getElementById(tab.getAttribute('aria-controls') || tab.getAttribute('data-tab'));
      if (!panel) return;
      tabs.forEach(function (item) {
        const selected = item === tab;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      panels.forEach(function (item) {
        const active = item === panel;
        item.classList.toggle('active', active);
        item.hidden = !active;
      });
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      tab.addEventListener('click', function () { activateTab(tab, false); });
      tab.addEventListener('keydown', function (event) {
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      });
    });
    const selectedTab = tabs.find(function (tab) { return tab.getAttribute('aria-selected') === 'true'; });
    if (selectedTab) activateTab(selectedTab, false);
  }

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const newsletterForm = doc.querySelector('.newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      const email = newsletterForm.querySelector('input[type="email"]');
      const button = newsletterForm.querySelector('button[type="submit"]');
      if (!email || !button || !email.value) return;
      const originalLabel = button.textContent;
      button.disabled = true;
      button.textContent = 'Subscribing…';
      try {
        const response = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.value })
        });
        if (!response.ok) throw new Error('Newsletter request failed');
        email.value = '';
        button.textContent = 'Subscribed';
      } catch (error) {
        button.textContent = 'Could not subscribe';
      } finally {
        window.setTimeout(function () {
          button.textContent = originalLabel;
          button.disabled = false;
        }, 3000);
      }
    });
  }

  const contactForm = doc.querySelector('.contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      const data = {};
      all('.form-input, .form-textarea', contactForm).forEach(function (input) {
        data[input.name] = input.value;
      });
      const button = contactForm.querySelector('button[type="submit"]');
      const errorMessage = contactForm.querySelector('.form-error');
      const successMessage = contactForm.querySelector('.form-success');
      if (!button) return;
      if (errorMessage) errorMessage.textContent = '';
      if (successMessage) successMessage.hidden = true;
      const originalLabel = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending…';
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Contact request failed');
        contactForm.reset();
        if (successMessage) {
          successMessage.textContent = 'Thank you. We will get back to you soon.';
          successMessage.hidden = false;
        }
        button.textContent = 'Message sent';
      } catch (error) {
        if (errorMessage) errorMessage.textContent = 'Something went wrong. Please try again.';
        button.textContent = originalLabel;
        button.disabled = false;
      } finally {
        if (!errorMessage || !errorMessage.textContent) {
          window.setTimeout(function () {
            button.textContent = originalLabel;
            button.disabled = false;
          }, 3000);
        }
      }
    });
  }
})();
