// WANDER — interactions
// Nav, mobile menu, scroll animation (GSAP + ScrollTrigger with a no-library
// fallback), adventure parallax, and the demo contact form.

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.querySelector('[data-nav]');

  /* ---------------- nav: scrolled state ---------------- */
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-scrolled', window.scrollY > 80);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------- nav: mobile menu ---------------- */
  var toggle = document.querySelector('[data-nav-toggle]');
  var links = document.getElementById('nav-links');

  if (toggle && links) {
    var setMenu = function (open) {
      links.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    toggle.addEventListener('click', function () {
      setMenu(!links.classList.contains('is-open'));
    });

    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (!links.classList.contains('is-open')) return;
      if (!links.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
  }

  /* ---------------- wishlist button (visual only) ---------------- */
  var wish = document.querySelector('[data-wishlist]');
  if (wish) {
    wish.addEventListener('click', function () {
      var on = wish.getAttribute('aria-pressed') === 'true';
      wish.setAttribute('aria-pressed', on ? 'false' : 'true');
      wish.classList.toggle('is-on', !on);
    });
  }

  /* ---------------- scroll animation ---------------- */
  var hasGsap = !!(window.gsap && window.ScrollTrigger);

  var revealSelector = [
    '.section-head',
    '.card',
    '.adventure',
    '.pkg-card',
    '.post-card',
    '.value-card',
    '.gallery-item',
    '.timeline li',
    '.about-figures',
    '.booking-card',
    '.aside-card',
    '.article p',
    '.article blockquote',
    '.cta-band',
    '.image-strip img',
    '.detail-h3',
    '.ticks'
  ].join(', ');

  var revealEls = Array.prototype.slice.call(document.querySelectorAll(revealSelector));

  if (hasGsap && !reduceMotion) {
    document.documentElement.classList.add('js-motion');
    gsap.registerPlugin(ScrollTrigger);

    // hero / page-hero entrance
    var heroItems = document.querySelectorAll('[data-hero-item]');
    if (heroItems.length) {
      gsap.from(heroItems, {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.09,
        delay: 0.1
      });
    }

    if (revealEls.length) {
      gsap.set(revealEls, { opacity: 0, y: 28 });

      ScrollTrigger.batch(revealEls, {
        start: 'top 90%',
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power2.out',
            stagger: 0.07,
            overwrite: true
          });
        }
      });
    }

    // subtle parallax on the adventure mosaic
    var mosaics = document.querySelectorAll('.adventure-media img');
    if (mosaics.length) {
      gsap.to(mosaics, {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: '.adventures',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });
    }

    // images change height once fonts and photos land: recompute the triggers
    var refreshTimer = 0;
    var scheduleRefresh = function () {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(function () {
        ScrollTrigger.refresh();
      }, 120);
    };

    window.addEventListener('load', scheduleRefresh);
    window.addEventListener('resize', scheduleRefresh, { passive: true });

    Array.prototype.forEach.call(document.images, function (img) {
      if (!img.complete) {
        img.addEventListener('load', scheduleRefresh, { once: true });
        img.addEventListener('error', scheduleRefresh, { once: true });
      }
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        ScrollTrigger.refresh();
      });
    }
  } else {
    // no GSAP, or the reader asked for less motion: plain CSS reveal
    if (!reduceMotion) {
      revealEls.forEach(function (el) {
        el.classList.add('reveal');
      });
    }

    var show = function (el) {
      el.classList.add('is-visible');
    };

    if ('IntersectionObserver' in window && !reduceMotion) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              show(entry.target);
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    } else {
      revealEls.forEach(show);
    }

    // safety net: nothing stays invisible for longer than two seconds
    setTimeout(function () {
      revealEls.forEach(show);
    }, 2000);
  }

  /* ---------------- contact form (demo, never sends) ---------------- */
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    var status = form.querySelector('[data-form-status]');
    var tripField = form.querySelector('#cf-trip');

    // ?trip=Santorini, or ?trip=santorini — set by the book buttons
    var param = new URLSearchParams(window.location.search).get('trip');
    if (param && tripField) {
      var wanted = param.trim().toLowerCase();
      Array.prototype.forEach.call(tripField.options, function (opt) {
        if (opt.value.toLowerCase() === wanted) tripField.value = opt.value;
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = form.querySelector('#cf-name');
      var email = form.querySelector('#cf-email');
      var bad = null;

      if (!name.value.trim()) bad = name;
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) bad = email;

      status.classList.remove('is-error');

      if (bad) {
        status.textContent =
          bad === name ? 'Add your name so we know who we are writing to.' : 'That email address does not look complete.';
        status.classList.add('is-error');
        bad.focus();
        return;
      }

      status.textContent =
        'Thanks, ' + name.value.trim().split(' ')[0] +
        '. This is a design demo, so nothing was sent. Write to hello@wander.travel and a person will reply within a working day.';
    });
  }
})();
