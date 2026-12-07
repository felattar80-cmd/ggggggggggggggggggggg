// WANDER — hero island
// A small low-poly island built in code with Three.js. It floats in the open
// water on the right of the hero, bobs and turns slowly, and follows the
// pointer by a few degrees. It is decorative: pointer-events none, aria-hidden,
// and it is not built at all when the reader asks for reduced motion, on a
// small screen, on a low-power device, or without WebGL.

(function () {
  'use strict';

  var host = document.querySelector('[data-island]');
  if (!host) return;

  var canvas = host.querySelector('canvas');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function hide() {
    host.classList.add('is-hidden');
  }

  function lowPower() {
    var cores = navigator.hardwareConcurrency || 4;
    var mem = navigator.deviceMemory || 4;
    return cores <= 2 || mem <= 2;
  }

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  function skip() {
    return (
      !window.THREE ||
      reduced.matches ||
      window.innerWidth < 1024 ||
      lowPower() ||
      !hasWebGL()
    );
  }

  if (skip()) {
    hide();
    return;
  }

  var THREE = window.THREE;
  var renderer, scene, camera, group, raf = 0, running = false;
  var clock;
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  var visible = true;

  function mat(color, extra) {
    var opts = { color: color, flatShading: true, roughness: 0.85, metalness: 0.0 };
    if (extra) for (var k in extra) opts[k] = extra[k];
    return new THREE.MeshStandardMaterial(opts);
  }

  function build() {
    var M = {
      sand: mat(0xd2c0a2, { roughness: 0.95 }),
      wetSand: mat(0xb5a488, { roughness: 1 }),
      rock: mat(0x0d5764, { roughness: 1 }),
      rockDeep: mat(0x0b434e, { roughness: 1 }),
      water: mat(0x10aca8, { roughness: 0.45, metalness: 0.1 }),
      leaf: mat(0x0b585e, { roughness: 0.9 }),
      leafLight: mat(0x14887e, { roughness: 0.9 }),
      trunk: mat(0x6b4b36, { roughness: 1 }),
      hut: mat(0xe6d8bf, { roughness: 0.9 }),
      roof: mat(0xf27a52, { roughness: 0.8 }),
      stone: mat(0x4d5f66, { roughness: 1 })
    };

    group = new THREE.Group();

    // sand top
    var top = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.22, 0.62, 9), M.sand);
    top.position.y = 0;
    group.add(top);

    // shallow water ring at the shoreline
    var ring = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.44, 0.16, 9), M.water);
    ring.position.y = -0.3;
    group.add(ring);

    // wet sand lip just under the grass
    var lip = new THREE.Mesh(new THREE.CylinderGeometry(2.23, 2.3, 0.16, 9), M.wetSand);
    lip.position.y = -0.32;
    group.add(lip);

    // the rock underneath
    var rock = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.32, 2.5, 9), M.rock);
    rock.position.y = -1.56;
    group.add(rock);

    var deep = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.7, 9), M.rockDeep);
    deep.position.y = -3.12;
    deep.rotation.x = Math.PI;
    group.add(deep);

    // trees
    var spots = [
      [-0.95, -0.55, 0.95],
      [-0.25, -1.15, 0.8],
      [0.55, -0.35, 1.05],
      [1.05, 0.55, 0.75],
      [0.1, 0.55, 0.9],
      [-1.1, 0.65, 0.7]
    ];
    spots.forEach(function (s, i) {
      var tree = new THREE.Group();
      var h = s[2];
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.32 * h, 5), M.trunk);
      trunk.position.y = 0.16 * h;
      tree.add(trunk);
      var coneA = new THREE.Mesh(new THREE.ConeGeometry(0.3 * h, 0.62 * h, 6), i % 2 ? M.leafLight : M.leaf);
      coneA.position.y = 0.32 * h + 0.31 * h;
      tree.add(coneA);
      var coneB = new THREE.Mesh(new THREE.ConeGeometry(0.21 * h, 0.46 * h, 6), i % 2 ? M.leaf : M.leafLight);
      coneB.position.y = 0.32 * h + 0.62 * h;
      tree.add(coneB);
      tree.position.set(s[0], 0.3, s[1]);
      group.add(tree);
    });

    // a hut with a sunset roof
    var hut = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.4), M.hut);
    hut.position.set(1.0, 0.47, -0.75);
    group.add(hut);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 4), M.roof);
    roof.position.set(1.0, 0.81, -0.75);
    roof.rotation.y = Math.PI / 4;
    group.add(roof);

    // rocks
    [[-1.55, 0.95, 0.22], [-0.7, 1.35, 0.16], [1.45, 0.95, 0.19]].forEach(function (r) {
      var rock2 = new THREE.Mesh(new THREE.IcosahedronGeometry(r[2], 0), M.stone);
      rock2.position.set(r[0], 0.34, r[1]);
      rock2.rotation.set(r[0], r[1], 0.4);
      group.add(rock2);
    });

    group.position.y = 0.1;
    scene.add(group);
  }

  function resize() {
    if (!renderer) return;
    var w = host.clientWidth || 480;
    var h = host.clientHeight || w;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function tick() {
    raf = requestAnimationFrame(tick);
    var t = clock.getElapsedTime();

    if (group) {
      group.position.y = 0.1 + Math.sin(t * 0.62) * 0.12;
      group.rotation.y = t * 0.11;
      group.rotation.z = Math.sin(t * 0.4) * 0.022;
      group.rotation.x = Math.sin(t * 0.31) * 0.014;
    }

    // pointer parallax, eased
    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;
    camera.position.x = pointer.x * 0.55;
    camera.position.y = 2.35 + pointer.y * 0.35;
    camera.lookAt(0, -0.15, 0);

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function init() {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power'
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 2.35, 9.4);

    scene.add(new THREE.AmbientLight(0x2c4c55, 0.38));

    var hemi = new THREE.HemisphereLight(0xbfe4e4, 0x0e3d46, 0.45);
    scene.add(hemi);

    var sun = new THREE.DirectionalLight(0xffe0c2, 0.8);
    sun.position.set(6, 8, 5);
    scene.add(sun);

    var fill = new THREE.DirectionalLight(0x06b6b0, 0.45);
    fill.position.set(-7, -3, 4);
    scene.add(fill);

    clock = new THREE.Clock();
    build();
    resize();
    start();

    window.addEventListener('resize', resize, { passive: true });

    window.addEventListener(
      'pointermove',
      function (e) {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (visible) start();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
          if (visible && !document.hidden) start();
          else stop();
        },
        { threshold: 0 }
      ).observe(host);
    }

    // follow a change of mind about motion
    var onPref = function () {
      if (reduced.matches) {
        stop();
        hide();
      }
    };
    if (reduced.addEventListener) reduced.addEventListener('change', onPref);
    else if (reduced.addListener) reduced.addListener(onPref);
  }

  // wait for fonts so the hero layout is settled before we measure
  if (document.readyState === 'complete') {
    if (!skip()) init();
  } else {
    window.addEventListener('load', function () {
      if (!skip()) init();
    });
  }
})();
