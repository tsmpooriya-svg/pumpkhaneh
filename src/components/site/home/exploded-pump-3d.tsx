"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { pal } from "@/lib/palette";

import { cn, toFaDigits } from "@/lib/utils";

import { ExplodedPump, type ExplodedPart } from "./exploded-pump";

/**
 * =============================================================================
 *  نمای انفجاری سه‌بعدی — الکتروپمپ خطی KSB Comeo G 2/2
 * =============================================================================
 *  مدل CAD از 3Dfindit (با اجازهٔ صاحب مدل). پوسته، درپوش، واسطه،
 *  موتور، پیچ‌ها و درپوش‌های رزوه‌ای از خود مدل‌اند؛ پروانه، مکانیکال سیل،
 *  بلبرینگ و شفت که داخل پمپ پنهان‌اند و در مدل نیستند، اینجا با هندسهٔ
 *  ساده و جنس مس ساخته می‌شوند تا وقتی پمپ باز می‌شود دیده شوند.
 *
 *  الگو: «Sticky Scroll Reveal» در 21st.dev. بخش چند برابر ارتفاع صفحه است و
 *  صحنه sticky می‌ماند؛ پیشرفت اسکرول (۰ تا ۱) قطعه‌ها را در امتداد محور
 *  عمودی پمپ از هم جدا می‌کند و دوربین آرام دورش می‌چرخد. برچسب‌ها HTML اند
 *  و هر فریم روی جای قطعه در صفحه قرار می‌گیرند.
 *
 *  بدون WebGL همان نمای انفجاری دوبعدی قبلی نمایش داده می‌شود.
 *
 *  لایهٔ حرفه‌ای (ایده‌ها از 21st.dev: «Volumetric Studio»، «Sticky Content
 *  Wrapper» و کامپوننت‌های HUD):
 *    • صحنهٔ استودیو: کف نقشه‌کشی مسی که لبه‌هایش محو می‌شود، سایهٔ تماس که
 *      با باز شدن کش می‌آید، نور پشتی مسی
 *    • پروانه و بلبرینگ بعد از باز شدن آرام می‌چرخند
 *    • اشاره روی هر قطعه آن را مسی روشن می‌کند و برچسبش را برجسته؛ کلیک به
 *      دستهٔ همان قطعه می‌رود. با کشیدن افقی پمپ می‌چرخد (با لختی)
 *    • آخر مسیر لبه‌ها مسی و پررنگ می‌شوند، مثل نقشهٔ فنی
 *    • چهار فصل داستان با نوار پیشرفت و خوانش فنی
 * =============================================================================
 */

const MODEL_URL = "/models/ksb-comeo-g22.3ds";

/** قطعه‌هایی که برچسب و لینک دسته دارند */
const LABELS: { key: PartKey; name: string; slug: string; side: 1 | -1 }[] = [
  { key: "casing", name: "بدنه پمپ", slug: "centrifugal-pumps", side: 1 },
  { key: "impeller", name: "پروانه", slug: "impeller", side: -1 },
  { key: "seal", name: "مکانیکال سیل", slug: "mechanical-seal", side: 1 },
  { key: "lantern", name: "واسطه", slug: "adapter", side: -1 },
  { key: "bearing", name: "بلبرینگ", slug: "bearing", side: 1 },
  { key: "motor", name: "موتور و خازن", slug: "pump-accessories", side: -1 },
];

type PartKey = "studs" | "casing" | "impeller" | "seal" | "cover" | "lantern" | "bearing" | "motor";

/** جابه‌جایی عمودی هر قطعه در حالت کاملاً باز (میلی‌متر، واحد مدل) */
const EXPLODE: Record<PartKey, number> = {
  studs: 300,
  casing: 190,
  impeller: 110,
  seal: 55,
  cover: 10,
  lantern: -45,
  bearing: -95,
  motor: -150,
};

/** چهار فصل داستان اسکرول — آستانهٔ شروع هر فصل روی پیشرفت باز شدن (e) */
const CHAPTERS = [
  { at: 0, title: "مونتاژ کامل", body: "الکتروپمپ خطی KSB، همون‌طور که روی لوله نصب می‌شه." },
  { at: 0.12, title: "جدا شدن بدنه", body: "پیچ‌ها و بدنهٔ پمپ از واسطه فاصله می‌گیرن." },
  { at: 0.45, title: "قطعات داخلی", body: "پروانه، مکانیکال سیل و بلبرینگ؛ قطعه‌هایی که بیشتر از همه عوض می‌شن." },
  { at: 0.8, title: "نقشهٔ کامل", body: "همهٔ قطعه‌ها روی محور؛ روی هر کدوم بزنید تا مدل‌هاش رو ببینید." },
] as const;

