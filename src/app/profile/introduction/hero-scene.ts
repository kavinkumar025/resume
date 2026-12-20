import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PerspectiveCamera,
  PointLight,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TorusKnotGeometry,
  Vector2,
  WebGLRenderer
} from 'three';

function isLightTheme(): boolean {
  return document.documentElement.dataset['theme'] === 'light';
}

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute vec3 aColor;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aScale * uPixelRatio * (78.0 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  uniform float uOpacity;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float alpha = smoothstep(0.5, 0.1, dist);
    gl_FragColor = vec4(vColor, alpha * uOpacity);
  }
`;

function createSoftParticleMaterial(opacity: number, light: boolean): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uOpacity: { value: opacity }
    },
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: light ? NormalBlending : AdditiveBlending
  });
}

/**
 * Interactive 3D GLSL particle wave horizon & luminous depth bokeh for the Hero.
 */
export function createHeroScene(host: HTMLElement): () => void {
  const hero = host.closest<HTMLElement>('.hero') || host;
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.className = 'hero-webgl-canvas';
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(0, 1.9, 12.5);
  camera.lookAt(0, -0.35, 0);

  const world = new Group();
  scene.add(world);

  // 1. 3D Undulating Topographic Wireframe Mesh + Fine Vertex Points
  const cols = 42;
  const rows = 20;
  const waveCount = cols * rows;
  const wavePositions = new Float32Array(waveCount * 3);
  const waveColors = new Float32Array(waveCount * 3);
  const waveScales = new Float32Array(waveCount);
  const spacingX = 0.72;
  const spacingZ = 0.62;

  let ptr = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i3 = ptr * 3;
      wavePositions[i3] = (c - (cols - 1) / 2) * spacingX;
      wavePositions[i3 + 1] = -2.85;
      wavePositions[i3 + 2] = (r - (rows - 1) / 2) * spacingZ - 1.5;
      waveScales[ptr] = 0.7 + ((r + c) % 3) * 0.16;
      ptr++;
    }
  }

  const waveGeo = new BufferGeometry();
  waveGeo.setAttribute('position', new BufferAttribute(wavePositions, 3));
  waveGeo.setAttribute('aColor', new BufferAttribute(waveColors, 3));
  waveGeo.setAttribute('aScale', new BufferAttribute(waveScales, 1));
  const waveMat = createSoftParticleMaterial(0.42, isLightTheme());
  const waveMesh = new Points(waveGeo, waveMat);
  world.add(waveMesh);

  // Subtle architectural wireframe contour lines connecting the wave mesh
  const gridIndices: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (c < cols - 1) gridIndices.push(idx, idx + 1);
      if (r < rows - 1) gridIndices.push(idx, idx + cols);
    }
  }
  const wireGeo = new BufferGeometry();
  wireGeo.setAttribute('position', waveGeo.getAttribute('position'));
  wireGeo.setIndex(gridIndices);
  const wireMat = new LineBasicMaterial({
    color: isLightTheme() ? 0x4f46e5 : 0x6366f1,
    transparent: true,
    opacity: isLightTheme() ? 0.08 : 0.14
  });
  const wireMesh = new LineSegments(wireGeo, wireMat);
  world.add(wireMesh);

  // 2. Ambient floating bokeh starfield
  const starCount = 95;
  const starPositions = new Float32Array(starCount * 3);
  const starBaseY = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);
  const starScales = new Float32Array(starCount);

  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3;
    starPositions[i3] = (Math.random() - 0.5) * 26;
    starBaseY[i] = starPositions[i3 + 1] = Math.random() * 8 - 1.2;
    starPositions[i3 + 2] = (Math.random() - 0.5) * 10 - 2.5;
    starScales[i] = 0.75 + Math.random() * 1.1;
  }

  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aColor', new BufferAttribute(starColors, 3));
  starGeo.setAttribute('aScale', new BufferAttribute(starScales, 1));
  const starMat = createSoftParticleMaterial(0.65, isLightTheme());
  const starMesh = new Points(starGeo, starMat);
  world.add(starMesh);

  const applyThemePalette = () => {
    const light = isLightTheme();
    const cPurple = new Color(light ? 0x4f46e5 : 0x8b5cf6);
    const cCyan = new Color(light ? 0x0891b2 : 0x22d3ee);
    const cMint = new Color(light ? 0x059669 : 0x34d399);

    waveMat.blending = light ? NormalBlending : AdditiveBlending;
    waveMat.uniforms['uOpacity'].value = light ? 0.24 : 0.36;
    wireMat.color.set(light ? 0x4f46e5 : 0x7c3aed);
    wireMat.opacity = light ? 0.065 : 0.115;
    starMat.blending = light ? NormalBlending : AdditiveBlending;
    starMat.uniforms['uOpacity'].value = light ? 0.16 : 0.26;

    const wColorAttr = waveGeo.getAttribute('aColor') as BufferAttribute;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const mixFactor = c / (cols - 1);
        const col = mixFactor < 0.55
          ? cPurple.clone().lerp(cCyan, mixFactor / 0.55)
          : cCyan.clone().lerp(cMint, (mixFactor - 0.55) / 0.45);
        wColorAttr.setXYZ(idx, col.r, col.g, col.b);
      }
    }
    wColorAttr.needsUpdate = true;

    const sColorAttr = starGeo.getAttribute('aColor') as BufferAttribute;
    for (let i = 0; i < starCount; i++) {
      const c = i % 3 === 0 ? cPurple : i % 3 === 1 ? cCyan : cMint;
      sColorAttr.setXYZ(i, c.r, c.g, c.b);
    }
    sColorAttr.needsUpdate = true;
  };

  applyThemePalette();

  let visible = true;
  let frame = 0;
  let previous = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let scrollProgress = 0;

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    if (time - previous >= 18) {
      const t = time * 0.0012;
      previous = time;

      smoothPX += (pointerX - smoothPX) * 0.06;
      smoothPY += (pointerY - smoothPY) * 0.06;

      world.rotation.y = smoothPX * 0.14;
      world.rotation.x = -smoothPY * 0.08 - scrollProgress * 0.22;
      world.position.y = -scrollProgress * 1.1;

      const wPos = waveGeo.getAttribute('position') as BufferAttribute;
      const cursorWorldX = smoothPX * 9.0;
      const cursorWorldZ = smoothPY * 5.0;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const x = wPos.getX(idx);
          const z = wPos.getZ(idx);
          const distSq = (x - cursorWorldX) * (x - cursorWorldX) + (z - cursorWorldZ) * (z - cursorWorldZ);
          const ripple = Math.exp(-distSq * 0.12) * 0.55;
          const y = -3.1 + Math.sin(x * 0.36 + t) * 0.34 + Math.cos(z * 0.48 + t * 0.85) * 0.26 + ripple;
          wPos.setY(idx, y);
        }
      }
      wPos.needsUpdate = true;

      const sPos = starGeo.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < starCount; i++) {
        sPos.setY(i, starBaseY[i] + Math.sin(t * 0.7 + i * 0.5) * 0.18);
      }
      sPos.needsUpdate = true;

      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    const active = visible && !document.hidden;
    if (active && !frame) frame = requestAnimationFrame(tick);
    if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const bounds = hero.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
  };

  const onLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };

  const onScroll = () => {
    const rect = hero.getBoundingClientRect();
    scrollProgress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
  };

  const themeObserver = new MutationObserver(() => {
    applyThemePalette();
    renderer.render(scene, camera);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }, { rootMargin: '80px' });
  observer.observe(hero);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  hero.addEventListener('pointermove', onPointer, { passive: true });
  hero.addEventListener('pointerleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', update);

  resize();
  update();

  return () => {
    observer.disconnect();
    resizeObserver.disconnect();
    themeObserver.disconnect();
    hero.removeEventListener('pointermove', onPointer);
    hero.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', update);
    if (frame) cancelAnimationFrame(frame);
    wireGeo.dispose();
    wireMat.dispose();
    waveGeo.dispose();
    waveMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

/**
 * Interactive 3D Gyroscopic Torus-Knot & Orbital Sculpture for the Experience sticky column.
 */
export function createExperienceScene(host: HTMLElement): () => void {
  const section = host.closest<HTMLElement>('.experience-section') || host;
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 30);
  camera.position.set(0, 0, 6.2);

  scene.add(new AmbientLight(0xffffff, 0.85));
  const dirLight = new DirectionalLight(0x22d3ee, 2.4);
  dirLight.position.set(3, 4, 4);
  scene.add(dirLight);
  const rimLight = new PointLight(0xa78bfa, 12);
  rimLight.position.set(-3, -3, 3);
  scene.add(rimLight);

  const group = new Group();
  scene.add(group);

  // Core sculpted TorusKnot + wireframe icosahedron cage
  const knotGeo = new TorusKnotGeometry(0.92, 0.25, 110, 18, 2, 3);
  const knotMat = new MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.22,
    metalness: 0.55
  });
  const knotMesh = new Mesh(knotGeo, knotMat);
  group.add(knotMesh);

  const cageGeo = new IcosahedronGeometry(1.75, 1);
  const cageEdges = new EdgesGeometry(cageGeo);
  const cageMat = new LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.26 });
  const cageMesh = new LineSegments(cageEdges, cageMat);
  group.add(cageMesh);

  // Orbital gimbal rings + satellite spheres
  const orbitGeo = new TorusGeometry(2.05, 0.018, 8, 96);
  const orbitMat1 = new MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 });
  const orbit1 = new Mesh(orbitGeo, orbitMat1);
  orbit1.rotation.set(0.9, 0.4, 0);
  group.add(orbit1);

  const orbitMat2 = new MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.35 });
  const orbit2 = new Mesh(orbitGeo, orbitMat2);
  orbit2.rotation.set(-0.7, 0.5, 0.4);
  group.add(orbit2);

  const satGeo = new SphereGeometry(0.085, 16, 16);
  const satMat = new MeshBasicMaterial({ color: 0x34d399 });
  const sat1 = new Mesh(satGeo, satMat);
  sat1.position.set(2.05, 0, 0);
  orbit1.add(sat1);
  const sat2 = new Mesh(satGeo, new MeshBasicMaterial({ color: 0x22d3ee }));
  sat2.position.set(-2.05, 0, 0);
  orbit2.add(sat2);

  const syncTheme = () => {
    const light = isLightTheme();
    knotMat.color.set(light ? 0x5b21b6 : 0x7c3aed);
    cageMat.color.set(light ? 0x0e7490 : 0x22d3ee);
    cageMat.opacity = light ? 0.2 : 0.28;
    orbitMat1.color.set(light ? 0x0891b2 : 0x22d3ee);
    orbitMat2.color.set(light ? 0x6366f1 : 0xa78bfa);
  };
  syncTheme();

  let visible = false;
  let frame = 0;
  let previous = 0;
  let pointerX = 0;
  let pointerY = 0;
  let scrollAngle = 0;

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    if (time - previous >= 22) {
      const t = time * 0.0006;
      previous = time;

      group.rotation.y += ((pointerX * 0.45 + scrollAngle) - group.rotation.y) * 0.06;
      group.rotation.x += (-pointerY * 0.35 - group.rotation.x) * 0.06;

      knotMesh.rotation.y = t * 0.85;
      knotMesh.rotation.x = t * 0.45;
      cageMesh.rotation.y = -t * 0.35;
      orbit1.rotation.z += 0.012;
      orbit2.rotation.z -= 0.009;

      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    if ((!visible || document.hidden) && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const onLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };

  const onScroll = () => {
    const rect = section.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (rect.height + window.innerHeight)));
    scrollAngle = progress * Math.PI * 1.25;
  };

  const themeObserver = new MutationObserver(() => {
    syncTheme();
    renderer.render(scene, camera);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onScroll();
    update();
  }, { rootMargin: '120px' });
  visibility.observe(host);

  const sizing = new ResizeObserver(resize);
  sizing.observe(host);

  host.addEventListener('pointermove', onPointer, { passive: true });
  host.addEventListener('pointerleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', update);

  resize();
  update();

  return () => {
    visibility.disconnect();
    sizing.disconnect();
    themeObserver.disconnect();
    host.removeEventListener('pointermove', onPointer);
    host.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', update);
    if (frame) cancelAnimationFrame(frame);
    knotGeo.dispose();
    knotMat.dispose();
    cageGeo.dispose();
    cageEdges.dispose();
    cageMat.dispose();
    orbitGeo.dispose();
    orbitMat1.dispose();
    orbitMat2.dispose();
    satGeo.dispose();
    satMat.dispose();
    (sat2.material as MeshBasicMaterial).dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

/**
 * Interactive 3D Aurora Particle Stream for the Contact closing section.
 */
export function createContactScene(host: HTMLElement): () => void {
  const section = host.closest<HTMLElement>('.contact-section') || host;
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(46, 1, 0.1, 60);
  camera.position.set(0, 0.8, 10.5);

  const count = 240;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const scales = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3] = (i / count - 0.5) * 22;
    positions[i3 + 1] = Math.sin(i * 0.35) * 1.4;
    positions[i3 + 2] = (Math.random() - 0.5) * 6;
    scales[i] = 0.8 + Math.random() * 0.9;
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new BufferAttribute(colors, 3));
  geo.setAttribute('aScale', new BufferAttribute(scales, 1));
  const mat = createSoftParticleMaterial(0.65, isLightTheme());
  const points = new Points(geo, mat);
  scene.add(points);

  const syncTheme = () => {
    const light = isLightTheme();
    const c1 = new Color(light ? 0x4f46e5 : 0x8b5cf6);
    const c2 = new Color(light ? 0x0891b2 : 0x22d3ee);
    const c3 = new Color(light ? 0x059669 : 0x34d399);
    mat.blending = light ? NormalBlending : AdditiveBlending;
    mat.uniforms['uOpacity'].value = light ? 0.24 : 0.34;

    const attr = geo.getAttribute('aColor') as BufferAttribute;
    for (let i = 0; i < count; i++) {
      const c = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      attr.setXYZ(i, c.r, c.g, c.b);
    }
    attr.needsUpdate = true;
  };
  syncTheme();

  let visible = false;
  let frame = 0;
  let previous = 0;

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    if (time - previous >= 24) {
      const t = time * 0.0009;
      previous = time;
      const attr = geo.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < count; i++) {
        const x = attr.getX(i);
        attr.setY(i, Math.sin(x * 0.45 + t) * 1.45 + Math.cos(i * 0.25 + t * 0.7) * 0.45);
      }
      attr.needsUpdate = true;
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    if ((!visible || document.hidden) && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const themeObserver = new MutationObserver(() => {
    syncTheme();
    renderer.render(scene, camera);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }, { rootMargin: '120px' });
  visibility.observe(section);

  const sizing = new ResizeObserver(resize);
  sizing.observe(host);
  document.addEventListener('visibilitychange', update);

  resize();
  update();

  return () => {
    visibility.disconnect();
    sizing.disconnect();
    themeObserver.disconnect();
    document.removeEventListener('visibilitychange', update);
    if (frame) cancelAnimationFrame(frame);
    geo.dispose();
    mat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

/** Interlocking 3D modules that react to pointer position, raycast hover, scroll presence, and theme. */
export function createSystemsScene(host: HTMLElement): () => void {
  const board = host.closest<HTMLElement>('.systems-board')!;
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 24);
  camera.position.z = 6.9;

  const ambient = new AmbientLight(0xffffff, 1.15);
  scene.add(ambient);
  const keyLight = new PointLight(0xd3f7ff, 14);
  keyLight.position.set(2.5, 3.5, 5.5);
  scene.add(keyLight);
  const rimLight = new PointLight(0xa78bfa, 9);
  rimLight.position.set(-3, -2.5, 3.5);
  scene.add(rimLight);

  const group = new Group();
  group.rotation.set(-0.36, -0.42, -0.08);
  scene.add(group);

  const geometry = new BoxGeometry(0.68, 0.68, 0.68);
  const edgeGeo = new EdgesGeometry(geometry);
  const edgeMat = new LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.25 });

  const materials = [
    new MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.12 }),
    new MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.26, metalness: 0.22 }),
    new MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.25, metalness: 0.18 })
  ];

  const syncSystemsTheme = () => {
    const light = isLightTheme();
    materials[0].color.set(light ? 0xffffff : 0x1e293b);
    materials[1].color.set(light ? 0x6d28d9 : 0x7c3aed);
    materials[2].color.set(light ? 0x0891b2 : 0x22d3ee);
    edgeMat.color.set(light ? 0x4f46e5 : 0x67e8f9);
    edgeMat.opacity = light ? 0.18 : 0.3;
  };
  syncSystemsTheme();

  const blocks: Mesh[] = [];
  for (let i = 0; i < 27; i++) {
    const block = new Mesh(geometry, materials[(i + Math.floor(i / 4)) % 3]);
    block.position.set((i % 3 - 1) * 0.76, (Math.floor(i / 3) % 3 - 1) * 0.76, (Math.floor(i / 9) - 1) * 0.76);
    const wire = new LineSegments(edgeGeo, edgeMat);
    block.add(wire);
    group.add(block);
    blocks.push(block);
  }

  const pointer = new Vector2(4, 4);
  const raycaster = new Raycaster();
  let visible = false;
  let frame = 0;
  let previous = 0;
  let hoveredBlock: Mesh | undefined;
  let targetX = -0.36;
  let targetY = -0.42;
  let scrollShift = 0;

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    if (time - previous >= 28) {
      const delta = Math.min((time - previous) / 1000, 0.05);
      previous = time;
      group.rotation.x += (targetX - group.rotation.x) * 0.08;
      group.rotation.y += (targetY - group.rotation.y) * 0.08;
      group.rotation.z = Math.sin(time * 0.0004) * 0.04 + scrollShift * 1.4;
      group.position.y += (scrollShift * 0.22 - group.position.y) * 0.07;
      blocks.forEach((block, index) => {
        const spread = Math.min(1, Math.abs(scrollShift) * 1.65);
        const spacing = 0.76 + spread * 0.38;
        block.position.x = (index % 3 - 1) * spacing;
        block.position.y = (Math.floor(index / 3) % 3 - 1) * spacing;
        block.rotation.y = spread * Math.sin(index * 5) * 0.75;
        const lift = (Math.floor(index / 9) - 1) * spacing + (block === hoveredBlock ? 0.34 : 0);
        block.position.z += (lift - block.position.z) * Math.min(1, delta * 9);
        const scale = block === hoveredBlock ? 1.12 : 1;
        block.scale.x += (scale - block.scale.x) * 0.14;
        block.scale.y += (scale - block.scale.y) * 0.14;
        block.scale.z += (scale - block.scale.z) * 0.14;
      });
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    if ((!visible || document.hidden) && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const onPointer = (event: PointerEvent) => {
    const rect = board.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height * 2 - 1));
    targetX = -0.36 + pointer.y * 0.24;
    targetY = -0.42 + pointer.x * 0.32;
    raycaster.setFromCamera(pointer, camera);
    hoveredBlock = raycaster.intersectObjects(blocks, false)[0]?.object as Mesh | undefined;
  };

  const onLeave = () => {
    hoveredBlock = undefined;
    targetX = -0.36;
    targetY = -0.42;
  };

  const onScroll = () => {
    if (!visible) return;
    const rect = board.getBoundingClientRect();
    scrollShift = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight));
  };

  const themeObserver = new MutationObserver(() => {
    syncSystemsTheme();
    renderer.render(scene, camera);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onScroll();
    update();
  }, { rootMargin: '100px' });
  visibility.observe(board);

  const sizing = new ResizeObserver(resize);
  sizing.observe(host);

  board.addEventListener('pointermove', onPointer, { passive: true });
  board.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('scroll', onScroll, { passive: true });

  resize();
  board.classList.add('has-webgl');

  return () => {
    visibility.disconnect();
    sizing.disconnect();
    themeObserver.disconnect();
    board.removeEventListener('pointermove', onPointer);
    board.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', update);
    window.removeEventListener('scroll', onScroll);
    if (frame) cancelAnimationFrame(frame);
    geometry.dispose();
    edgeGeo.dispose();
    edgeMat.dispose();
    materials.forEach(material => material.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    board.classList.remove('has-webgl');
  };
}
