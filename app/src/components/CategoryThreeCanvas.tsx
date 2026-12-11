import { useEffect, useRef } from "react";
import * as THREE from "three";

interface CategoryThreeCanvasProps {
  category: string;
}

export function getCategoryTheme(category: string) {
  const c = String(category || "").toLowerCase();
  if (c.includes("sweet") || c.includes("bakery")) {
    return {
      key: "sweet",
      label: "3D Glass Mithai Showcase",
      bgGradient: "from-[#3b190f] via-[#6b2d14] to-[#9b4f18]",
      accentBadge: "bg-amber-400/20 text-amber-200 border-amber-300/30",
      buttonClass: "bg-amber-500 hover:bg-amber-600 text-stone-950",
    };
  }
  if (c.includes("xerox") || c.includes("print")) {
    return {
      key: "xerox",
      label: "3D Paper, CMYK & Printer",
      bgGradient: "from-[#0f172a] via-[#1e293b] to-[#0f3448]",
      accentBadge: "bg-cyan-400/20 text-cyan-200 border-cyan-300/30",
      buttonClass: "bg-cyan-500 hover:bg-cyan-600 text-slate-950",
    };
  }
  if (c.includes("cafe") || c.includes("restaurant")) {
    return {
      key: "cafe",
      label: "3D Coffee & Sourdough Backdrop",
      bgGradient: "from-[#231712] via-[#3d281e] to-[#583726]",
      accentBadge: "bg-orange-300/20 text-orange-200 border-orange-200/30",
      buttonClass: "bg-[#c65933] hover:bg-[#a84624] text-white",
    };
  }
  if (c.includes("clinic") || c.includes("diagnostic")) {
    return {
      key: "clinic",
      label: "3D Calm Clinical Geometry",
      bgGradient: "from-[#0d2d2a] via-[#14453f] to-[#1a5850]",
      accentBadge: "bg-teal-300/20 text-teal-100 border-teal-200/30",
      buttonClass: "bg-teal-600 hover:bg-teal-700 text-white",
    };
  }
  if (c.includes("salon") || c.includes("spa")) {
    return {
      key: "salon",
      label: "3D Botanical & Pearl Studio",
      bgGradient: "from-[#2f1a24] via-[#4a2636] to-[#633246]",
      accentBadge: "bg-rose-300/20 text-rose-100 border-rose-200/30",
      buttonClass: "bg-rose-500 hover:bg-rose-600 text-white",
    };
  }
  return {
    key: "general",
    label: "3D Studio Accent",
    bgGradient: "from-[#1c1917] via-[#2c2521] to-[#3f332c]",
    accentBadge: "bg-stone-300/20 text-stone-100 border-stone-200/30",
    buttonClass: "bg-[#b8502c] hover:bg-[#9b3f20] text-white",
  };
}

