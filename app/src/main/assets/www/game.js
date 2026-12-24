(() => {
  "use strict";

  const translations = window.AcademyTranslations;
  const supportedLanguages = Object.keys(translations);
  const detectedLanguage = (navigator.language || "en").split("-")[0].toLowerCase();
  let currentLanguage = localStorage.getItem("academy.language") ||
    (supportedLanguages.includes(detectedLanguage) ? detectedLanguage : "en");
  const t = (key, values = {}) => ((translations[currentLanguage] || translations.en)[key] || translations.en[key] || key)
    .replace(/\{(\w+)\}/g, (_, name) => values[name] ?? `{${name}}`);
  const carCatalog = window.AcademyCarBuilder;
  let profileName = localStorage.getItem("academy.driverName") || "";
  let selectedCar = localStorage.getItem("academy.starterCar") || "Toyota Corolla";
  let coins = localStorage.getItem("academy.coins") === null ? 500 : Number(localStorage.getItem("academy.coins"));
  let gold = localStorage.getItem("academy.gold") === null ? 120 : Number(localStorage.getItem("academy.gold"));
  let carCondition = Number(localStorage.getItem("academy.condition")) || 100;
  let carPaint = localStorage.getItem("academy.paint") || "";
  const upgrades = ["Engine", "Brake", "Tire", "Fuel", "Comfort", "Durability"];
  const upgradeLevels = JSON.parse(localStorage.getItem("academy.upgrades") || "{}");
  const applyLanguage = (language) => {
    currentLanguage = supportedLanguages.includes(language) ? language : "en";
    localStorage.setItem("academy.language", currentLanguage);
    document.documentElement.lang = currentLanguage;
    document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";
    $("language-select").value = currentLanguage;
    $("language-select").setAttribute("aria-label", t("language"));
    $("room-close").setAttribute("aria-label", t("close"));
    const settingsLanguage = $("settings-language");
    if (settingsLanguage) settingsLanguage.value = currentLanguage;
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.dataset.i18n;
      element.textContent = t(key);
    });
    $("player-name").placeholder = currentLanguage === "ar" ? "سائق المدينة" : t("driverName");
    if (!$("player-name").dataset.customized) $("player-name").value = t("driver");
    $("room-status").textContent = t("roomStatus");
    $("signal-left").setAttribute("aria-label", `${t("left")} ${t("signalOn", { side: "" })}`);
    $("signal-right").setAttribute("aria-label", `${t("right")} ${t("signalOn", { side: "" })}`);
    $("mirror-left").setAttribute("aria-label", `${t("mirror")} ${t("left")}`);
    $("mirror-right").setAttribute("aria-label", `${t("mirror")} ${t("right")}`);
  };
  const savedLanguage = localStorage.getItem("academy.language");
  const languageToUse = savedLanguage || (supportedLanguages.includes(detectedLanguage) ? detectedLanguage : "en");
  const lessonKeys = [
    ["lesson1Title","lesson1Short","lesson1Goal",50,0xb9f16a],
    ["lesson2Title","lesson2Short","lesson2Goal",50,0x70d9d4],
    ["lesson3Title","lesson3Short","lesson3Goal",50,0xf2be61],
    ["lesson4Title","lesson4Short","lesson4Goal",10,0x82a8ff],
    ["lesson5Title","lesson5Short","lesson5Goal",80,0xb896f6]
  ];
  const lessons = lessonKeys.map(([title, short, goal, limit, color]) => ({ title, short, goal, limit, color }));
  const $ = (id) => document.getElementById(id);
  applyLanguage(languageToUse);
  const menu = $("menu");
  const hud = $("hud");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x91b7cb);
  scene.fog = new THREE.Fog(0x91b7cb, 55, 235);
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 350);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  $("game").appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xd9f4ff, 0x526352, 2.2));
  const sun = new THREE.DirectionalLight(0xffefd0, 3.2);
  sun.position.set(-25, 38, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -48; sun.shadow.camera.right = 48;
  sun.shadow.camera.top = 50; sun.shadow.camera.bottom = -50;
  scene.add(sun);

  const mat = (color, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const mats = {
    road: mat(0x343a40), lane: mat(0xe6dca9), sidewalk: mat(0x828d8b),
    grass: mat(0x728b6a), white: mat(0xe4ebeb), red: mat(0xd63d39),
    yellow: mat(0xf0c44e), glass: new THREE.MeshStandardMaterial({ color: 0x213b4b, metalness: .45, roughness: .2 }),
    tire: mat(0x161b20), rim: mat(0xa8b5bb, .25, .8), lamp: new THREE.MeshStandardMaterial({ color: 0xffe7ad, emissive: 0xffd770, emissiveIntensity: 1.4 }),
    brakeLamp: new THREE.MeshStandardMaterial({ color: 0xff352e, emissive: 0xa41010, emissiveIntensity: .9 })
  };
  const box = (parent, x, y, z, w, h, d, material, cast = false) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 340), mats.grass);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.13, -100); ground.receiveShadow = true; scene.add(ground);
  box(scene, 0, -0.04, -100, 13.2, .14, 340, mats.road);
  for (const x of [-8.2, 8.2]) box(scene, x, .04, -100, 3.1, .25, 340, mats.sidewalk);
  for (const x of [-4.38, 4.38]) box(scene, x, .015, -100, .11, .02, 340, mats.white);
  for (const x of [-1.5, 1.5]) {
    for (let z = 12; z > -280; z -= 10) box(scene, x, .02, z, .13, .025, 4.5, mats.lane);
  }
  function startMultiplayerDrive() {
    driving = true;
    cameraMode = "chase"; $("camera-toggle").textContent = "📷";
    activeLesson = -1;
    currentGear = "D"; seatbeltOn = true; speed = 0; steering = 0;
    car.position.set(0, 0, 0); car.rotation.y = 0;
    turnSignalScore = speedScore = lightScore = laneScore = collisionScore = 100;
    indicators = { left: false, right: false };
    lastLane = 0;
    $("menu").classList.add("hidden"); $("hud").classList.remove("hidden");
    $("hud").classList.remove("cockpit-view");
    document.body.classList.add("driving");
    scene.background.set(0x91b7cb); scene.fog.color.set(0x91b7cb); sun.intensity = 3.2;
    scene.fog.near = 55; scene.fog.far = 235;
    scene.children.find((child) => child.isHemisphereLight).intensity = 2.2;
    rain.visible = false;
    $("hud-lesson").textContent = t("roomCreated", { code: roomCode });
    $("objective").textContent = t("roomDescription");
    $("limit").textContent = "80";
    $("seatbelt").classList.add("on"); $("seatbelt").querySelector("b").textContent = t("on");
    $("gears").querySelectorAll("button").forEach((button) => button.classList.toggle("selected", button.dataset.gear === "D"));
  }

  function addCrosswalk(z) {
    for (let i = -5; i <= 5; i++) box(scene, i * .78, .025, z, .48, .025, 2.6, mats.white);
    box(scene, 0, .04, z - 2.5, 13.1, .025, .13, mats.yellow);
  }
  [-31, -107, -188].forEach(addCrosswalk);
  function addSign(z, text, color, x = 7.05) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.055, .075, 2.7, 8), mat(0x788087, .38, .65));
    pole.position.set(x, 1.35, z); pole.castShadow = true; scene.add(pole);
    const group = new THREE.Group(); group.position.set(x, 2.75, z); scene.add(group);
    const board = box(group, 0, 0, 0, .12, .82, 1.15, mat(color, .55));
    board.userData.signText = text;
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 192;
    const context = canvas.getContext("2d");
    context.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#ffffff"; context.lineWidth = 9;
    context.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
    context.fillStyle = color === 0xf4f4eb || color === 0xf1c752 ? "#1c2933" : "#ffffff";
    context.font = `900 ${text.length > 3 ? 45 : 76}px system-ui`;
    context.textAlign = "center"; context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .72),
      new THREE.MeshStandardMaterial({ map: texture, roughness: .8, side: THREE.DoubleSide }));
    face.position.x = x > 0 ? -.066 : .066; face.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(face);
    const poleBase = box(scene, x, .05, z, .28, .12, .28, mat(0x555e63));
    return group;
  }
  addSign(-22, "50", 0xf4f4eb);
  addSign(-74, "STOP", 0xcf413a, -7.05);
  addSign(-133, "30", 0xf1c752);
  addSign(-225, "80", 0xf4f4eb);
  addSign(-34, "PED", 0x2674b9);
  const traffic = new THREE.Group(); traffic.position.set(-5.1, 0, -98); scene.add(traffic);
  box(traffic, 0, 3.4, 0, .14, 6.8, .14, mat(0x505d66));
  box(traffic, 0, 5.7, -.1, 1.3, 2.7, .52, mat(0x20272d));
  const signalLamps = [];
  [-.72, 0, .72].forEach((y, index) => {
    const light = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 12),
      new THREE.MeshStandardMaterial({ color: [0xff3e34, 0xf2bb36, 0x53df7b][index], emissive: [0x9b0a08, 0x7e5100, 0x076526][index], emissiveIntensity: index === 0 ? 1.8 : .12 }));
    light.position.set(0, 5.7 + y, .2); traffic.add(light); signalLamps.push(light);
  });
  const buildings = [];
  for (let z = 15; z > -290; z -= 20) {
    for (const side of [-1, 1]) {
      const width = 5.5 + Math.random() * 4;
      const height = 8 + Math.random() * 15;
      const depth = 10 + Math.random() * 5;
      const colors = [0xb8a99a, 0x879b9b, 0xc3baa6, 0x788b9d, 0xc49f7c];
      const buildingMat = mat(colors[Math.floor(Math.random() * colors.length)]);
      const building = new THREE.Group();
      building.position.set(side * (13 + width / 2 + Math.random() * 4), height / 2 - .05, z - Math.random() * 5);
      box(building, 0, 0, 0, width, height, depth, buildingMat, true);
      const floors = Math.max(2, Math.floor(height / 3));
      for (let floor = 1; floor < floors; floor++) {
        for (let window = -1; window <= 1; window++) {
          box(building, window * width * .27, -height / 2 + floor * 2.45, depth / 2 + .015, .74, .96, .045, mats.glass);
        }
      }
      scene.add(building); buildings.push(building);
      const treeX = side * 9.8;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.15, .25, 1.6, 7), mat(0x70553a));
      trunk.position.set(treeX, .8, z - 8); scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), mat(0x527e62));
      crown.position.set(treeX, 2.2, z - 8); crown.castShadow = true; scene.add(crown);
      const lamp = new THREE.Group(); lamp.position.set(side * 7.1, 0, z - 3); scene.add(lamp);
      const metal = mat(0x3d4a51, .35, .7);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.055, .09, 5.6, 7), metal); post.position.y = 2.8; lamp.add(post);
      box(lamp, -side * .55, 5.5, 0, 1.1, .08, .08, metal);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 8), mats.lamp); glow.position.set(-side * 1.05, 5.45, 0); lamp.add(glow);
    }
  }

  camera.position.set(0, 6, 13);
  camera.lookAt(0, 0, -22);
  const car = new THREE.Group(); scene.add(car);
  let carBody = carCatalog.build(THREE, selectedCar, profileName || "DRIVER", carPaint ? Number.parseInt(carPaint.slice(1), 16) : undefined);
  car.add(carBody);
  let wheels = carBody.userData.wheels;
  const navigationArrow = new THREE.Group();
  const navigationArrowMaterial = new THREE.MeshStandardMaterial({
    color: 0xbcf36a, emissive: 0x347a24, emissiveIntensity: 1.7, roughness: .3, metalness: .12
  });
  const arrowStem = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, 1, 10), navigationArrowMaterial);
  arrowStem.rotation.x = -Math.PI / 2; arrowStem.position.z = -.48; navigationArrow.add(arrowStem);
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(.34, .58, 4), navigationArrowMaterial);
  arrowHead.rotation.x = -Math.PI / 2; arrowHead.position.z = -1.13; navigationArrow.add(arrowHead);
  navigationArrow.visible = false;
  scene.add(navigationArrow);
  const dashboard = new THREE.Group(); dashboard.position.set(0, .84, -.7); car.add(dashboard);
  box(dashboard, 0, .12, -.1, 1.6, .15, .45, mat(0x202b33));
  const dashWheel = new THREE.Mesh(new THREE.TorusGeometry(.31, .045, 8, 24), mat(0x141b21, .4));
  dashWheel.position.set(-.48, .46, -.18); dashboard.add(dashWheel);
  const dashNeedle = new THREE.Mesh(new THREE.BoxGeometry(.018, .22, .025), mat(0xb9f16a));
  dashNeedle.position.set(.48, .43, -.18); dashboard.add(dashNeedle);
  const rpmNeedle = new THREE.Mesh(new THREE.BoxGeometry(.018, .18, .025), mat(0xf0c44e));
  rpmNeedle.position.set(.76, .42, -.18); dashboard.add(rpmNeedle);
  const dashboardSignals = ["left", "right"].map((side, index) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x64ec81, emissive: 0x28d858, emissiveIntensity: .05 }));
    lamp.position.set(index === 0 ? -.75 : .75, .24, -.18); dashboard.add(lamp);
    return lamp;
  });
  const headlightTarget = new THREE.Object3D(); headlightTarget.position.set(0, .1, -22); carBody.add(headlightTarget);
  for (const side of [-1, 1]) {
    const beam = new THREE.SpotLight(0xffe7ad, 35, 30, .34, .7, 1.5);
    beam.position.set(side * .58, .76, -1.7); beam.target = headlightTarget; carBody.add(beam);
  }
  car.position.set(0, 0, 0);

  function makeNpc(color, x, z, speed) {
    const npc = new THREE.Group(); npc.position.set(x, 0, z); npc.userData.speed = speed;
    box(npc, 0, .57, 0, 1.72, .64, 3.2, mat(color, .35, .15), true);
    box(npc, 0, 1.03, .22, 1.31, .63, 1.65, mats.glass);
    for (const side of [-1, 1]) for (const wz of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .2, 16), mats.tire);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(side * .88, .34, wz * 1.05); npc.add(wheel);
    }
    scene.add(npc); return npc;
  }
  const npcs = [
      makeNpc(0xd3a155, -2.1, -20, 38), makeNpc(0x7798c4, 2.1, -65, 44),
      makeNpc(0xc86459, -2.1, -123, 34), makeNpc(0xd9d9d2, 2.1, -175, 42),
      makeNpc(0xa98ac0, -2.1, -248, 48)
  ];
  const cones = [];
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.28, .7, 12), mat(0xf08a38));
    cone.position.set(2.5 + (i % 2) * .75, .35, -204 - Math.floor(i / 2) * 2.8);
    cone.castShadow = true; scene.add(cone); cones.push(cone);
  }
  // A parked bay and parallel curb give the final exercise visible alignment references.
  for (const z of [-200, -215]) box(scene, 4.1, .035, z, 3.4, .035, .08, mats.white);
  box(scene, 2.4, .035, -207.5, .08, .035, 15, mats.white);
  box(scene, 5.8, .035, -207.5, .08, .035, 15, mats.white);
  const rainPositions = new Float32Array(320 * 6);
  for (let i = 0; i < rainPositions.length; i += 6) {
    const x = (Math.random() - .5) * 32;
    const y = Math.random() * 20;
    const z = (Math.random() - .5) * 35;
    rainPositions.set([x, y, z, x - .12, y - .65, z], i);
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: 0xc3e2f0, transparent: true, opacity: .6 }));
  rain.visible = false; scene.add(rain);

  let activeLesson = -1;
  let driving = false;
  let currentGear = "P";
  let seatbeltOn = false;
  let steering = 0;
  let steeringPointer = false;
  let steeringMode = "wheel";
  let cameraMode = "chase";
  let selectedCareer = -1;
  let careerRestoreCar = null;
  let fuelPercent = 100;
  let steeringSensitivity = 1;
  let maxKmh = 0;
  let driftSeconds = 0;
  let speed = 0;
  let distance = 0;
  let indicators = { left: false, right: false };
  let mirrorsChecked = { left: false, right: false };
  let blinkClock = 0;
  let signalVisible = true;
  let lastLane = 0;
  let stopLinePassed = false;
  let stopAtLine = 0;
  let lightViolation = false;
  let currentLight = "red";
  let elapsed = 0;
  let driveSeconds = 0;
  let toastTimer = 0;
  let ruleToastTimer = 0;
  let turnSignalScore = 100;
  let speedScore = 100;
  let lightScore = 100;
  let laneScore = 100;
  let collisionScore = 100;
  let feedback = [];
  const followingAlerts = new Set();
  let gasPressed = false;
  let brakePressed = false;
  let arrowLeft = false;
  let arrowRight = false;
  let roomSocket = null;
  let playerId = `driver-${Math.random().toString(36).slice(2, 8)}`;
  let multiplayer = false;
  let roomCode = "";
  let remotePlayers = new Map();
  let roomJoinTimer = null;

  function renderLessons() {
    $("lesson-list").innerHTML = lessons.map((lesson, index) => {
      const done = localStorage.getItem(`academy.lesson.${index}`) === "done";
      return `<article class="lesson-card">
        <span class="lesson-number">0${index + 1}</span><span><span class="lesson-title">${t(lesson.title)}</span><span class="lesson-subtitle">${t(lesson.short)}</span></span>
        <span class="lesson-actions"><button class="lesson-start" data-lesson="${index}">${t("startLesson")}</button><span class="lesson-state ${done ? "done" : ""}">${done ? t("complete") : ""}</span></span></article>`;
    }).join("");
    const completed = lessons.filter((_, index) => localStorage.getItem(`academy.lesson.${index}`) === "done").length;
    $("license-progress").style.width = `${completed * 20}%`;
    $("license-label").textContent = completed === 5 ? t("fullLicense") : completed >= 3 ? t("provisional") : completed >= 1 ? t("learnerPlus") : t("learner");
    document.querySelectorAll(".lesson-start").forEach((button) => button.addEventListener("click", () => startLesson(Number(button.dataset.lesson))));
  }
  renderLessons();
  const careerModes = ["LANE", "SPEED", "HIGHWAY", "DRIFT", "FUEL", "VIP ESCORT", "PARKING", "BROKEN BRAKE", "TRUCK"];
  $("career-list").innerHTML = careerModes.map((mode, index) =>
    `<button class="career-mode" data-career="${index}"><span>0${index + 1}</span><b>${mode}</b><small>CAREER CHALLENGE</small></button>`).join("");
  const previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  previewRenderer.setSize(240, 128);
  previewRenderer.setPixelRatio(1);
  const previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color(0x162638);
  previewScene.add(new THREE.HemisphereLight(0xffffff, 0x526352, 2.5));
  const previewLight = new THREE.DirectionalLight(0xffffff, 3);
  previewLight.position.set(-3, 6, 5); previewScene.add(previewLight);
  const previewCamera = new THREE.PerspectiveCamera(34, 240 / 128, .1, 40);
  previewCamera.position.set(4.5, 3.1, 5.7); previewCamera.lookAt(0, .55, 0);
  function disposeCar(model) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    model.traverse((node) => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) {
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          materials.add(material);
          if (material.map) textures.add(material.map);
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
  }
  function renderCarGallery() {
    const gallery = $("starter-gallery");
    gallery.replaceChildren();
    carCatalog.starterCars.forEach((carSpec, index) => {
      const card = document.createElement("button");
      card.type = "button"; card.className = "starter-card";
      card.dataset.model = carSpec.name;
      const carImage = carCatalog.build(THREE, carSpec.name, "DRIVER");
      previewScene.add(carImage); previewRenderer.render(previewScene, previewCamera);
      const image = document.createElement("img"); image.alt = `${carSpec.name} 3D preview`;
      image.src = previewRenderer.domElement.toDataURL("image/png");
      previewScene.remove(carImage);
      disposeCar(carImage);
      card.append(image);
      const detail = document.createElement("span"); detail.className = "starter-details";
      const title = document.createElement("b"); title.textContent = carSpec.name;
      const category = document.createElement("small"); category.textContent = `${carSpec.className} · ${carSpec.role}`;
      const bars = document.createElement("span"); bars.className = "stat-bars";
      bars.innerHTML = `<span>SPD <i><b style="width:${carSpec.speed}%"></b></i></span><span>HDL <i><b style="width:${carSpec.handling}%"></b></i></span>`;
      detail.append(title, category, bars); card.append(detail);
      card.addEventListener("click", () => {
        $("car-name").value = "";
        $("car-name").dataset.galleryChoice = carSpec.name;
        $("setup-selection").textContent = `Selected: ${carSpec.name}`;
        gallery.querySelectorAll(".starter-card").forEach((item) => item.classList.toggle("selected", item === card));
      });
      gallery.append(card);
    });
    previewRenderer.dispose();
    previewRenderer.domElement.remove();
    const selected = [...$("starter-gallery").querySelectorAll(".starter-card")].find((card) => card.dataset.model === selectedCar);
    if (selected) selected.classList.add("selected");
  }
  carCatalog.popularModels.forEach((name) => {
    const option = document.createElement("option"); option.value = name; $("car-suggestions").append(option);
  });
  renderCarGallery();
  function rebuildCar() {
    car.remove(carBody);
    disposeCar(carBody);
    carBody = carCatalog.build(THREE, selectedCar, profileName || "DRIVER",
      carPaint ? Number.parseInt(carPaint.slice(1), 16) : undefined);
    car.add(carBody);
    wheels = carBody.userData.wheels;
    $("dashboard-model").textContent = selectedCar.toLocaleUpperCase();
    $("garage-car-name").textContent = selectedCar;
    $("summary-name").textContent = profileName || t("driver");
    $("summary-car").textContent = selectedCar;
    const nameLabel = $("local-nameplate");
    if (nameLabel) nameLabel.textContent = profileName || t("driver");
  }
  function openSetup() {
    $("setup-name").value = profileName;
    $("car-name").value = "";
    $("car-name").dataset.galleryChoice = selectedCar;
    $("setup-selection").textContent = `Selected: ${selectedCar}`;
    $("starter-gallery").querySelectorAll(".starter-card").forEach((card) => card.classList.toggle("selected", card.dataset.model === selectedCar));
    $("setup-dialog").classList.remove("hidden");
    $("setup-name").focus();
  }
  function saveSetup() {
    const name = $("setup-name").value.trim();
    if (!name) { $("setup-name").focus(); $("setup-name").setCustomValidity("Enter a driver name."); $("setup-name").reportValidity(); return; }
    $("setup-name").setCustomValidity("");
    profileName = name.slice(0, 20);
    const typedCar = $("car-name").value.trim();
    selectedCar = typedCar || $("car-name").dataset.galleryChoice || "Toyota Corolla";
    $("player-name").value = profileName;
    $("player-name").dataset.customized = "true";
    localStorage.setItem("academy.driverName", profileName);
    localStorage.setItem("academy.starterCar", selectedCar);
    localStorage.setItem("academy.profile.complete", "true");
    $("setup-dialog").classList.add("hidden");
    rebuildCar();
  }
  function renderBalances() {
    $("gold-count").textContent = gold; $("coin-count").textContent = coins;
    $("store-gold").textContent = `${gold} G`; $("store-coins").textContent = `${coins} C`;
    $("condition-value").textContent = `${carCondition}%`;
  }
  function renderUpgrades() {
    $("upgrade-grid").innerHTML = upgrades.map((name) => {
      const level = Math.min(10, Number(upgradeLevels[name]) || 0);
      const cost = 40 * (level + 1);
      return `<button class="upgrade-item" data-upgrade="${name}" ${level === 10 ? "disabled" : ""}><span>${name}</span><b>+${level || 1}${level === 10 ? " MAX" : ` · ${cost} C`}</b><i><b style="width:${level * 10}%"></b></i></button>`;
    }).join("");
    $("upgrade-grid").querySelectorAll("[data-upgrade]").forEach((button) => button.addEventListener("click", () => {
      const name = button.dataset.upgrade, level = Math.min(10, Number(upgradeLevels[name]) || 0);
      const cost = 40 * (level + 1);
      if (level >= 10 || coins < cost) { toast("Not enough coins for this upgrade."); return; }
      coins -= cost; upgradeLevels[name] = level + 1;
      localStorage.setItem("academy.coins", coins); localStorage.setItem("academy.upgrades", JSON.stringify(upgradeLevels));
      renderBalances(); renderUpgrades();
    }));
  }
  renderUpgrades(); renderBalances(); rebuildCar();
  $("setup-name").value = profileName;
  $("player-name").value = profileName || t("driver");
  if (profileName) $("player-name").dataset.customized = "true";
  if (!localStorage.getItem("academy.profile.complete")) openSetup();
  $("profile-tab").addEventListener("click", openSetup);
  $("setup-close").addEventListener("click", () => {
    if (localStorage.getItem("academy.profile.complete")) $("setup-dialog").classList.add("hidden");
  });
  $("save-setup").addEventListener("click", saveSetup);
  $("car-name").addEventListener("input", () => {
    const value = $("car-name").value.trim();
    if (value) {
      $("car-name").dataset.galleryChoice = "";
      $("setup-selection").textContent = `Custom car: ${value}`;
      $("starter-gallery").querySelectorAll(".starter-card").forEach((card) => card.classList.remove("selected"));
    }
  });
  $("lessons-tab").addEventListener("click", () => {
    $("lessons-tab").classList.add("selected"); $("career-tab").classList.remove("selected");
    $("lesson-list").classList.remove("hidden"); $("career-list").classList.add("hidden");
  });
  $("career-tab").addEventListener("click", () => {
    $("career-tab").classList.add("selected"); $("lessons-tab").classList.remove("selected");
    $("career-list").classList.remove("hidden"); $("lesson-list").classList.add("hidden");
  });
  $("career-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-career]");
    if (button) startCareer(Number(button.dataset.career));
  });
  $("garage-tab").addEventListener("click", () => $("garage-dialog").classList.remove("hidden"));
  $("store-tab").addEventListener("click", () => $("store-dialog").classList.remove("hidden"));
  document.querySelectorAll(".coin-packs button").forEach((button) => button.addEventListener("click", () => {
    const cost = Number(button.dataset.goldCost), reward = Number(button.dataset.coinReward);
    if (gold < cost) { toast("Not enough gold for this coin pack."); return; }
    gold -= cost; coins += reward;
    localStorage.setItem("academy.gold", gold); localStorage.setItem("academy.coins", coins);
    renderBalances();
  }));
  $("settings-tab").addEventListener("click", () => {
    $("settings-control").value = steeringMode;
    $("settings-dialog").classList.remove("hidden");
  });
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () =>
    $(button.dataset.close).classList.add("hidden")));
  $("repair-car").addEventListener("click", () => {
    if (coins < 25) { toast("Not enough coins to repair your car."); return; }
    coins -= 25; carCondition = 100;
    localStorage.setItem("academy.coins", coins); localStorage.setItem("academy.condition", carCondition);
    renderBalances();
  });
  $("paint-color").value = carPaint || "#3b9c8a";
  $("paint-color").addEventListener("input", (event) => {
    carPaint = event.target.value; localStorage.setItem("academy.paint", carPaint); rebuildCar();
  });
  $("settings-language").innerHTML = $("language-select").innerHTML;
  $("settings-language").value = currentLanguage;
  $("settings-language").addEventListener("change", (event) => {
    $("language-select").value = event.target.value;
    $("language-select").dispatchEvent(new Event("change"));
  });
  $("settings-control").addEventListener("change", (event) => {
    if (steeringMode !== event.target.value) $("steering-toggle").click();
  });
  $("settings-sensitivity").addEventListener("input", (event) => {
    steeringSensitivity = Number(event.target.value) / 100;
  });
  $("launch-drive").addEventListener("click", () => {
    if (!localStorage.getItem("academy.profile.complete")) { openSetup(); return; }
    startLesson(0);
  });
  $("language-select").addEventListener("change", (event) => {
    applyLanguage(event.target.value);
    renderLessons();
    $("camera-toggle").textContent = "📷";
    $("steering-toggle").textContent = t(steeringMode === "wheel" ? "useButtons" : "useWheel");
  });
  $("player-name").addEventListener("input", () => { $("player-name").dataset.customized = "true"; });

  function tell(message, important = false) {
    $("instructor-message").textContent = message;
    $("instructor").style.opacity = "1";
    toastTimer = important ? 5 : 3;
  }
  function toast(message, good = false) {
    const element = $("rule-toast");
    element.textContent = message;
    element.classList.toggle("good", good);
    element.classList.remove("hidden");
    ruleToastTimer = 2.5;
  }
  function startLesson(index) {
    activeLesson = index; driving = true;
    cameraMode = "chase"; $("camera-toggle").textContent = "📷";
    selectedCareer = -1; fuelPercent = 100;
    maxKmh = 0; driftSeconds = 0;
    currentGear = "D"; seatbeltOn = false; steering = 0; speed = 0;
    distance = 0; elapsed = 0; driveSeconds = 0; stopLinePassed = false; stopAtLine = 0;
    lightViolation = false; currentLight = "red";
    turnSignalScore = speedScore = lightScore = laneScore = collisionScore = 100;
    feedback = []; indicators = { left: false, right: false };
    mirrorsChecked = { left: false, right: false };
    followingAlerts.clear();
    document.querySelectorAll(".mirror-control").forEach((button) => button.classList.remove("active"));
    const night = index === 4;
    scene.background.set(night ? 0x111c2e : 0x91b7cb);
    scene.fog.color.set(night ? 0x111c2e : 0x91b7cb);
    scene.fog.near = night ? 28 : 55; scene.fog.far = night ? 150 : 235;
    sun.intensity = night ? .42 : 3.2;
    scene.children.find((child) => child.isHemisphereLight).intensity = night ? .55 : 2.2;
    rain.visible = night;
    car.position.set(0, 0, 0); car.rotation.y = 0; lastLane = 0;
    $("menu").classList.add("hidden"); $("hud").classList.remove("hidden");
    document.body.classList.add("driving");
    $("hud").classList.remove("cockpit-view");
    $("report").classList.add("hidden");
    $("hud-lesson").textContent = `${t("lesson")} 0${index + 1}`;
    $("objective").textContent = t(lessons[index].goal);
    $("limit").textContent = lessons[index].limit;
    $("seatbelt").classList.remove("on"); $("seatbelt").querySelector("b").textContent = t("off");
    $("gears").querySelectorAll("button").forEach((button) => button.classList.toggle("selected", button.dataset.gear === "D"));
    document.querySelectorAll(".round-control").forEach((button) => button.classList.remove("active"));
    tell(t("welcome"), true);
  }
  function startCareer(index) {
    activeLesson = -1; selectedCareer = index; driving = true;
    cameraMode = "chase"; $("camera-toggle").textContent = "📷";
    careerRestoreCar = null;
    if (index === 8 && carBody.userData.spec.shape !== "truck") {
      careerRestoreCar = selectedCar;
      selectedCar = "Volvo FH Truck";
      rebuildCar();
    }
    currentGear = "D"; seatbeltOn = true; steering = 0; speed = 0;
    distance = 0; elapsed = 0; driveSeconds = 0; fuelPercent = 100;
    maxKmh = 0; driftSeconds = 0;
    turnSignalScore = speedScore = lightScore = laneScore = collisionScore = 100;
    feedback = []; indicators = { left: false, right: false }; lastLane = 0;
    car.position.set(0, 0, 0); car.rotation.y = 0;
    $("menu").classList.add("hidden"); $("hud").classList.remove("hidden");
    document.body.classList.add("driving");
    $("hud").classList.remove("cockpit-view");
    $("hud-lesson").textContent = `CAREER ${String(index + 1).padStart(2, "0")}`;
    $("objective").textContent = `${careerModes[index]} CHALLENGE`;
    $("limit").textContent = index === 1 || index === 2 ? "100" : "80";
    $("seatbelt").classList.add("on"); $("seatbelt").querySelector("b").textContent = t("on");
    $("gears").querySelectorAll("button").forEach((button) => button.classList.toggle("selected", button.dataset.gear === "D"));
  }
  function stopDriving() {
    driving = false; speed = 0; menu.classList.remove("hidden"); hud.classList.add("hidden");
    document.body.classList.remove("driving");
    if (careerRestoreCar) {
      selectedCar = careerRestoreCar; careerRestoreCar = null; rebuildCar();
    }
    if (roomSocket) leaveRoom();
    multiplayer = false; $("multiplayer-hud").classList.add("hidden");
    renderLessons();
  }
  $("exit-drive").addEventListener("click", stopDriving);
  $("camera-toggle").addEventListener("click", () => {
    cameraMode = cameraMode === "chase" ? "cockpit" : cameraMode === "cockpit" ? "overhead" : "chase";
    $("camera-toggle").textContent = "📷";
    $("camera-toggle").title = `${cameraMode === "cockpit" ? "1st Person Cockpit" : cameraMode === "overhead" ? "High Overhead" : "3rd Person Chase"} · tap to change`;
    $("hud").classList.toggle("cockpit-view", cameraMode === "cockpit");
  });
  $("steering-toggle").addEventListener("click", () => {
    steeringMode = steeringMode === "wheel" ? "buttons" : "wheel";
    $("steering-zone").classList.toggle("hidden", steeringMode !== "wheel");
    $("arrow-steering").classList.toggle("hidden", steeringMode !== "buttons");
    $("steering-toggle").textContent = t(steeringMode === "wheel" ? "useButtons" : "useWheel");
  });
  $("seatbelt").addEventListener("click", () => {
    seatbeltOn = !seatbeltOn;
    $("seatbelt").classList.toggle("on", seatbeltOn);
    $("seatbelt").querySelector("b").textContent = t(seatbeltOn ? "on" : "off");
    tell(seatbeltOn ? t("beltSecured") : t("beltReminder"), !seatbeltOn);
  });
  $("gears").querySelectorAll("button").forEach((button) => button.addEventListener("click", () => {
    const next = button.dataset.gear;
    if (speed > 4 && (next === "P" || next === "R")) { tell(t("stopBeforeGear"), true); return; }
    currentGear = next;
    $("gears").querySelectorAll("button").forEach((item) => item.classList.toggle("selected", item === button));
    tell(next === "D" ? t("gearDrive") : t("gearSelected", { gear: next }));
  }));
  function setIndicator(which) {
    indicators[which] = !indicators[which];
    const button = $(`signal-${which}`);
    button.classList.toggle("active", indicators[which]);
    tell(indicators[which] ? t("signalOn", { side: t(which) }) : t("signalOff"));
  }
  $("signal-left").addEventListener("click", () => setIndicator("left"));
  $("signal-right").addEventListener("click", () => setIndicator("right"));
  $("dash-left").addEventListener("click", () => setIndicator("left"));
  $("dash-right").addEventListener("click", () => setIndicator("right"));
  $("dash-hazard").addEventListener("click", () => {
    const enabled = !indicators.left || !indicators.right;
    indicators.left = enabled; indicators.right = enabled;
    $("signal-left").classList.toggle("active", enabled); $("signal-right").classList.toggle("active", enabled);
    tell(enabled ? "Hazard lights on." : "Hazard lights off.");
  });
  $("mirror-left").addEventListener("click", () => {
    mirrorsChecked.left = true; $("mirror-left").classList.add("active"); tell(t("mirrorChecked", { side: t("left") }));
  });
  $("mirror-right").addEventListener("click", () => {
    mirrorsChecked.right = true; $("mirror-right").classList.add("active"); tell(t("mirrorChecked", { side: t("right") }));
  });
  $("horn").addEventListener("click", () => { tell(t("hornMessage")); toast(t("beep")); });
  $("continue-menu").addEventListener("click", () => { $("report").classList.add("hidden"); stopDriving(); });

  const steeringZone = $("steering-zone");
  const steeringWheel = $("steering-wheel");
  let dragStartX = 0;
  let dragStartValue = 0;
  let dragStartAngle = 0;
  const pointerAngle = (event, rect) => Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));
  const angleDelta = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  steeringZone.addEventListener("pointerdown", (event) => {
    event.preventDefault(); steeringPointer = true; dragStartX = event.clientX;
    dragStartValue = steering; dragStartAngle = pointerAngle(event, steeringZone.getBoundingClientRect());
    steeringZone.setPointerCapture(event.pointerId);
  });
  steeringZone.addEventListener("pointermove", (event) => {
    if (!steeringPointer) return;
    event.preventDefault();
    const horizontal = (event.clientX - dragStartX) * 1.22 * steeringSensitivity;
    const rotary = angleDelta(pointerAngle(event, steeringZone.getBoundingClientRect()), dragStartAngle) * 55 * steeringSensitivity;
    steering = THREE.MathUtils.clamp(dragStartValue + (Math.abs(horizontal) > Math.abs(rotary) ? horizontal : rotary), -140, 140);
    steeringWheel.style.transform = `rotate(${steering}deg)`;
  });
  const releaseSteering = () => { steeringPointer = false; };
  steeringZone.addEventListener("pointerup", releaseSteering);
  steeringZone.addEventListener("pointercancel", releaseSteering);

  function holdButton(button, setter) {
    button.addEventListener("pointerdown", (event) => { event.preventDefault(); setter(true); button.classList.add("active"); button.setPointerCapture(event.pointerId); });
    const release = () => { setter(false); button.classList.remove("active"); };
    button.addEventListener("pointerup", release); button.addEventListener("pointercancel", release); button.addEventListener("lostpointercapture", release);
  }
  holdButton($("gas"), (value) => { gasPressed = value; });
  holdButton($("brake"), (value) => { brakePressed = value; });
  holdButton($("steer-left"), (value) => { arrowLeft = value; });
  holdButton($("steer-right"), (value) => { arrowRight = value; });
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") gasPressed = true;
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") brakePressed = true;
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") arrowLeft = true;
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") arrowRight = true;
  });
  window.addEventListener("keyup", (event) => {
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") gasPressed = false;
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") brakePressed = false;
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") arrowLeft = false;
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") arrowRight = false;
  });

  function violation(message, key, penalty) {
    if (key === "speed" && speedScore > 0) speedScore = Math.max(0, speedScore - penalty);
    if (key === "light" && lightScore > 0) lightScore = Math.max(0, lightScore - penalty);
    if (key === "lane" && laneScore > 0) laneScore = Math.max(0, laneScore - penalty);
    if (key === "collision" && collisionScore > 0) collisionScore = Math.max(0, collisionScore - penalty);
    if (key === "collision") {
      const durabilityLevel = Math.min(10, Number(upgradeLevels.Durability) || 0);
      carCondition = Math.max(0, carCondition - Math.max(1, Math.round((penalty / 5) * (1 - durabilityLevel * .06))));
      localStorage.setItem("academy.condition", carCondition);
      renderBalances();
    }
    if (key === "signal" && turnSignalScore > 0) turnSignalScore = Math.max(0, turnSignalScore - penalty);
    if (!feedback.includes(message)) feedback.push(message);
    toast(message);
  }
  function checkRules(dt) {
    const lesson = activeLesson < 0 ? { limit: 80 } : lessons[activeLesson];
    if (activeLesson === 4) {
      npcs.forEach((npc, index) => {
        const gap = car.position.z - npc.position.z;
        if (gap > 2.2 && gap < 8 && Math.abs(car.position.x - npc.position.x) < 1.5 &&
          speed * .55 > npc.userData.speed + 20 && !followingAlerts.has(index)) {
          followingAlerts.add(index);
          violation(t("followTooClose"), "lane", 8);
        }
        if (gap > 14) followingAlerts.delete(index);
      });
    }
    if (activeLesson === 3) {
      cones.forEach((cone) => {
        if (Math.abs(cone.position.z - car.position.z) < 1.2 &&
          Math.abs(cone.position.x - car.position.x) < 1.1 && speed > 1) {
          violation(t("coneTouched"), "collision", 15);
        }
      });
    }
    if (speed > lesson.limit + 5) {
      elapsed += dt;
      if (elapsed > 0 && Math.floor(elapsed * 3) !== Math.floor((elapsed - dt) * 3)) violation(t("speeding", { limit: lesson.limit }), "speed", 2);
    }
    const nearStop = Math.abs(car.position.z + 30) < 1.1;
    if (nearStop && speed < 2) { stopAtLine = Math.min(2, stopAtLine + dt); }
    if (car.position.z < -31 && !stopLinePassed) {
      stopLinePassed = true;
      if (stopAtLine < .5) violation(t("stopLine"), "light", 20);
      else { tell(t("fullStop")); lightScore = Math.min(100, lightScore + 5); }
    }
    if (car.position.z < -96 && car.position.z > -102) {
      const cycle = (performance.now() / 1000) % 18;
      currentLight = cycle < 7 ? "red" : cycle < 9 ? "yellow" : "green";
      signalLamps.forEach((lamp, index) => {
        const on = ["red", "yellow", "green"][index] === currentLight;
        lamp.material.emissiveIntensity = on ? 1.8 : .12;
      });
      if (currentLight === "red" && speed > 3 && !lightViolation) {
        lightViolation = true;
        violation(t("redLight"), "light", 35);
      }
      if (currentLight === "green") lightViolation = false;
    }
    const lane = Math.round(car.position.x / 3);
    if (lane !== lastLane && Math.abs(car.position.x) < 3.9) {
      if (!indicators.left && !indicators.right) violation(t("changeLane"), "signal", 15);
      else if (!mirrorsChecked[indicators.left ? "left" : "right"]) violation(t("mirrorBeforeLane"), "lane", 12);
      else { turnSignalScore = Math.min(100, turnSignalScore + 2); tell(t("signalMirror")); }
      lastLane = lane;
      indicators.left = false; indicators.right = false;
      mirrorsChecked.left = false; mirrorsChecked.right = false;
      $("mirror-left").classList.remove("active"); $("mirror-right").classList.remove("active");
      $("signal-left").classList.remove("active"); $("signal-right").classList.remove("active");
    }
    if (Math.abs(car.position.x) > 5.15) {
      car.position.x = Math.sign(car.position.x) * 5.15;
      violation(t("curb"), "lane", 10);
    }
    if (speed > 3 && !seatbeltOn) {
      collisionScore = Math.max(0, collisionScore - dt * 3);
      if (!feedback.includes(t("noBelt"))) feedback.push(t("noBelt"));
    }
    if (activeLesson === 3 && car.position.z < -195) {
      $("objective").textContent = t(currentGear === "R" ? "reverseObjective" : "parkingObjective");
      const aligned = Math.abs(car.position.x - 4.1) < 1.1 &&
        car.position.z < -200 && car.position.z > -216 && speed < 1 && currentGear === "R";
      if (aligned) finishLesson();
    }
    if (activeLesson === 0 && car.position.z < -40 && stopLinePassed) finishLesson();
    if (activeLesson === 1 && car.position.z < -60 && distance > 20) finishLesson();
    if (activeLesson === 2 && car.position.z < -110 && stopLinePassed) finishLesson();
    if (activeLesson === 4 && car.position.z < -140 && distance > 100) finishLesson();
    if (activeLesson < 0 && selectedCareer >= 0) {
      const parked = Math.abs(car.position.x - 4.1) < 1.1 &&
        car.position.z < -200 && car.position.z > -216 && speed < 1 && currentGear === "R";
      const completed = [
        distance > 40 && laneScore >= 70,
        maxKmh >= 48 && distance > 35,
        distance > 120,
        driftSeconds >= 2 && distance > 30,
        distance > 65 && fuelPercent > 70,
        distance > 95 && collisionScore >= 80,
        parked,
        stopLinePassed && stopAtLine >= .5,
        distance > 65
      ][selectedCareer];
      if (completed) finishCareer();
    }
  }
  function finishCareer() {
    if (!driving || selectedCareer < 0) return;
    driving = false;
    const total = Math.round((turnSignalScore + speedScore + lightScore + laneScore + collisionScore) / 5);
    const stars = total >= 88 ? 3 : total >= 68 ? 2 : 1;
    coins += 80;
    localStorage.setItem("academy.coins", coins);
    renderBalances();
    $("report-driver").textContent = `${profileName || t("driver")} · ${selectedCar}`;
    $("score-rows").innerHTML = [
      ["Challenge", careerModes[selectedCareer]], [t("scoreSafety"), total]
    ].map(([name, value]) => `<span>${name}</span><b>${value}</b>`).join("");
    $("star-score").innerHTML = [1, 2, 3].map((star) => `<span class="${star <= stars ? "earned" : ""}">★</span>`).join("");
    $("report-verdict").textContent = `${stars} ★ • ${total}/100 • ${t("excellent")}`;
    $("feedback").textContent = "Career challenge complete. Your reward is 80 coins.";
    $("report").classList.remove("hidden");
    $("multiplayer-hud").classList.add("hidden");
  }
  function finishLesson() {
    if (!driving || activeLesson < 0) return;
    driving = false;
    if (!seatbeltOn) collisionScore = Math.max(0, collisionScore - 25);
    const total = Math.round((turnSignalScore + speedScore + lightScore + laneScore + collisionScore) / 5);
    const stars = total >= 88 ? 3 : total >= 68 ? 2 : 1;
    localStorage.setItem(`academy.lesson.${activeLesson}`, "done");
    coins += 50;
    localStorage.setItem("academy.coins", coins);
    renderBalances();
    const rows = [
      [t("scoreSignals"), turnSignalScore], [t("scoreSpeed"), speedScore],
      [t("scoreLights"), lightScore], [t("scoreLanes"), laneScore], [t("scoreSafety"), collisionScore]
    ];
    $("score-rows").innerHTML = rows.map(([name, value]) => `<span>${name}</span><b>${value}/100</b>`).join("");
    $("star-score").innerHTML = [1, 2, 3].map((star) => `<span class="${star <= stars ? "earned" : ""}">★</span>`).join("");
    $("report-verdict").textContent = `${stars} ★ • ${total}/100 • ${t(stars === 3 ? "excellent" : stars === 2 ? "solid" : "practice")}`;
    $("report-driver").textContent = `${profileName || t("driver")} · ${selectedCar}`;
    $("feedback").textContent = feedback.length ? `${t("feedbackPrefix")} ${feedback.slice(0, 4).join(" ")}` : t("defaultFeedback");
    $("report").classList.remove("hidden");
    $("multiplayer-hud").classList.add("hidden");
  }
  function updateCar(dt) {
    if (steeringMode === "buttons") {
      if (arrowLeft) steering = Math.max(-140, steering - 180 * dt);
      else if (arrowRight) steering = Math.min(140, steering + 180 * dt);
      else if (!steeringPointer) steering *= Math.max(0, 1 - dt * 2.6);
      steeringWheel.style.transform = `rotate(${steering}deg)`;
    } else if (!steeringPointer) {
      steering *= Math.max(0, 1 - dt * 2.6);
      steeringWheel.style.transform = `rotate(${steering}deg)`;
    }
    let throttle = gasPressed ? 1 : 0;
    const direction = currentGear === "R" ? -1 : currentGear === "D" ? 1 : 0;
    if (currentGear === "P" || currentGear === "N") throttle = 0;
    if (fuelPercent <= 0) throttle = 0;
    const engineLevel = Math.min(10, Number(upgradeLevels.Engine) || 0);
    const brakeLevel = Math.min(10, Number(upgradeLevels.Brake) || 0);
    const tireLevel = Math.min(10, Number(upgradeLevels.Tire) || 0);
    const fuelLevel = Math.min(10, Number(upgradeLevels.Fuel) || 0);
    const targetSpeed = throttle ? 72 + carBody.userData.spec.speed * .55 + engineLevel * 4 : 0;
    speed += (targetSpeed * throttle - speed) * dt * (throttle ? 1.05 : .3);
    if (brakePressed) speed = Math.max(0, speed - 68 * dt * (1 + brakeLevel * .08) * (selectedCareer === 7 ? .42 : 1));
    if (speed < .25) speed = 0;
    const kmh = speed * (activeLesson === 4 ? .95 : .55);
    $("speed").textContent = Math.round(kmh);
    maxKmh = Math.max(maxKmh, kmh);
    if (selectedCareer === 3 && Math.abs(steering) > 65 && kmh > 20) driftSeconds += dt;
    if (driving) {
      driveSeconds += dt;
      fuelPercent = Math.max(0, fuelPercent - (gasPressed ? dt * .025 : dt * .004) * Math.max(.35, 1 - fuelLevel * .06));
      $("drive-timer").textContent = `${String(Math.floor(driveSeconds / 60)).padStart(2, "0")}:${String(Math.floor(driveSeconds % 60)).padStart(2, "0")}`;
      $("fuel-value").textContent = fuelPercent > 66 ? "F" : fuelPercent > 25 ? "½" : "E";
      $("lane-progress").style.height = `${Math.min(100, (Math.abs(car.position.z) / 220) * 100)}%`;
    }
    $("dashboard-speed").textContent = `${Math.round(kmh)} km/h`;
    $("dashboard-fuel").style.width = `${fuelPercent}%`;
    $("dashboard-needle").style.transform = `rotate(${Math.min(kmh / 160, 1) * 120 - 60}deg)`;
    const steeringForce = steering / 140;
    const travel = speed * dt * (.55 / 3.6);
    if (driving) {
      car.position.z -= travel * direction;
      car.position.x += steeringForce * dt * (.8 + kmh / 45) * (carBody.userData.spec.handling / 75) * (1 + tireLevel * .06) * direction;
      car.rotation.y = THREE.MathUtils.lerp(car.rotation.y, -steeringForce * .18 * direction, dt * 5);
      distance += Math.abs(travel);
      if (Math.abs(steeringForce) > .08) {
        for (const wheel of wheels) { if (wheel.position.z < 0) wheel.rotation.y = -steeringForce * .38; }
      }
      wheels.forEach((wheel) => { wheel.children[0].rotation.x += travel * 2.4; wheel.children[1].rotation.x += travel * 2.4; });
      if (kmh > Number(activeLesson < 0 ? 80 : lessons[activeLesson].limit)) {
        // Rule scoring is evaluated below; this branch only leaves physics untouched.
      }
      npcs.forEach((npc) => {
        npc.position.z -= npc.userData.speed / 3.6 * dt;
        if (npc.position.z < -300) npc.position.z = 18 + Math.random() * 50;
        if (Math.abs(npc.position.z - car.position.z) < 2.2 && Math.abs(npc.position.x - car.position.x) < 1.65 && speed > 0) {
          speed = 0; violation(t("collision"), "collision", 35);
          car.position.z += 1.8;
        }
      });
      checkRules(dt);
    }
    const blink = Math.floor(performance.now() / 430) % 2 === 0;
    signalVisible = blink;
    dashNeedle.rotation.z = -Math.min(kmh / 120, 1) * 2.3;
    rpmNeedle.rotation.z = -Math.min(kmh / 150, 1) * 2.1;
    dashWheel.rotation.z = steering * Math.PI / 180;
    const indicatorsBlink = Math.floor(performance.now() / 430) % 2 === 0;
    dashboardSignals.forEach((lamp, index) => {
      const side = index === 0 ? "left" : "right";
      lamp.material.emissiveIntensity = indicators[side] && indicatorsBlink ? 1.8 : .05;
    });
    if (rain.visible) {
      rain.position.set(car.position.x, 0, car.position.z);
      for (let i = 1; i < rainPositions.length; i += 3) {
        rainPositions[i] -= 22 * dt;
        if (rainPositions[i] < -1) rainPositions[i] = 15 + Math.random() * 8;
      }
      rainGeometry.attributes.position.needsUpdate = true;
    }
    navigationArrow.visible = driving;
    navigationArrow.position.set(car.position.x, 3, car.position.z - 2.5);
    navigationArrow.rotation.y = car.rotation.y;
    blinkClock += dt;
  }
  function updateCamera(dt) {
    const target = new THREE.Vector3();
    const comfortLevel = Math.min(10, Number(upgradeLevels.Comfort) || 0);
    if (cameraMode === "cockpit") {
      target.set(car.position.x, 1.8, car.position.z + .42);
      camera.position.lerp(target, 1 - Math.exp(-dt * 9));
      camera.rotation.order = "YXZ";
      camera.rotation.y = car.rotation.y;
      camera.rotation.x = -.04;
      dashboard.visible = true;
    } else if (cameraMode === "overhead") {
      dashboard.visible = false;
      target.set(car.position.x, 19, car.position.z + 2.5);
      camera.position.lerp(target, 1 - Math.exp(-dt * 4));
      camera.lookAt(car.position.x, 0, car.position.z - 3);
    } else {
      dashboard.visible = false;
      target.set(car.position.x + steering * .008, 3.9, car.position.z + 8.6);
      camera.position.lerp(target, 1 - Math.exp(-dt * (4.2 + comfortLevel * .15)));
      const look = new THREE.Vector3(car.position.x, 1.15, car.position.z - 8);
      camera.lookAt(look);
    }
  }

  const remoteObjects = new Map();
  const localNameLabel = document.createElement("div");
  localNameLabel.id = "local-nameplate";
  localNameLabel.className = "nameplate local-nameplate";
  localNameLabel.textContent = profileName || t("driver");
  document.body.appendChild(localNameLabel);
  function sendState() {
    if (!roomSocket || roomSocket.readyState !== WebSocket.OPEN) return;
    const payload = JSON.stringify({
      type: "state", room: roomCode, id: playerId, name: profileName || $("player-name").value.trim() || t("driver"), car: selectedCar,
      x: car.position.x, z: car.position.z, speed: Math.round(speed * .55), clean: Math.round((turnSignalScore + speedScore + lightScore + laneScore + collisionScore) / 5)
    });
    roomSocket.send(payload);
  }
  function createRemote(id, name, carName = "Toyota Corolla") {
    if (remoteObjects.has(id)) return remoteObjects.get(id);
    const object = carCatalog.build(THREE, carName, name);
    scene.add(object);
    const label = document.createElement("div");
    label.className = "nameplate";
    label.textContent = name;
    document.body.appendChild(label);
    const entry = { object, label, name, carName, speed: 0, clean: 100 };
    remoteObjects.set(id, entry); return entry;
  }
  function onRoomMessage(event) {
    let message;
    try { message = JSON.parse(event.data); } catch (_) { return; }
    if (message.type !== "state" || message.room !== roomCode || message.id === playerId) return;
    const remote = createRemote(String(message.id), String(message.name || "Driver").slice(0, 20), String(message.car || "Toyota Corolla"));
    remote.name = String(message.name || "Driver").slice(0, 20);
    if (remote.carName !== String(message.car || "Toyota Corolla")) {
      scene.remove(remote.object);
      disposeCar(remote.object);
      remote.object = carCatalog.build(THREE, String(message.car), remote.name);
      remote.carName = String(message.car);
      scene.add(remote.object);
    }
    remote.object.position.x = Number(message.x) || 0;
    remote.object.position.z = Number(message.z) || 0;
    remote.speed = Number(message.speed) || 0;
    remote.clean = Number(message.clean) || 0;
    refreshLeaderboard();
  }
  function refreshLeaderboard() {
    const players = [{ name: $("player-name").value.trim() || t("driver"), clean: Math.round((turnSignalScore + speedScore + lightScore + laneScore + collisionScore) / 5), local: true }];
    remoteObjects.forEach((player) => players.push({ name: player.name, clean: player.clean, local: false }));
    players.sort((a, b) => b.clean - a.clean);
    $("player-count").textContent = `${players.length} ${t(players.length === 1 ? "driver" : "drivers")}`;
    const leaderboard = $("leaderboard");
    leaderboard.replaceChildren();
    players.forEach((player, index) => {
      const row = document.createElement("div");
      row.append(document.createTextNode(`${index + 1} / ${players.length}  `));
      const name = document.createElement("span"); name.textContent = player.name;
      const score = document.createElement("b"); score.textContent = String(player.clean);
      row.append(name, document.createTextNode(" "), score);
      leaderboard.append(row);
    });
    remoteObjects.forEach((player) => {
      const projected = player.object.position.clone(); projected.y += 1.8; projected.project(camera);
      player.label.style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
      player.label.style.top = `${(-projected.y * .5 + .5) * innerHeight}px`;
      player.label.style.display = projected.z < 1 ? "block" : "none";
    });
  }
  function leaveRoom() {
    if (roomJoinTimer) clearInterval(roomJoinTimer);
    roomJoinTimer = null;
    if (roomSocket) { roomSocket.close(); roomSocket = null; }
    if (window.AcademyNative) window.AcademyNative.leaveRoom();
    remoteObjects.forEach((player) => { scene.remove(player.object); disposeCar(player.object); player.label.remove(); });
    remoteObjects.clear();
    multiplayer = false;
  }
  window.onRoomReady = (host, port, error) => {
    if (error || !host) { $("room-status").textContent = error || t("networkError"); $("join-room").disabled = false; return; }
    const url = `ws://${host}:${port}`;
    $("room-status").textContent = t("roomFound", { host });
    let attempts = 0;
    const connect = () => {
      attempts++;
      try {
        roomSocket = new WebSocket(url);
        roomSocket.onopen = () => {
          clearInterval(roomJoinTimer); roomJoinTimer = null;
          roomSocket.send(JSON.stringify({ type: "join", room: roomCode, id: playerId, name: profileName || $("player-name").value.trim() || t("driver"), car: selectedCar }));
          $("room-status").textContent = t("connected");
          $("room-dialog").classList.add("hidden");
          multiplayer = true; $("multiplayer-hud").classList.remove("hidden");
          $("room-label").textContent = t("roomCreated", { code: roomCode });
          startMultiplayerDrive();
        };
        roomSocket.onmessage = onRoomMessage;
        roomSocket.onerror = () => {
          if (attempts >= 5) { clearInterval(roomJoinTimer); $("room-status").textContent = t("connectionFailed"); $("join-room").disabled = false; }
        };
        roomSocket.onclose = () => { if (multiplayer) { $("room-status").textContent = t("roomLost"); multiplayer = false; } };
      } catch (_) { if (attempts >= 5) $("room-status").textContent = t("networkError"); }
    };
    connect();
    roomJoinTimer = setInterval(() => {
      if (roomSocket && roomSocket.readyState === WebSocket.OPEN) { clearInterval(roomJoinTimer); roomJoinTimer = null; return; }
      if (attempts < 5) connect(); else { clearInterval(roomJoinTimer); roomJoinTimer = null; $("join-room").disabled = false; }
    }, 900);
  };
  $("multiplayer-open").addEventListener("click", () => { $("room-dialog").classList.remove("hidden"); $("room-code").focus(); });
  $("room-close").addEventListener("click", () => { $("room-dialog").classList.add("hidden"); });
  $("room-code").addEventListener("input", (event) => { event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4); });
  $("join-room").addEventListener("click", () => {
    roomCode = $("room-code").value;
    if (!/^\d{4}$/.test(roomCode)) { $("room-status").textContent = t("invalidCode"); return; }
    if (!window.AcademyNative) { $("room-status").textContent = t("androidOnly"); return; }
    $("join-room").disabled = true;
    $("room-status").textContent = t("lookingRoom");
    window.AcademyNative.joinRoom(roomCode, $("player-name").value.trim() || t("driver"));
  });
  $("room-dialog").addEventListener("click", (event) => { if (event.target === $("room-dialog")) $("room-dialog").classList.add("hidden"); });

  let lastTime = performance.now();
  let stateSendTimer = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    updateCar(dt);
    updateCamera(dt);
    if (!driving && !$("garage-dialog").classList.contains("hidden")) car.rotation.y += dt * .45;
    if (driving) {
      const projected = car.position.clone(); projected.y += 1.9; projected.project(camera);
      localNameLabel.style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
      localNameLabel.style.top = `${(-projected.y * .5 + .5) * innerHeight}px`;
      localNameLabel.style.display = projected.z < 1 && cameraMode !== "cockpit" ? "block" : "none";
    } else localNameLabel.style.display = "none";
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $("instructor").style.opacity = ".76"; }
    if (ruleToastTimer > 0) { ruleToastTimer -= dt; if (ruleToastTimer <= 0) $("rule-toast").classList.add("hidden"); }
    if (indicators.left || indicators.right) {
      const on = Math.floor(now / 430) % 2 === 0;
      $("signal-left").classList.toggle("blinking", indicators.left && on);
      $("signal-right").classList.toggle("blinking", indicators.right && on);
    }
    if (multiplayer) {
      stateSendTimer += dt;
      if (stateSendTimer > .12) { stateSendTimer = 0; sendState(); refreshLeaderboard(); }
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
  window.addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  });
})();
