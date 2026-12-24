(() => {
  "use strict";

  const starterCars = [
    { name: "Toyota Corolla", className: "Compact Sedan", role: "Balanced Learner", color: 0x3b9c8a, speed: 62, handling: 78, shape: "sedan" },
    { name: "Hyundai Elantra", className: "Modern Sedan", role: "Smooth City Drive", color: 0x547dba, speed: 68, handling: 76, shape: "sedan" },
    { name: "Kia Sportage", className: "Crossover SUV", role: "High Visibility", color: 0xd4a249, speed: 65, handling: 70, shape: "suv" },
    { name: "Volkswagen Golf GTI", className: "Sport Hatchback", role: "Agile Cornering", color: 0xd94e43, speed: 76, handling: 88, shape: "hatch" },
    { name: "BMW M3", className: "Sport Sedan", role: "High Performance", color: 0x4774bc, speed: 91, handling: 86, shape: "sport" },
    { name: "Mercedes-Benz C300", className: "Luxury Sedan", role: "VIP Comfort", color: 0xa8afb7, speed: 79, handling: 78, shape: "luxury" },
    { name: "Jeep Wrangler", className: "Off-Road 4x4", role: "Heavy Durability", color: 0x718347, speed: 61, handling: 64, shape: "suv" },
    { name: "Toyota Hilux", className: "Pickup Truck", role: "Cargo & Utility", color: 0xb95b40, speed: 64, handling: 61, shape: "truck" },
    { name: "Ford Mustang GT", className: "Muscle Coupe", role: "Drift & Power", color: 0xc13c39, speed: 90, handling: 72, shape: "muscle" },
    { name: "Nissan GT-R", className: "Supercar", role: "Top Speed", color: 0x575d68, speed: 98, handling: 92, shape: "supercar" }
  ];
  const popularModels = [
    ...starterCars.map((car) => car.name),
    "Toyota Camry", "Toyota Yaris", "Toyota Prius", "Toyota RAV4", "Toyota Land Cruiser", "Toyota Tacoma",
    "Toyota Supra", "Toyota 86", "Toyota Avalon", "Toyota Crown", "Toyota Sienna", "Toyota Tundra",
    "Hyundai Sonata", "Hyundai Tucson", "Hyundai Santa Fe", "Hyundai Kona", "Hyundai Ioniq 5", "Hyundai Accent",
    "Kia Cerato", "Kia K5", "Kia Rio", "Kia Sorento", "Kia Telluride", "Kia Seltos", "Kia EV6",
    "Nissan Sunny", "Nissan Altima", "Nissan Sentra", "Nissan Versa", "Nissan Maxima", "Nissan Qashqai",
    "Nissan X-Trail", "Nissan Patrol", "Nissan Navara", "Nissan Z", "Nissan 370Z", "Nissan Leaf",
    "Mitsubishi Lancer", "Mitsubishi Outlander", "Mitsubishi Pajero", "Mitsubishi ASX", "Mitsubishi Triton",
    "BMW M2", "BMW M4", "BMW M5", "BMW 320i", "BMW 330i", "BMW 530i", "BMW X3", "BMW X5", "BMW i4",
    "Mercedes C300", "Mercedes C-Class", "Mercedes E-Class", "Mercedes S-Class", "Mercedes GLC", "Mercedes G-Wagon",
    "Mercedes-Benz A200", "Mercedes-Benz E300", "Mercedes-Benz GLE", "Mercedes-Benz Sprinter",
    "Audi A3", "Audi A4", "Audi A6", "Audi Q3", "Audi Q5", "Audi Q7", "Audi R8", "Audi RS6",
    "Volkswagen Polo", "Volkswagen Jetta", "Volkswagen Passat", "Volkswagen Tiguan", "Volkswagen Touareg",
    "Volkswagen Beetle", "Volkswagen ID.4", "Volkswagen Amarok",
    "Ford Focus", "Ford Fiesta", "Ford Fusion", "Ford Explorer", "Ford Escape", "Ford Bronco", "Ford Ranger",
    "Ford F-150", "Ford F-250", "Ford GT", "Ford Mustang", "Ford Mustang GT",
    "Chevrolet Camaro", "Chevrolet Corvette", "Chevrolet Malibu", "Chevrolet Tahoe", "Chevrolet Silverado",
    "Chevrolet Equinox", "Chevrolet Impala", "Chevrolet Suburban",
    "Honda Civic", "Honda Accord", "Honda City", "Honda CR-V", "Honda HR-V", "Honda Pilot", "Honda Jazz",
    "Mazda 3", "Mazda 6", "Mazda CX-5", "Mazda CX-9", "Mazda MX-5 Miata",
    "Subaru Impreza", "Subaru WRX", "Subaru Forester", "Subaru Outback", "Subaru BRZ",
    "Volvo FH Truck", "Volvo XC40", "Volvo XC60", "Volvo XC90", "Volvo S60", "Volvo V90",
    "Porsche 911", "Porsche Cayenne", "Porsche Macan", "Porsche Taycan", "Porsche Panamera",
    "Jeep Cherokee", "Jeep Grand Cherokee", "Jeep Compass", "Jeep Gladiator", "Jeep Wrangler",
    "Land Rover Defender", "Range Rover Sport", "Range Rover Evoque", "Lexus IS", "Lexus ES", "Lexus RX",
    "Tesla Model 3", "Tesla Model S", "Tesla Model X", "Tesla Model Y",
    "Renault Clio", "Renault Megane", "Peugeot 208", "Peugeot 3008", "Skoda Octavia", "Skoda Superb"
  ];

  const modelForName = (name) => {
    const normalized = String(name || "").trim().toLocaleLowerCase();
    return starterCars.find((car) => car.name.toLocaleLowerCase() === normalized) ||
      starterCars.find((car) => normalized.includes(car.name.toLocaleLowerCase())) || null;
  };
  const describe = (name) => {
    const known = modelForName(name);
    if (known) return { ...known, name: String(name || known.name).trim() || known.name };
    const normalized = String(name || "").toLocaleLowerCase();
    const truck = /truck|pickup|hilux|tundra|f-150|f-250|fh /.test(normalized);
    const suv = /suv|wrangler|jeep|land cruiser|ranger|rover|sportage|tucson|explorer|rav4|xc[0-9]/.test(normalized);
    const sport = /gt-r|gtr|supercar|ferrari|lamborghini|porsche|corvette|mclaren|r8|supra|mustang|amg|m[2354]/.test(normalized);
    return {
      name: String(name || "").trim() || starterCars[0].name,
      className: truck ? "Utility Truck" : suv ? "SUV" : sport ? "Performance Car" : "Road Car",
      role: truck ? "Utility & Cargo" : suv ? "Comfort & Visibility" : sport ? "Power & Precision" : "Balanced Drive",
      color: truck ? 0xb95b40 : suv ? 0x718347 : sport ? 0x4774bc : 0x3b9c8a,
      speed: sport ? 88 : truck ? 62 : 70, handling: sport ? 84 : truck ? 62 : 74,
      shape: truck ? "truck" : suv ? "suv" : sport ? "sport" : "sedan"
    };
  };

  function build(THREE, requestedName, driverName, paintColor) {
    const spec = describe(requestedName);
    const root = new THREE.Group();
    const bodyColor = paintColor ?? spec.color;
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: .3, metalness: .3 });
    const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x17212a, roughness: .65 });
    const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x29495d, roughness: .2, metalness: .25 });
    const chromeMaterial = new THREE.MeshStandardMaterial({ color: 0xc2ccd0, roughness: .25, metalness: .8 });
    const headlightMaterial = new THREE.MeshStandardMaterial({ color: 0xffe7ad, emissive: 0xffd770, emissiveIntensity: 1.4 });
    const tailMaterial = new THREE.MeshStandardMaterial({ color: 0xff352e, emissive: 0xa41010, emissiveIntensity: .9 });
    const size = spec.shape === "truck" ? { width: 1.95, length: 3.95, height: 1.05, cab: .95 } :
      spec.shape === "suv" ? { width: 1.95, length: 3.75, height: .94, cab: 1.7 } :
      spec.shape === "supercar" ? { width: 1.9, length: 3.85, height: .56, cab: 1.25 } :
      spec.shape === "muscle" ? { width: 1.95, length: 3.9, height: .68, cab: 1.4 } :
      { width: 1.82, length: 3.55, height: .68, cab: 1.78 };
    const box = (x, y, z, w, h, d, material, cast = true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; root.add(mesh); return mesh;
    };
    box(0, .64, 0, size.width, size.height, size.length, bodyMaterial);
    box(0, .91, -size.length * .3, size.width * .96, .22, size.length * .39, bodyMaterial);
    const roofLength = spec.shape === "hatch" ? 1.45 : size.cab;
    box(0, 1.16, .38, size.width * .75, .72, roofLength, bodyMaterial);
    box(0, 1.19, -.53, size.width * .78, .59, .91, glassMaterial, false);
    box(0, 1.2, .92, size.width * .78, .56, .8, glassMaterial, false);
    if (spec.shape === "truck") {
      box(0, .82, 1.35, size.width * .91, .33, 1.06, bodyMaterial);
      box(0, .85, 1.39, size.width * .8, .08, .88, darkMaterial);
    }
    if (["sport", "supercar", "muscle"].includes(spec.shape)) box(0, 1.35, 1.43, 1.5, .08, .12, darkMaterial);
    box(0, .58, -size.length / 2 - .035, .84, .29, .08, chromeMaterial);
    box(0, .58, size.length / 2 + .045, .7, .23, .06, chromeMaterial);
    box(0, .62, -size.length / 2 - .09, .31, .12, .03, darkMaterial);
    const plate = document.createElement("canvas"); plate.width = 512; plate.height = 128;
    const context = plate.getContext("2d");
    context.fillStyle = "#edf1e9"; context.fillRect(0, 0, 512, 128);
    context.fillStyle = "#1b2833"; context.font = "bold 49px system-ui"; context.textAlign = "center"; context.textBaseline = "middle";
    const plateText = String(driverName || "DRIVER").trim().toUpperCase().slice(0, 12) || "DRIVER";
    context.fillText(plateText, 256, 65, 485);
    const plateTexture = new THREE.CanvasTexture(plate); plateTexture.colorSpace = THREE.SRGBColorSpace;
    const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(.29, .073), new THREE.MeshBasicMaterial({ map: plateTexture }));
    plateFace.position.set(0, .62, size.length / 2 + .081); root.add(plateFace);
    const badgeCanvas = document.createElement("canvas"); badgeCanvas.width = 256; badgeCanvas.height = 64;
    const badgeContext = badgeCanvas.getContext("2d");
    badgeContext.fillStyle = "#eef2f5"; badgeContext.font = "bold 42px system-ui";
    badgeContext.textAlign = "center"; badgeContext.textBaseline = "middle";
    badgeContext.fillText(spec.name.split(/\s+/)[0].toUpperCase(), 128, 33, 245);
    const badgeTexture = new THREE.CanvasTexture(badgeCanvas); badgeTexture.colorSpace = THREE.SRGBColorSpace;
    const badgeFace = new THREE.Mesh(new THREE.PlaneGeometry(.46, .09), new THREE.MeshBasicMaterial({ map: badgeTexture }));
    badgeFace.position.set(0, .91, size.length / 2 + .081); root.add(badgeFace);
    for (const side of [-1, 1]) {
      box(side * .61, .73, -size.length / 2 - .03, .42, .21, .07, headlightMaterial);
      box(side * .62, .72, size.length / 2 + .035, .38, .2, .06, tailMaterial);
    }
    const wheels = [];
    for (const side of [-1, 1]) for (const z of [-size.length * .34, size.length * .33]) {
      const wheel = new THREE.Group(); wheel.position.set(side * .93, .39, z); root.add(wheel);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(.39, .39, .24, 24), darkMaterial);
      tire.rotation.z = Math.PI / 2; tire.castShadow = true; wheel.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .26, 12), chromeMaterial);
      rim.rotation.z = Math.PI / 2; wheel.add(rim);
      wheels.push(wheel);
    }
    root.userData.wheels = wheels;
    root.userData.spec = spec;
    root.userData.bodyMaterial = bodyMaterial;
    return root;
  }

  window.AcademyCarBuilder = { starterCars, popularModels: [...new Set(popularModels)], describe, build };
})();