export function CategoryThreeCanvas({ category }: CategoryThreeCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const theme = getCategoryTheme(category);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 600, container.clientHeight || 420);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 600) / (container.clientHeight || 420),
      0.1,
      100
    );
    camera.position.set(0, 0.4, 7.2);

    const ambient = new THREE.AmbientLight(0xffffff, 1.15);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.0);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xffb86b, 1.8, 18);
    rimLight.position.set(-4, 2, 4);
    scene.add(rimLight);

    const stage = new THREE.Group();
    stage.position.set(1.6, -0.15, 0);
    scene.add(stage);

    const animatedItems: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number; spin?: number }[] = [];

    if (theme.key === "sweet") {
      // Big transparent glass display box/counter with Indian sweets inside
      const glassGeo = new THREE.BoxGeometry(3.3, 2.1, 2.0);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
      });
      const glassBox = new THREE.Mesh(glassGeo, glassMat);
      stage.add(glassBox);

      const edges = new THREE.EdgesGeometry(glassGeo);
      const frame = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0xf7d07a, transparent: true, opacity: 0.85 })
      );
      stage.add(frame);

      // Two display trays inside the transparent glass box
      const trayMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, metalness: 0.55, roughness: 0.3 });
      [-0.55, 0.22].forEach((trayY) => {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.07, 1.6), trayMat);
        tray.position.y = trayY;
        stage.add(tray);
      });

      // Sweets: golden laddoos & saffron/pistachio barfi pieces
      const laddooMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
      const barfiMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.35 });
      const pistaMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.45 });

      for (let i = -2; i <= 2; i++) {
        const laddoo = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 18), laddooMat);
        laddoo.position.set(i * 0.48, -0.35, 0.35);
        stage.add(laddoo);

        const laddooBack = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 18), laddooMat);
        laddooBack.position.set(i * 0.48, -0.35, -0.25);
        stage.add(laddooBack);

        const barfi = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.16, 0.32),
          i % 2 === 0 ? barfiMat : pistaMat
        );
        barfi.rotation.y = Math.PI / 4;
        barfi.position.set(i * 0.48, 0.36, 0.12);
        stage.add(barfi);
      }

      animatedItems.push({ mesh: stage, baseY: -0.15, speed: 0.8, phase: 0, spin: 0.18 });
    } else if (theme.key === "xerox") {
      // Stylized 3D Printing Machine
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
      const printerGroup = new THREE.Group();

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 1.5), bodyMat);
      printerGroup.add(base);

      const topScanner = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 1.4), darkMat);
      topScanner.position.y = 0.52;
      printerGroup.add(topScanner);

      const paperTray = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.9), bodyMat);
      paperTray.position.set(0, -0.25, 1.0);
      paperTray.rotation.x = 0.15;
      printerGroup.add(paperTray);

      const outSheet = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.02, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      outSheet.position.set(0, -0.18, 0.98);
      outSheet.rotation.x = 0.15;
      printerGroup.add(outSheet);
      stage.add(printerGroup);

      // CMYK toner cylinders
      const cmykColors = [0x00aeef, 0xec008c, 0xfacc15, 0x0f172a];
      cmykColors.forEach((col, i) => {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.65, 24),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.2 })
        );
        cyl.position.set(-1.35 + i * 0.88, 1.25, -0.35);
        cyl.rotation.z = Math.PI / 6;
        stage.add(cyl);
        animatedItems.push({ mesh: cyl, baseY: 1.25, speed: 1.4, phase: i * 0.8, spin: 0.6 });
      });

      // Floating crisp paper sheets
      for (let i = 0; i < 4; i++) {
        const sheet = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.02, 1.2),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
        );
        sheet.position.set(-1.6 + i * 1.1, -0.9 + (i % 2) * 0.3, 0.8 - i * 0.2);
        sheet.rotation.set(0.35, 0.3 * i, 0.2);
        stage.add(sheet);
        animatedItems.push({ mesh: sheet, baseY: sheet.position.y, speed: 1.1, phase: i * 1.1, spin: 0.25 });
      }
      animatedItems.push({ mesh: printerGroup, baseY: 0, speed: 0.7, phase: 0, spin: 0.12 });
    } else if (theme.key === "cafe") {
      // Stylized 3D coffee cup + saucer
      const cupGroup = new THREE.Group();
      const cupMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ef, roughness: 0.3 });
      const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.2 });

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.45, 0.9, 28), cupMat);
      cupGroup.add(cup);
      const crema = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 28), coffeeMat);
      crema.position.y = 0.44;
      cupGroup.add(crema);
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.68, 0.09, 28), cupMat);
      saucer.position.y = -0.48;
      cupGroup.add(saucer);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 12, 24), cupMat);
      handle.position.set(0.6, 0.05, 0);
      cupGroup.add(handle);
      cupGroup.position.set(-0.2, -0.25, 0.2);
      stage.add(cupGroup);
      animatedItems.push({ mesh: cupGroup, baseY: -0.25, speed: 0.9, phase: 0, spin: 0.22 });

      // Artisan 3D sourdough bread loaf + croissant ring
      const breadMat = new THREE.MeshStandardMaterial({ color: 0xc97b36, roughness: 0.75 });
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18), breadMat);
      loaf.scale.set(1.35, 0.68, 0.9);
      loaf.position.set(1.15, -0.45, -0.35);
      stage.add(loaf);
      animatedItems.push({ mesh: loaf, baseY: -0.45, speed: 0.85, phase: 1.2, spin: 0.16 });

      // Floating 3D roasted coffee beans
      const beanMat = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.45 });
      for (let i = 0; i < 8; i++) {
        const bean = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), beanMat);
        bean.scale.set(1.45, 0.85, 0.95);
        bean.position.set(-1.5 + (i % 4) * 1.0, 0.75 + Math.floor(i / 4) * 0.65, (i % 3) * 0.45 - 0.3);
        bean.rotation.set(i * 0.6, i * 0.9, i * 0.3);
        stage.add(bean);
        animatedItems.push({ mesh: bean, baseY: bean.position.y, speed: 1.25, phase: i * 0.7, spin: 0.5 });
      }
    } else if (theme.key === "clinic") {
      const mat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.25, metalness: 0.15 });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 16, 48), mat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 16, 48), mat);
      ring2.rotation.x = Math.PI / 3;
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 0.22), mat);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.22), mat);
      stage.add(ring1, ring2, vBar, hBar);
      animatedItems.push({ mesh: stage, baseY: -0.15, speed: 0.75, phase: 0, spin: 0.2 });
    } else if (theme.key === "salon") {
      const pearlMat = new THREE.MeshPhysicalMaterial({
        color: 0xfda4af,
        roughness: 0.18,
        metalness: 0.1,
        clearcoat: 0.9,
      });
      for (let i = 0; i < 6; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.28 + (i % 3) * 0.12, 24, 24), pearlMat);
        s.position.set(Math.cos(i) * 1.25, Math.sin(i * 1.3) * 0.75, (i % 2) * 0.5 - 0.2);
        stage.add(s);
        animatedItems.push({ mesh: s, baseY: s.position.y, speed: 1.0, phase: i * 0.9, spin: 0.25 });
      }
    } else {
      const prismMat = new THREE.MeshStandardMaterial({ color: 0xf3b59c, roughness: 0.3, metalness: 0.2 });
      for (let i = 0; i < 4; i++) {
        const box = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), prismMat);
        box.position.set(-1.1 + i * 0.75, (i % 2) * 0.7 - 0.3, (i % 2) * 0.4);
        stage.add(box);
        animatedItems.push({ mesh: box, baseY: box.position.y, speed: 1.1, phase: i, spin: 0.4 });
      }
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.45;
      pointerY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.35;
    };
    window.addEventListener("pointermove", onPointerMove);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    const clock = new THREE.Clock();
    const renderLoop = () => {
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        animatedItems.forEach((item) => {
          item.mesh.position.y = item.baseY + Math.sin(t * item.speed + item.phase) * 0.1;
          if (item.spin) item.mesh.rotation.y += item.spin * 0.012;
        });
        stage.rotation.x += (pointerY - stage.rotation.x) * 0.04;
        stage.rotation.z += (-pointerX * 0.25 - stage.rotation.z) * 0.04;
      }
      renderer.render(scene, camera);
      if (!reducedMotion) {
        frameId = requestAnimationFrame(renderLoop);
      }
    };
    renderLoop();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    };
  }, [theme.key]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-85"
    />
  );
}