/** باز شدن از کجای مسیر اسکرول شروع می‌شود و چه سهمی از انتها برای مکث پایانی می‌ماند */
const EXPLODE_FROM = 0.04;
const HOLD = 0.14;
/** ثابت زمانی میرایی (ثانیه) برای دنبال کردن اسکرول */
const SMOOTH = 0.18;

const easeQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function ExplodedPump3D({ parts }: { parts: ExplodedPart[] }) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const meterRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLOListElement>(null);
  const labelRefs = React.useRef<Partial<Record<PartKey, HTMLLIElement | null>>>({});
  const hudRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();
  const routerRef = React.useRef(router);
  React.useEffect(() => {
    routerRef.current = router;
  }, [router]);
  /** قطعهٔ زیر نشانگر — از سمت برچسب‌ها هم نوشته می‌شود */
  const hoverRef = React.useRef<PartKey | null>(null);
  const labelHoverRef = React.useRef<PartKey | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "fallback">("loading");
  const counts = Object.fromEntries(parts.map((p) => [p.slug, p.count]));

  React.useEffect(() => {
    let disposed = false;
    let teardown = () => {};
    let teardownWait = () => {};

    (async () => {
      if (!hasWebGL()) {
        await Promise.resolve();
        if (!disposed) setStatus("fallback");
        return;
      }

      /*
       * three.js (~۷۰۰KB) و مدل CAD (~۲۶۰KB) بعد از رویداد load صفحه و فقط وقتی
       * بخش به یک صفحه‌نمایش فاصله برسد بار می‌شوند. قبلاً همراه کد اولیه
       * درخواست می‌شدند، پس load صفحه (و پردهٔ بارگذاری که منتظر load است) و
       * عکس‌ها و فونت‌های بالای صفحه پشت این حجم صف می‌کشیدند. تا آن موقع همان
       * نشانگر «در حال بارگذاری» سر جایش است.
       */
      if (document.readyState !== "complete") {
        await new Promise<void>((resolve) => {
          window.addEventListener("load", () => resolve(), { once: true });
          teardownWait = resolve;
        });
        teardownWait = () => {};
        if (disposed) return;
      }
      const target = sectionRef.current;
      if (target && "IntersectionObserver" in window) {
        await new Promise<void>((resolve) => {
          const io = new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) {
                io.disconnect();
                resolve();
              }
            },
            { rootMargin: "100% 0px" },
          );
          io.observe(target);
          teardownWait = () => {
            io.disconnect();
            resolve();
          };
        });
        teardownWait = () => {};
      }
      if (disposed) return;

      const THREE = await import("three");
      const { TDSLoader } = await import("three/examples/jsm/loaders/TDSLoader.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed) return;

      const host = hostRef.current;
      const section = sectionRef.current;
      if (!host || !section) return;

      /* ---------------- renderer, scene, camera ---------------- */
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      // ۱.۵ به‌جای ۲ (تفاوتی دیده نمی‌شود و ~۴۴٪ پیکسل کمتر)؛ سیستم ضعیف ۱
      const lowPerf = document.documentElement.dataset.perf === "low";
      let pixelRatio = Math.min(window.devicePixelRatio, lowPerf ? 1 : 1.5);
      renderer.setPixelRatio(pixelRatio);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.setAttribute("aria-hidden", "true");
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      const key = new THREE.DirectionalLight("#ffd9bf", 2.2);
      key.position.set(300, 500, 400);
      const rim = new THREE.DirectionalLight("#7fb2d6", 1.1);
      rim.position.set(-400, 200, -300);
      // نور پشتی مسی: لبهٔ قطعه‌ها از پشت گرم می‌درخشد (حس استودیو)
      const copperRim = new THREE.DirectionalLight("#e0915e", 1.6);
      copperRim.position.set(120, 260, -520);
      scene.add(key, rim, copperRim, new THREE.AmbientLight("#ffffff", 0.15));

      const camera = new THREE.PerspectiveCamera(28, 1, 1, 5000);

      /* ---------------- materials ---------------- */
      const ownMaterials: InstanceType<typeof THREE.Material>[] = [];
      const steel = new THREE.MeshStandardMaterial({ color: "#b9bcc2", metalness: 0.95, roughness: 0.22 });
      const copper = new THREE.MeshStandardMaterial({ color: "#b8693a", metalness: 1, roughness: 0.38 });
      const carbon = new THREE.MeshStandardMaterial({ color: "#151517", metalness: 0.2, roughness: 0.6 });
      const edgeMat = new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.1 });
      // هر گروه داخلی جنس خودش را دارد تا روشن شدن یک قطعه به بقیه سرایت نکند
      const own = <M extends InstanceType<typeof THREE.Material>>(m: M) => {
        const c = m.clone() as M;
        ownMaterials.push(c);
        return c;
      };

      /* ---------------- load the CAD model ---------------- */
      const loaded = await new TDSLoader().loadAsync(MODEL_URL).catch(() => null);
      if (disposed) return;
      if (!loaded) {
        setStatus("fallback");
        renderer.dispose();
        host.innerHTML = "";
        return;
      }

      const root = new THREE.Group();
      scene.add(root);
      const groups = {} as Record<PartKey, InstanceType<typeof THREE.Group>>;
      (Object.keys(EXPLODE) as PartKey[]).forEach((k) => {
        groups[k] = new THREE.Group();
        root.add(groups[k]);
      });

      const pick = (name: string): PartKey | null => {
        if (name.startsWith("Pump casi") || name.startsWith("ScrewedPl")) return "casing";
        if (name.startsWith("Stud")) return "studs";
        if (name.startsWith("Comeo cov")) return "cover";
        if (name.startsWith("Drive lan")) return "lantern";
        if (name.startsWith("Comeo_mot")) return "motor";
        return null;
      };

      const meshes: InstanceType<typeof THREE.Mesh>[] = [];
      loaded.traverse((o) => {
        if ((o as InstanceType<typeof THREE.Mesh>).isMesh) meshes.push(o as InstanceType<typeof THREE.Mesh>);
      });
      for (const mesh of meshes) {
        const k = pick(mesh.name);
        if (!k) continue;
        mesh.updateWorldMatrix(true, false);
        const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        geo.computeVertexNormals();
        // رنگ‌های اصلی خود مدل (آبی KSB موتور، مشکی بدنه، طوسی درپوش…) با
        // جنس فیزیکی رنگ‌کوره‌ای؛ موتور چند جنس دارد و آرایه حفظ می‌شود
        const src = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const mats = src.map((m) => {
          const color = (m as InstanceType<typeof THREE.MeshPhongMaterial>).color?.clone() ?? new THREE.Color("#888888");
          const bright = color.getHSL({ h: 0, s: 0, l: 0 }).l;
          const isSteel = k === "studs";
          const made = new THREE.MeshStandardMaterial({
            color: bright < 0.02 ? new THREE.Color("#141416") : color,
            metalness: isSteel ? 0.9 : 0.25,
            roughness: isSteel ? 0.25 : 0.42,
            envMapIntensity: 1.1,
          });
          ownMaterials.push(made);
          return made;
        });
        const m = new THREE.Mesh(geo, mats.length === 1 ? mats[0] : mats);
        groups[k].add(m);
        // لبهٔ خیلی کم‌رنگ تا قطعه‌های مشکی روی زمینهٔ تیره گم نشوند
        if (k !== "studs") {
          groups[k].add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 35), edgeMat));
        }
      }

      // محور پمپ در مختصات خود مدل
      const fullBox = new THREE.Box3().setFromObject(root);
      const center = fullBox.getCenter(new THREE.Vector3());
      const axisX = center.x;
      const axisZ = center.z;

      /* ---------------- hidden internals, built here ---------------- */
      const at = (g: InstanceType<typeof THREE.Group>, y: number) => {
        g.position.set(axisX, y, axisZ);
        return g;
      };

      // پروانه: صفحهٔ پشتی، توپی، هفت پره و حلقهٔ جلو
      const impeller = new THREE.Group();
      const copperI = own(copper);
      impeller.add(new THREE.Mesh(new THREE.CylinderGeometry(50, 50, 3, 64), copperI));
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 18, 32), copperI);
      hub.position.y = 8;
      impeller.add(hub);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(Math.cos(a) * 13, 6, Math.sin(a) * 13),
          new THREE.Vector3(Math.cos(a + 0.45) * 34, 6, Math.sin(a + 0.45) * 34),
          new THREE.Vector3(Math.cos(a + 1.1) * 48, 6, Math.sin(a + 1.1) * 48),
        );
        impeller.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 1.8, 8), copperI));
      }
      const shroud = new THREE.Mesh(new THREE.TorusGeometry(48, 1.6, 10, 80), copperI);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.y = 11;
      impeller.add(shroud);
      groups.impeller.add(at(impeller, -16));

      // مکانیکال سیل: حلقهٔ ثابت، حلقهٔ گردان کربنی و فنر
      const seal = new THREE.Group();
      const ring = (r: number, tube: number, y: number, mat: InstanceType<typeof THREE.Material>) => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 16, 48), mat);
        t.rotation.x = Math.PI / 2;
        t.position.y = y;
        seal.add(t);
      };
      const steelS = own(steel);
      const carbonS = own(carbon);
      const copperS = own(copper);
      ring(15, 3.4, 0, steelS);
      ring(13.5, 2.6, 7, carbonS);
      for (let i = 0; i < 4; i += 1) ring(12, 1, 12 + i * 3, copperS);
      groups.seal.add(at(seal, -46));

      // بلبرینگ: رینگ بیرونی و درونی و ساچمه‌ها
      const bearing = new THREE.Group();
      const steelB = own(steel);
      const copperB = own(copper);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(22, 4.5, 16, 56), steelB);
      outer.rotation.x = Math.PI / 2;
      const inner = new THREE.Mesh(new THREE.TorusGeometry(12, 3.2, 16, 48), steelB);
      inner.rotation.x = Math.PI / 2;
      bearing.add(outer, inner);
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14), copperB);
        ball.position.set(Math.cos(a) * 17, 0, Math.sin(a) * 17);
        bearing.add(ball);
      }
      groups.bearing.add(at(bearing, -100));

      // شفت موتور — همراه موتور جابه‌جا می‌شود
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 120, 24), own(steel));
      groups.motor.add(at(new THREE.Group().add(shaft), -60));

      /*
       * پمپ دراز کشیده است: محور عمودی مدل (y) با چرخش ۹۰ درجه حول Z افقی
       * می‌شود، موتور سمت چپ و بدنهٔ پمپ سمت راست. همه‌چیز داخل یک «spinner»
       * است که آرام حول همین محور می‌چرخد. اعداد جابه‌جایی و برچسب‌ها همچنان
       * در مختصات خود مدل‌اند.
       */
      scene.remove(root);
      const spinner = new THREE.Group();
      spinner.add(root);
      scene.add(spinner);
      root.rotation.z = -Math.PI / 2;
      root.updateMatrixWorld(true);
      const worldBox = new THREE.Box3().setFromObject(root);
      const worldCenter = worldBox.getCenter(new THREE.Vector3());
      root.position.set(-worldCenter.x, -worldCenter.y, -worldCenter.z);

      /* ---------------- stage: blueprint floor + contact shadow ---------------- */
      const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d")!;
        draw(g);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      // کف: شبکهٔ مسی نقشه‌کشی که از وسط به لبه‌ها محو می‌شود
      const gridTex = canvasTex(1024, 640, (g) => {
        const step = 32;
        for (let x = 0; x <= 1024; x += step) {
          g.strokeStyle = x % (step * 4) === 0 ? pal("rgba(224,145,94,0.55)", "rgba(95,159,245,0.5)") : pal("rgba(224,145,94,0.22)", "rgba(95,159,245,0.2)");
          g.lineWidth = x % (step * 4) === 0 ? 1.4 : 0.8;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, 640);
          g.stroke();
        }
        for (let y = 0; y <= 640; y += step) {
          g.strokeStyle = y % (step * 4) === 0 ? pal("rgba(224,145,94,0.55)", "rgba(95,159,245,0.5)") : pal("rgba(224,145,94,0.22)", "rgba(95,159,245,0.2)");
          g.lineWidth = y % (step * 4) === 0 ? 1.4 : 0.8;
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(1024, y);
          g.stroke();
        }
        g.globalCompositeOperation = "destination-in";
        const fade = g.createRadialGradient(512, 320, 40, 512, 320, 470);
        fade.addColorStop(0, "rgba(0,0,0,1)");
        fade.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = fade;
        g.fillRect(0, 0, 1024, 640);
      });
      const floorMat = new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, opacity: 0.55, depthWrite: false });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1000), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -132;
      scene.add(floor);
      // سایهٔ تماس: بیضی تیرهٔ نرم زیر پمپ که با باز شدن کش می‌آید
      const shadowTex = canvasTex(256, 128, (g) => {
        const r = g.createRadialGradient(128, 64, 4, 128, 64, 64);
        r.addColorStop(0, "rgba(0,0,0,0.75)");
        r.addColorStop(1, "rgba(0,0,0,0)");
        g.setTransform(1, 0, 0, 0.5, 0, 32);
        g.fillStyle = r;
        g.fillRect(0, 0, 256, 256);
      });
      const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
      contact.rotation.x = -Math.PI / 2;
      contact.position.y = -130;
      scene.add(contact);

      /* ---------------- highlight on hover ---------------- */
      const groupOf = new Map<object, PartKey>();
      const groupMats = {} as Record<PartKey, InstanceType<typeof THREE.MeshStandardMaterial>[]>;
      (Object.keys(groups) as PartKey[]).forEach((k) => {
        groupMats[k] = [];
        groups[k].traverse((o) => {
          groupOf.set(o, k);
          const mesh = o as InstanceType<typeof THREE.Mesh>;
          if (!mesh.isMesh) return;
          for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
            const std = m as InstanceType<typeof THREE.MeshStandardMaterial>;
            if (std.isMeshStandardMaterial && !groupMats[k].includes(std)) groupMats[k].push(std);
          }
        });
      });
      const glow = new THREE.Color("#e0915e");
      let lit: PartKey | null = null;
      const setLit = (k: PartKey | null) => {
        if (k === lit) return;
        lit = k;
        (Object.keys(groupMats) as PartKey[]).forEach((g) => {
          for (const m of groupMats[g]) {
            m.emissive.copy(glow);
            m.emissiveIntensity = g === k ? 0.28 : 0;
          }
        });
        for (const label of LABELS) {
          labelRefs.current[label.key]?.toggleAttribute("data-active", label.key === k);
        }
        host.style.cursor = k && LABELS.some((l) => l.key === k) ? "pointer" : drag ? "grabbing" : "grab";
      };

      /* ---------------- pointer: hover pick + drag to rotate ---------------- */
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      let userYaw = 0;
      let yawVel = 0;
      let drag: { x: number; moved: boolean } | null = null;
      const pickAt = (cx: number, cy: number): PartKey | null => {
        const r = host.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObject(root, true).find((h) => (h.object as InstanceType<typeof THREE.Mesh>).isMesh);
        return hit ? (groupOf.get(hit.object) ?? null) : null;
      };
      const onDown = (ev: PointerEvent) => {
        drag = { x: ev.clientX, moved: false };
        yawVel = 0;
      };
      const onMove = (ev: PointerEvent) => {
        if (drag) {
          const dx = ev.clientX - drag.x;
          if (Math.abs(dx) > 3) drag.moved = true;
          drag.x = ev.clientX;
          yawVel = dx * 0.006;
          userYaw = Math.max(-1.1, Math.min(1.1, userYaw + yawVel));
          host.style.cursor = "grabbing";
          return;
        }
        if (ev.pointerType === "mouse") hoverRef.current = pickAt(ev.clientX, ev.clientY);
      };
      const onUp = (ev: PointerEvent) => {
        const wasClick = drag && !drag.moved;
        drag = null;
        if (wasClick) {
          const k = pickAt(ev.clientX, ev.clientY);
          const label = LABELS.find((l) => l.key === k);
          if (label) routerRef.current.push(`/products?category=${label.slug}`);
        }
      };
      const onLeave = () => {
        hoverRef.current = null;
        drag = null;
      };
      host.addEventListener("pointerdown", onDown);
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerup", onUp);
      host.addEventListener("pointerleave", onLeave);
      host.style.cursor = "grab";

      /* ---------------- scroll-driven pose ---------------- */
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let e = reduce ? 1 : 0;
      // مکث پایانی (۰ تا ۱): بعد از ۱۰۰٪ دوربین آرام می‌چرخد و عقب می‌رود تا رها شدن بخش نرم باشد
      let hold = 0;
      let visible = true;
      let raf = 0;
      const t0 = performance.now();
      const v = new THREE.Vector3();
      const white = new THREE.Color("#ffffff");

      const anchors: Record<PartKey, number> = {
        studs: 70,
        casing: 10,
        impeller: -16,
        seal: -40,
        cover: -48,
        lantern: -62,
        bearing: -100,
        motor: -190,
      };
      const radius: Record<PartKey, number> = {
        studs: 80,
        casing: 90,
        impeller: 52,
        seal: 18,
        cover: 76,
        lantern: 88,
        bearing: 26,
        motor: 80,
      };

      let wide = false;
      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        /*
         * صفحهٔ پهن: ستون فصل‌ها سمت راست صحنه است، پس قاب دوربین کمی جابه‌جا
         * می‌شود تا پمپ در ۷۴٪ چپ بنشیند و زیر متن نرود. برچسب‌ها و خط
         * اندازه با همین دوربین تصویر می‌شوند و جای درستشان می‌مانند.
         */
        wide = w >= 900;
        if (wide) camera.setViewOffset(w, h, w * 0.1, 0, w, h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      let last = performance.now();
      /*
        اگر سیستم کم آورد (میانگین فریم بیش از ~۲۸ میلی‌ثانیه در ۴۵ فریم)، رزولوشن
        صحنه یک پله پایین می‌آید تا حداقل ۱؛ شکل و حرکت همان می‌ماند.
      */
      let slowSum = 0;
      let slowCount = 0;
      const adapt = (ms: number) => {
        if (pixelRatio <= 1 || ms > 200) return;
        slowSum += ms;
        if (++slowCount < 45) return;
        if (slowSum / slowCount > 28) {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          renderer.setPixelRatio(pixelRatio);
          resize();
        }
        slowSum = 0;
        slowCount = 0;
      };

      const frame = (now: number) => {
        raf = 0;
        adapt(now - last);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!reduce) {
          const r = section.getBoundingClientRect();
          const span = r.height - window.innerHeight;
          const raw = span > 0 ? -r.top / span : 1;
          // باز شدن روی بیشتر مسیر چسبان پخش می‌شود و درست قبل از «مکث پایانی» به ۱۰۰٪ می‌رسد.
          // در مکث، پمپ باز‌شده آرام می‌چرخد و دوربین کمی عقب می‌رود؛ وقتی بخش رها می‌شود
          // حرکت خودش آهسته ایستاده، پس پرش یا اسکرول خالی حس نمی‌شود.
          const t = (raw - EXPLODE_FROM) / (1 - EXPLODE_FROM - HOLD);
          // باز شدن مستقیم به اسکرول وصل است تا کاربر حس کند خودش پمپ را باز می‌کند
          e = easeQuad(Math.min(1, Math.max(0, t)));
          const h = Math.min(1, Math.max(0, (raw - (1 - HOLD)) / HOLD));
          const holdTarget = h * h * (3 - 2 * h);
          // فقط چرخش دوربینِ مکث پایانی با میرایی دنبال اسکرول می‌رود، تا تیک‌های
          // چرخ ماوس بین زاویه‌ها پرش نسازند
          hold += (holdTarget - hold) * (1 - Math.exp(-dt / SMOOTH));
        }
        meterRef.current?.style.setProperty("--e", e.toFixed(4));
        // برچسب‌ها فقط وقتی پمپ باز شده دیده و قابل کلیک‌اند
        if (listRef.current) {
          const o = Math.min(1, Math.max(0, (e - 0.45) * 3));
          listRef.current.style.opacity = o.toFixed(3);
          listRef.current.style.visibility = o < 0.05 ? "hidden" : "visible";
        }

        (Object.keys(EXPLODE) as PartKey[]).forEach((k) => {
          groups[k].position.y = EXPLODE[k] * e;
        });
        // پروانه و بلبرینگ بعد از باز شدن روی محور خودشان می‌چرخند
        if (!reduce) {
          impeller.rotation.y += dt * 2.4 * Math.min(1, Math.max(0, (e - 0.3) * 2));
          bearing.rotation.y -= dt * 1.2 * Math.min(1, Math.max(0, (e - 0.3) * 2));
        }
        // آخر مسیر: لبه‌ها مسی و پررنگ، مثل نقشهٔ فنی
        const bp = Math.min(1, Math.max(0, (e - 0.78) / 0.2));
        edgeMat.color.lerpColors(white, glow, bp);
        edgeMat.opacity = 0.1 + bp * 0.32 + hold * 0.14;
        // لختی چرخاندن با دست
        if (!drag && Math.abs(yawVel) > 0.0001) {
          userYaw = Math.max(-1.1, Math.min(1.1, userYaw + yawVel));
          yawVel *= 0.92;
        }
        setLit(labelHoverRef.current ?? hoverRef.current);
        root.updateMatrixWorld(true);

        // دوربین: ارتفاع کل صحنه با باز شدن بیشتر می‌شود و دوربین عقب می‌رود
        // طول صحنه در امتداد محور (مختصات مدل) که حالا افقی است
        const top = 66 + EXPLODE.studs * e + 40;
        const bottom = -306 + EXPLODE.motor * e;
        const midX = (top + bottom) / 2 + root.position.x;
        const length = top - bottom;
        const vfov = (camera.fov * Math.PI) / 180;
        const fitW = length / (2 * Math.tan(vfov / 2) * camera.aspect * (wide ? 0.7 : 0.92));
        // ۳۸۰ و نه ۳۰۰: در حالت جمع، پمپ با ارتفاع صحنه اندازه می‌شود و نباید زیر ستون فصل‌ها برود
        const fitH = 380 / (2 * Math.tan(vfov / 2));
        const dist = Math.max(fitW, fitH) * (1.06 + hold * 0.05);
        // پمپ آرام حول محور خودش می‌چرخد؛ دوربین کمی از بالا و جلو نگاه می‌کند
        spinner.rotation.x = reduce ? 0.35 : Math.sin(((now - t0) / 1000) * 0.25) * 0.35 + e * 0.6;
        const yaw = -0.32 + e * 0.22 + hold * 0.24 + userYaw;
        const pitch = 0.28 - e * 0.08 + hold * 0.05;
        camera.position.set(
          midX + Math.sin(yaw) * Math.cos(pitch) * dist,
          Math.sin(pitch) * dist,
          Math.cos(yaw) * Math.cos(pitch) * dist,
        );
        camera.lookAt(midX, 0, 0);

        // کف و سایه همراه مرکز صحنه، سایه با طول پمپ کش می‌آید و کم‌رنگ‌تر می‌شود
        floor.position.x = midX;
        contact.position.x = midX;
        contact.scale.set(length * 1.1, 190, 1);
        shadowMat.opacity = 0.9 - e * 0.35;
        // در مکث پایانی کف کم‌رنگ می‌شود تا صحنه نرم در بخش بعدی حل شود
        floorMat.opacity = 0.55 - hold * 0.3;

        renderer.render(scene, camera);

        // فصل‌ها و خوانش فنی
        const hud = hudRef.current;
        if (hud) {
          let ch = 0;
          CHAPTERS.forEach((c, i) => {
            if (e >= c.at) ch = i;
          });
          if (hud.dataset.chapter !== String(ch)) hud.dataset.chapter = String(ch);
          hud.style.setProperty("--e", e.toFixed(4));
          const pct = hud.querySelector<HTMLElement>("[data-pct]");
          if (pct) pct.textContent = toFaDigits(String(Math.round(e * 100)).padStart(3, "0"));
        }

        // برچسب‌ها
        const w = host.clientWidth;
        const h = host.clientHeight;
        const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        for (const label of LABELS) {
          const el = labelRefs.current[label.key];
          if (!el) continue;
          // نقطهٔ قطعه روی محور، سپس یکی در میان بالا و پایین آن
          v.set(axisX, anchors[label.key] + EXPLODE[label.key] * e, axisZ);
          root.localToWorld(v);
          v.y = 0;
          v.z = 0;
          v.addScaledVector(up, (radius[label.key] + 18) * label.side);
          v.project(camera);
          el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
        }

        if (visible) raf = requestAnimationFrame(frame);
      };

      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry?.isIntersecting ?? true;
          if (visible && !raf) raf = requestAnimationFrame(frame);
        },
        { rootMargin: "200px" },
      );
      io.observe(section);
      raf = requestAnimationFrame(frame);
      setStatus("ready");

      teardown = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        host.removeEventListener("pointerdown", onDown);
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerup", onUp);
        host.removeEventListener("pointerleave", onLeave);
        gridTex.dispose();
        shadowTex.dispose();
        floorMat.dispose();
        shadowMat.dispose();
        scene.traverse((o) => {
          const m = o as InstanceType<typeof THREE.Mesh>;
          m.geometry?.dispose?.();
        });
        [...ownMaterials, steel, copper, carbon, edgeMat].forEach((m) => m.dispose());
        envTex.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      teardownWait();
      teardown();
    };
  }, []);

  if (status === "fallback") return <ExplodedPump parts={parts} />;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="exploded3d-title"
      className="relative motion-safe:h-[180vh] sm:motion-safe:h-[290vh]"
    >
      <div className="flex flex-col overflow-hidden pb-6 pt-8 motion-safe:pt-[calc(var(--header-h)+1rem)] motion-safe:sticky motion-safe:top-0 motion-safe:h-svh sm:pb-10">
        <div className="shell flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-3">مدل سه‌بعدی پمپ</p>
              <h2 id="exploded3d-title" className="font-display text-section font-bold">
                قطعه‌های داخلی الکتروپمپ
              </h2>
              <p className="mt-2 max-w-[52ch] text-[var(--fg-muted)]">
                صفحه رو پایین ببرید تا پمپ باز بشه. روی هر برچسب بزنید تا مدل‌های اون قطعه رو ببینید.
              </p>
            </div>
            <div ref={meterRef} dir="ltr" className="hidden font-mono text-label tracking-[0.2em] text-[var(--fg-subtle)] sm:block">
              ASSEMBLY <span className="exploded-meter" aria-hidden /> EXPLODED
            </div>
          </div>

          {/*
            صحنه — تمام‌عرض صفحه، نه فقط ستون محتوا؛ قبلاً موتور به لبهٔ ستون
            می‌خورد و بریده می‌شد. فصل‌ها و خوانش‌ها با --hud-pad در همان ستون
            محتوا می‌مانند.
          */}
          {/* لبهٔ پایین صحنه (کف شبکه‌ای) نرم در پس‌زمینه محو می‌شود؛ قبلاً با یک خط تیز به بخش بعد می‌رسید */}
          <div className="relative mx-[calc(50%-50vw)] mt-2 min-h-0 flex-1">
            {/* pan-y: روی گوشی کشیدن عمودی صفحه را اسکرول می‌کند، کشیدن افقی پمپ را می‌چرخاند */}
            <div ref={hostRef} className="absolute inset-0 touch-pan-y select-none [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]" />

            {/* فصل‌ها و خوانش فنی (HUD) */}
            <div
              ref={hudRef}
              data-chapter="0"
              className={cn("exploded3d-hud pointer-events-none absolute inset-0", status !== "ready" && "invisible")}
            >
              <ol className="exploded3d-chapters">
                {CHAPTERS.map((c, i) => (
                  <li key={c.title} data-i={i}>
                    <span className="font-mono">{toFaDigits(String(i + 1).padStart(2, "0"))}</span>
                    <span className="exploded3d-ch-title">{c.title}</span>
                    <span className="exploded3d-ch-body">{c.body}</span>
                  </li>
                ))}
              </ol>
              <dl dir="ltr" className="exploded3d-readout">
                <div>
                  <dt>مدل</dt>
                  <dd>KSB COMEO G 2/2</dd>
                </div>
                <div>
                  <dt>باز شدن</dt>
                  <dd>
                    <span data-pct>۰۰۰</span>٪
                  </dd>
                </div>
                <div>
                  <dt>قطعه</dt>
                  <dd>{toFaDigits(String(Object.keys(EXPLODE).length).padStart(2, "0"))}</dd>
                </div>
                <div className="hidden lg:block">
                  <dt>چرخاندن</dt>
                  <dd>با کشیدن ⟷</dd>
                </div>
              </dl>
            </div>

            {status === "loading" && (
              <div className="absolute inset-0 grid place-items-center">
                <span className="flex items-center gap-3 font-mono text-micro text-[var(--fg-subtle)]">
                  <span className="anim-spin size-4 rounded-full border-2 border-[var(--brand)] border-t-transparent" aria-hidden />
                  در حال بارگذاری مدل سه‌بعدی…
                </span>
              </div>
            )}

            <ol ref={listRef} className={cn("pointer-events-none absolute inset-0", status !== "ready" && "invisible")}>
              {LABELS.map((label, i) => (
                <li
                  key={label.key}
                  ref={(el) => {
                    labelRefs.current[label.key] = el;
                  }}
                  className="exploded3d-label absolute left-0 top-0"
                  data-key={label.key}
                  data-side={label.side === 1 ? "up" : "down"}
                  onPointerEnter={() => (labelHoverRef.current = label.key)}
                  onPointerLeave={() => (labelHoverRef.current = null)}
                >
                  <span className="exploded3d-dot" aria-hidden />
                  <Link
                    href={`/products?category=${label.slug}`}
                    className="exploded3d-card liquid-glass-sm pointer-events-auto flex items-center gap-2 whitespace-nowrap rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2"
                  >
                    <span className="font-mono text-label text-[var(--brand-text)]">
                      {toFaDigits(String(i + 1).padStart(2, "0"))}
                    </span>
                    <span className="text-micro font-medium sm:text-sm">{label.name}</span>
                    <span className="hidden font-mono text-label text-[var(--fg-subtle)] sm:inline">
                      {toFaDigits(counts[label.slug] ?? 0)} کالا
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>

        </div>
      </div>
    </section>
  );
}
