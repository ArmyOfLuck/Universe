/**
 * NEON CORTEX — Math Visualizer
 * Three.js interactive 3D math visualization with cyber-AI theming.
 */
class NeonCortexMathVisualizer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) throw new Error(`Container #${containerId} not found`);

    this.params = {
      a: 1.0, b: 1.0, c: 1.0, d: 0,
      resolution: 40,
      wireframe: false,
      pointCloud: false,
      colorMode: 'gradient',
      animate: false,
      autoRotate: false,
      currentPreset: 'wave',
      customExpr: ''
    };

    this.clock = new THREE.Clock();
    this.mesh = null;
    this.meshMaterial = null;
    this.pointCloudObj = null;
    this.animationId = null;

    this._init();
  }

  _init() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight || 600;

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2(0x05050A, 0.008);

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 50);
    this.camera.position.set(6, 5, 8);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = false;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 20;
    this.controls.rotateSpeed = 1.0;
    this.controls.zoomSpeed = 1.2;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    this._initLights();
    this._initGrid();

    this._resizeHandler = () => this._onResize();
    window.addEventListener('resize', this._resizeHandler);

    this._buildDefaultScene();
    this._startLoop();
  }

  _initLights() {
    const ambient = new THREE.AmbientLight(0x404060, 0.4);
    this.scene.add(ambient);

    const dir1 = new THREE.DirectionalLight(0xB200FF, 0.8);
    dir1.position.set(5, 10, 3);
    this.scene.add(dir1);

    const dir2 = new THREE.DirectionalLight(0x00E5FF, 0.5);
    dir2.position.set(-3, 2, 5);
    this.scene.add(dir2);

    const rim = new THREE.PointLight(0xFFFFFF, 0.3);
    rim.position.set(0, 2, -5);
    this.scene.add(rim);
  }

  _initGrid() {
    const gridHelper = new THREE.Group();

    const grid = new THREE.GridHelper(10, 20, 0x00E5FF, 0x00E5FF);
    grid.material.transparent = true;
    grid.material.opacity = 0.25;
    gridHelper.add(grid);

    const axisMat = (color) => {
      const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 });
      return m;
    };
    const makeAxis = (pts, color) => {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      return new THREE.Line(geo, axisMat(color));
    };

    gridHelper.add(makeAxis([new THREE.Vector3(-6, 0, 0), new THREE.Vector3(6, 0, 0)], 0xD5008F));
    gridHelper.add(makeAxis([new THREE.Vector3(0, -4, 0), new THREE.Vector3(0, 4, 0)], 0x00E5FF));
    gridHelper.add(makeAxis([new THREE.Vector3(0, 0, -6), new THREE.Vector3(0, 0, 6)], 0xB200FF));

    const origin = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF })
    );
    gridHelper.add(origin);

    this.scene.add(gridHelper);
  }

  _buildDefaultScene() {
    this.setPreset('wave');
  }

  // ── Function Presets ────────────────────────────────────────────────────

  presets() {
    return {
      'saddle': {
        label: 'Saddle: z = x² − y²',
        expr: 'a * (b*x*x - c*y*y) + d',
        xRange: [-3, 3], yRange: [-3, 3]
      },
      'wave': {
        label: 'Wave: z = sin(x) · cos(y)',
        expr: 'a * Math.sin(b*x + d) * Math.cos(c*y)',
        xRange: [-3, 3], yRange: [-3, 3]
      },
      'gaussian': {
        label: 'Gaussian: z = exp(-(x²+y²)/8)',
        expr: 'a * Math.exp(-(b*x*x + c*y*y) / 8) + d',
        xRange: [-4, 4], yRange: [-4, 4]
      },
      'ripple': {
        label: 'Ripple: z = sin(r)/r',
        expr: 'a * Math.sin(b * Math.sqrt(x*x + y*y) + d) / (Math.sqrt(x*x + y*y) + 0.1)',
        xRange: [-5, 5], yRange: [-5, 5]
      },
      'custom': {
        label: 'Custom: f(x,y) = ___',
        expr: '',
        xRange: [-3, 3], yRange: [-3, 3]
      }
    };
  }

  getCurrentExpr() {
    const p = this.presets()[this.params.currentPreset];
    if (this.params.currentPreset === 'custom') {
      return this.params.customExpr || '0';
    }
    return p ? p.expr : '0';
  }

  getCurrentRange() {
    const p = this.presets()[this.params.currentPreset];
    if (this.params.currentPreset === 'custom') {
      return { xRange: [-3, 3], yRange: [-3, 3] };
    }
    return p ? { xRange: p.xRange, yRange: p.yRange } : { xRange: [-3, 3], yRange: [-3, 3] };
  }

  setPreset(name) {
    if (!this.presets()[name]) return;
    this.params.currentPreset = name;
    this._rebuildSurface();
    if (this.onPresetChange) this.onPresetChange(name);
  }

  setCustomExpr(expr) {
    this.params.customExpr = expr;
    if (this.params.currentPreset === 'custom') {
      this._rebuildSurface();
    }
  }

  // ── Coefficients ────────────────────────────────────────────────────────

  setCoefficient(name, value) {
    if (name in this.params) {
      this.params[name] = value;
      this._rebuildSurface();
    }
  }

  updateCoefficients(a, b, c, d) {
    this.params.a = a;
    this.params.b = b;
    this.params.c = c;
    this.params.d = d;
    this._rebuildSurface();
  }

  // ── Toggles ─────────────────────────────────────────────────────────────

  setWireframe(on) {
    this.params.wireframe = on;
    if (this.meshMaterial) {
      this.meshMaterial.wireframe = on;
      this.meshMaterial.needsUpdate = true;
    }
  }

  setPointCloud(on) {
    this.params.pointCloud = on;
    if (this.mesh) this.mesh.visible = !on;
    if (this.pointCloudObj) this.pointCloudObj.visible = on;
    if (on && !this.pointCloudObj) this._buildPointCloud();
    if (!on && this.pointCloudObj) this.pointCloudObj.visible = false;
  }

  setColorMode(mode) {
    this.params.colorMode = mode;
    this._rebuildSurface();
  }

  setAnimate(on) {
    this.params.animate = on;
    this.params.autoRotate = on;
  }

  setResolution(level) {
    const map = { low: 20, medium: 35, high: 50 };
    this.params.resolution = map[level] || 40;
    this._rebuildSurface();
  }

  // ── Surface Builder ─────────────────────────────────────────────────────

  _rebuildSurface() {
    const expr = this.getCurrentExpr();
    const { xRange, yRange } = this.getCurrentRange();
    this._createFunctionSurface(expr, xRange, yRange, this.params.resolution);
  }

  _evaluateFunction(expr, a, b, c, d) {
    try {
      return new Function('x', 'y', `"use strict"; return (${expr});`);
    } catch {
      return null;
    }
  }

  _createFunctionSurface(expr, xRange, yRange, res) {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
      this.mesh = null;
    }
    if (this.pointCloudObj) {
      this.scene.remove(this.pointCloudObj);
      this.pointCloudObj.geometry.dispose();
      this.pointCloudObj.material.dispose();
      this.pointCloudObj = null;
    }

    const fn = this._evaluateFunction(expr, this.params.a, this.params.b, this.params.c, this.params.d);
    if (!fn) {
      if (this.onError) this.onError('Invalid function expression');
      return;
    }

    const [xMin, xMax] = xRange;
    const [yMin, yMax] = yRange;
    const stepX = (xMax - xMin) / res;
    const stepY = (yMax - yMin) / res;

    const vertices = [];
    const colors = [];
    const indices = [];

    const lowColor = new THREE.Color(0xD5008F);
    const midColor = new THREE.Color(0xB200FF);
    const highColor = new THREE.Color(0x00E5FF);

    let zMin = Infinity, zMax = -Infinity;
    const zValues = [];

    for (let i = 0; i <= res; i++) {
      for (let j = 0; j <= res; j++) {
        const x = xMin + i * stepX;
        const y = yMin + j * stepY;
        let z;
        try {
          z = fn(x, y);
          if (!isFinite(z)) z = 0;
        } catch {
          z = 0;
        }
        zValues.push(z);
        if (z < zMin) zMin = z;
        if (z > zMax) zMax = z;
      }
    }

    const zRange = zMax - zMin || 1;
    const offset = 0;

    let idx = 0;
    for (let i = 0; i <= res; i++) {
      for (let j = 0; j <= res; j++) {
        const x = xMin + i * stepX;
        const y = yMin + j * stepY;
        const z = zValues[idx];

        vertices.push(x, z, y);

        if (this.params.colorMode === 'gradient') {
          const t = (z - zMin) / zRange;
          const color = new THREE.Color().lerpColors(lowColor, midColor, Math.min(t * 2, 1));
          if (t > 0.5) {
            color.lerp(highColor, (t - 0.5) * 2);
          }
          colors.push(color.r, color.g, color.b);
        } else {
          colors.push(0.7, 0.0, 1.0);
        }
        idx++;
      }
    }

    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const a0 = i * (res + 1) + j;
        const a1 = i * (res + 1) + j + 1;
        const b0 = (i + 1) * (res + 1) + j;
        const b1 = (i + 1) * (res + 1) + j + 1;
        indices.push(a0, a1, b1);
        indices.push(a0, b1, b0);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.4,
      metalness: 0.1,
      wireframe: this.params.wireframe,
      transparent: true,
      opacity: 0.92,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.scene.add(this.mesh);

    if (this.params.pointCloud) {
      this._buildPointCloud(vertices, colors);
    }

    if (this.onSurfaceUpdate) this.onSurfaceUpdate();
  }

  _buildPointCloud(vertices, colors) {
    if (this.pointCloudObj) {
      this.scene.remove(this.pointCloudObj);
      this.pointCloudObj.geometry.dispose();
      this.pointCloudObj.material.dispose();
    }

    if (!vertices) {
      if (!this.mesh) return;
      const pos = this.mesh.geometry.getAttribute('position');
      const col = this.mesh.geometry.getAttribute('color');
      vertices = pos.array;
      colors = col ? col.array : null;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    if (colors) {
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    }

    const mat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: !!colors,
      color: colors ? undefined : 0xB200FF,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.pointCloudObj = new THREE.Points(geo, mat);
    this.pointCloudObj.visible = this.params.pointCloud;
    this.scene.add(this.pointCloudObj);
  }

  // ── Vector Field ────────────────────────────────────────────────────────

  createVectorField(components, range, density) {
    if (this.vectorFieldGroup) {
      this.scene.remove(this.vectorFieldGroup);
      this.vectorFieldGroup.traverse(c => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      });
    }

    this.vectorFieldGroup = new THREE.Group();
    const [min, max] = range || [-2, 2];
    const n = density || 8;
    const step = (max - min) / n;

    const arrowMat = (color) => new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        for (let k = 0; k <= n; k++) {
          const x = min + i * step;
          const y = min + j * step;
          const z = min + k * step;

          let fx, fy, fz;
          try {
            const f = new Function('x', 'y', 'z', `"use strict"; return [${components}];`);
            [fx, fy, fz] = f(x, y, z);
            if (!isFinite(fx) || !isFinite(fy) || !isFinite(fz)) continue;
          } catch {
            continue;
          }

          const dir = new THREE.Vector3(fx, fy, fz);
          const len = dir.length();
          if (len < 0.001) continue;
          dir.normalize();

          const scale = 0.35;
          const arrowLen = Math.min(len * scale, 0.6);

          const t = Math.min(len / 2, 1);
          const color = new THREE.Color(0xD5008F).lerp(new THREE.Color(0x00E5FF), t);

          const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(x, y, z), arrowLen, color.getHex(), 0.15, 0.08);
          this.vectorFieldGroup.add(arrow);
        }
      }
    }

    this.scene.add(this.vectorFieldGroup);
  }

  clearVectorField() {
    if (this.vectorFieldGroup) {
      this.scene.remove(this.vectorFieldGroup);
      this.vectorFieldGroup.traverse(c => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      });
      this.vectorFieldGroup = null;
    }
  }

  // ── Parametric Curve ────────────────────────────────────────────────────

  createParametricCurve(paramFn, tRange, color, tubeRadius) {
    if (this.curveGroup) {
      this.scene.remove(this.curveGroup);
      this.curveGroup.traverse(c => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      });
    }

    this.curveGroup = new THREE.Group();
    const [tMin, tMax] = tRange || [0, 2 * Math.PI];
    const steps = 200;
    const pts = [];

    for (let i = 0; i <= steps; i++) {
      const t = tMin + (tMax - tMin) * (i / steps);
      try {
        const fn = new Function('t', `"use strict"; return [${paramFn}];`);
        const [x, y, z] = fn(t);
        pts.push(new THREE.Vector3(x, y, z));
      } catch {
        continue;
      }
    }

    if (pts.length < 4) return;

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 128, tubeRadius || 0.04, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: color || 0xB200FF,
      emissive: color || 0xB200FF,
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.2,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    this.curveGroup.add(tube);

    this.scene.add(this.curveGroup);
  }

  clearParametricCurve() {
    if (this.curveGroup) {
      this.scene.remove(this.curveGroup);
      this.curveGroup.traverse(c => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      });
      this.curveGroup = null;
    }
  }

  // ── Lifecycle ───────────────────────────────────────────────────────────

  _startLoop() {
    const loop = () => {
      this.animationId = requestAnimationFrame(loop);

      if (this.params.autoRotate) {
        this.camera.position.x = 8 * Math.sin(Date.now() * 0.0002);
        this.camera.position.z = 8 * Math.cos(Date.now() * 0.0002);
        this.camera.lookAt(0, 0, 0);
        this.controls.update();
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  _onResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    window.removeEventListener('resize', this._resizeHandler);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
    if (this.pointCloudObj) {
      this.pointCloudObj.geometry.dispose();
      this.pointCloudObj.material.dispose();
    }
    this.clearVectorField();
    this.clearParametricCurve();
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
