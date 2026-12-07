WANDER — full site
==================

Open index.html in a browser. No server, no build step, no internet connection needed.

  index.html              home (hero, six destinations, adventures, 3D island)
  destinations/*.html     six destination pages
  packages.html           six curated trips
  packages/*.html         one page per package
  journal.html            three field notes, each with its own page in journal/
  about.html
  contact.html            form is a demo: it does not send anything
  css/style.css           all styles (phases 1-4 kept, new components appended)
  css/fonts.css           self-hosted Playfair Display + Inter
  js/main.js              nav, scroll animations (GSAP + ScrollTrigger), form
  js/island.js            Three.js hero island
  js/data.js              inline page data (plain script, no fetch)
  js/vendor/              three.js, GSAP, ScrollTrigger — local copies
  assets/images/          26 photographs
  assets/fonts/           woff2 files
  CREDITS.md              photographer, source and licence for every photo

Works opened straight from the folder (file://) and served over http.
