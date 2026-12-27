(() => {
  "use strict";

  const STORAGE_KEY = "little-by-little.v1";
  const sceneNames = ["Aurora night", "Ocean sunset", "Quiet galaxy", "Cherry blossoms", "Lantern evening", "Mountain dawn"];
  const form = document.getElementById("practice-form");
  const noteInput = document.getElementById("practice-note");
  const charCount = document.getElementById("char-count");
  const finishButton = document.getElementById("finish-button");
  const formHint = document.getElementById("form-hint");
  const rewardSection = document.getElementById("reward-section");
  const rewardTitle = document.getElementById("reward-title");
  const rewardSubtitle = document.getElementById("reward-subtitle");
  const rewardFootnote = document.getElementById("reward-footnote");
  const scratchCard = document.getElementById("scratch-card");
  const sceneCanvas = document.getElementById("scene-canvas");
  const scratchCanvas = document.getElementById("scratch-canvas");
  const scratchCaption = document.getElementById("scratch-caption");
  const revealedLabel = document.getElementById("revealed-label");
  const galleryGrid = document.getElementById("gallery-grid");
  const emptyGallery = document.getElementById("empty-gallery");
  const galleryCount = document.getElementById("gallery-count");
  const collectionCount = document.getElementById("collection-count");
  const streakCount = document.getElementById("streak-count");
  const toast = document.getElementById("toast");
  const scratchContext = scratchCanvas.getContext("2d", { willReadFrequently: true });

  let state = loadState();
  let activeToast;
  let isScratching = false;
  let movesSinceCheck = 0;
  let cardResolved = false;
  let lastPoint = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      const entries = Array.isArray(saved.entries) ? saved.entries.filter(item =>
        item && typeof item.note === "string" && typeof item.date === "string"
      ) : [];
      const unlocked = Array.isArray(saved.unlocked) ? saved.unlocked.filter(item =>
        item && typeof item.id === "string" && Number.isInteger(item.scene) && item.scene >= 0 && item.scene < sceneNames.length
      ) : [];
      const pending = saved.pending && typeof saved.pending.id === "string" &&
        Number.isInteger(saved.pending.scene) && saved.pending.scene >= 0 && saved.pending.scene < sceneNames.length
        ? saved.pending : null;
      return { entries, unlocked, pending };
    } catch (error) {
      showToast("Saved data could not be read. A fresh collection will start on this device.");
      return { entries: [], unlocked: [], pending: null };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      showToast("This browser could not save your update. Check that site storage is available.");
      return false;
    }
  }

  function localDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function calculateStreak() {
    const days = new Set(state.entries.map(entry => entry.date));
    let cursor = new Date();
    if (!days.has(localDate(cursor))) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (days.has(localDate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(activeToast);
    activeToast = window.setTimeout(() => { toast.hidden = true; }, 4400);
  }

  function updateSummary() {
    streakCount.textContent = String(calculateStreak());
    const count = state.unlocked.length;
    collectionCount.textContent = String(count);
    galleryCount.textContent = count
      ? `${count} ${count === 1 ? "moment" : "moments"} you made, kept close.`
      : "A growing shelf of moments you made.";
    emptyGallery.hidden = count > 0;
  }

  function configureCanvas(canvas, context) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width: bounds.width, height: bounds.height, dpr };
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function makeScene(context, width, height, index, seed) {
    const random = seededRandom(seed);
    const g = context.createLinearGradient(0, 0, width * .7, height);
    const palettes = [
      ["#172c45", "#3b6070", "#be997f"],
      ["#f3b88f", "#e97f71", "#465e72"],
      ["#111b36", "#4b466f", "#b9818b"],
      ["#a9c7bc", "#e3b0a7", "#f4d8b8"],
      ["#29394b", "#9d6570", "#e3a873"],
      ["#879c93", "#e7b796", "#f5dfb9"]
    ][index];
    g.addColorStop(0, palettes[0]);
    g.addColorStop(.58, palettes[1]);
    g.addColorStop(1, palettes[2]);
    context.fillStyle = g;
    context.fillRect(0, 0, width, height);
    context.save();

    const glow = context.createRadialGradient(width * .68, height * .32, 1, width * .68, height * .32, width * .56);
    glow.addColorStop(0, "rgba(255,239,204,.42)");
    glow.addColorStop(1, "rgba(255,239,204,0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    if (index === 0) {
      for (let band = 0; band < 4; band += 1) {
        context.beginPath();
        const base = height * (.2 + band * .115);
        for (let x = -20; x <= width + 20; x += 8) {
          const y = base + Math.sin(x / width * Math.PI * 2 + band * .8) * height * .075
            + Math.sin(x / width * Math.PI * 4 + band) * height * .025;
          if (x === -20) context.moveTo(x, y); else context.lineTo(x, y);
        }
        context.lineWidth = height * .11;
        context.strokeStyle = ["rgba(119,205,172,.15)", "rgba(194,197,143,.16)", "rgba(114,178,195,.14)", "rgba(197,154,177,.13)"][band];
        context.lineCap = "round";
        context.stroke();
      }
      drawStars(context, width, height, random, 65);
      hills(context, width, height, "#182c3a", height * .78, .1, random);
      hills(context, width, height, "#233c45", height * .85, .09, random);
    } else if (index === 1) {
      const sunX = width * .72;
      const sunY = height * .42;
      context.beginPath();
      context.arc(sunX, sunY, height * .16, 0, Math.PI * 2);
      context.fillStyle = "#ffe1aa";
      context.fill();
      context.fillStyle = "rgba(255,231,186,.3)";
      context.fillRect(0, height * .63, width, height * .015);
      for (let i = 0; i < 5; i += 1) {
        context.beginPath();
        context.moveTo(0, height * (.68 + i * .06));
        context.quadraticCurveTo(width * .5, height * (.64 + i * .07), width, height * (.69 + i * .06));
        context.strokeStyle = `rgba(255,225,195,${.35 - i * .045})`;
        context.lineWidth = Math.max(1, height * .009);
        context.stroke();
      }
      hills(context, width, height, "#536578", height * .84, .04, random);
      hills(context, width, height, "#344b5a", height * .91, .04, random);
    } else if (index === 2) {
      drawStars(context, width, height, random, 130);
      context.beginPath();
      context.ellipse(width * .53, height * .52, width * .48, height * .14, -.47, 0, Math.PI * 2);
      context.strokeStyle = "rgba(246,205,190,.23)";
      context.lineWidth = height * .06;
      context.stroke();
      context.beginPath();
      context.arc(width * .52, height * .46, height * .085, 0, Math.PI * 2);
      context.fillStyle = "#f4d9c4";
      context.fill();
      context.beginPath();
      context.arc(width * .55, height * .44, height * .084, 0, Math.PI * 2);
      context.fillStyle = "#555075";
      context.fill();
      drawStars(context, width, height, random, 90);
    } else if (index === 3) {
      hills(context, width, height, "#879f91", height * .77, .05, random);
      hills(context, width, height, "#5e7d70", height * .91, .045, random);
      for (let i = 0; i < 42; i += 1) {
        const x = random() * width;
        const y = random() * height * .7;
        const r = 1 + random() * height * .012;
        context.beginPath();
        context.ellipse(x, y, r * 1.35, r * .8, random() * Math.PI, 0, Math.PI * 2);
        context.fillStyle = i % 3 ? "rgba(255,229,226,.82)" : "rgba(245,194,198,.88)";
        context.fill();
      }
      context.strokeStyle = "#594f48";
      context.lineWidth = height * .018;
      context.beginPath();
      context.moveTo(width * .2, height);
      context.quadraticCurveTo(width * .4, height * .7, width * .3, height * .27);
      context.moveTo(width * .32, height * .53);
      context.quadraticCurveTo(width * .48, height * .34, width * .55, height * .25);
      context.stroke();
    } else if (index === 4) {
      hills(context, width, height, "#283a50", height * .82, .035, random);
      hills(context, width, height, "#1c2d40", height * .94, .03, random);
      drawStars(context, width, height, random, 55);
      for (let i = 0; i < 7; i += 1) {
        const x = width * (.12 + random() * .76);
        const y = height * (.2 + random() * .53);
        const r = height * (.016 + random() * .015);
        const lantern = context.createRadialGradient(x, y, 0, x, y, r * 3);
        lantern.addColorStop(0, "rgba(255,223,160,.8)");
        lantern.addColorStop(1, "rgba(255,180,118,0)");
        context.fillStyle = lantern;
        context.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
        context.beginPath();
        context.ellipse(x, y, r * .72, r, 0, 0, Math.PI * 2);
        context.fillStyle = "#ffc987";
        context.fill();
        context.fillStyle = "rgba(255,250,227,.65)";
        context.fillRect(x - r * .5, y - r * .7, r, r * .13);
      }
    } else {
      context.beginPath();
      context.arc(width * .73, height * .27, height * .105, 0, Math.PI * 2);
      context.fillStyle = "#fff0cb";
      context.fill();
      hills(context, width, height, "#6a887d", height * .79, .06, random);
      hills(context, width, height, "#476d64", height * .89, .055, random);
      hills(context, width, height, "#31564f", height * .99, .045, random);
      context.beginPath();
      context.moveTo(width * .45, height);
      context.quadraticCurveTo(width * .61, height * .78, width * .72, height * .84);
      context.quadraticCurveTo(width * .82, height * .9, width, height * .74);
      context.lineTo(width, height);
      context.closePath();
      context.fillStyle = "rgba(238,207,167,.62)";
      context.fill();
    }

    context.restore();
    const vignette = context.createRadialGradient(width * .5, height * .46, width * .2, width * .5, height * .5, width * .75);
    vignette.addColorStop(.45, "rgba(12,21,30,0)");
    vignette.addColorStop(1, "rgba(12,21,30,.25)");
    context.fillStyle = vignette;
    context.fillRect(0, 0, width, height);
  }

  function drawStars(context, width, height, random, count) {
    for (let i = 0; i < count; i += 1) {
      const x = random() * width;
      const y = random() * height * .8;
      const radius = .5 + random() * 1.2;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(255,245,222,${.35 + random() * .55})`;
      context.fill();
    }
  }

  function hills(context, width, height, color, baseline, amplitude, random) {
    context.beginPath();
    context.moveTo(0, height);
    context.lineTo(0, baseline);
    for (let x = 0; x <= width; x += width / 8) {
      context.lineTo(x, baseline - height * amplitude * random());
    }
    context.lineTo(width, height);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }

  function drawScene(canvas, index, seed) {
    const context = canvas.getContext("2d");
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeScene(context, bounds.width, bounds.height, index, seed);
  }

  function paintScratchCover() {
    const size = configureCanvas(scratchCanvas, scratchContext);
    if (!size) return;
    scratchContext.globalCompositeOperation = "source-over";
    const cover = scratchContext.createLinearGradient(0, 0, size.width, size.height);
    cover.addColorStop(0, "#c4c6bc");
    cover.addColorStop(.45, "#9fa99e");
    cover.addColorStop(1, "#bec4b9");
    scratchContext.fillStyle = cover;
    scratchContext.fillRect(0, 0, size.width, size.height);
    const shine = scratchContext.createLinearGradient(0, 0, size.width, size.height);
    shine.addColorStop(0, "rgba(255,255,255,.27)");
    shine.addColorStop(.5, "rgba(255,255,255,0)");
    shine.addColorStop(1, "rgba(255,255,255,.16)");
    scratchContext.fillStyle = shine;
    scratchContext.fillRect(0, 0, size.width, size.height);
    const random = seededRandom(state.pending ? state.pending.seed + 11 : 11);
    for (let i = 0; i < 800; i += 1) {
      const x = random() * size.width;
      const y = random() * size.height;
      scratchContext.fillStyle = i % 2 ? "rgba(255,255,255,.12)" : "rgba(69,83,74,.07)";
      scratchContext.fillRect(x, y, 1.2, 1.2);
    }
    scratchContext.globalCompositeOperation = "source-over";
  }

  function preparePendingCard() {
    if (!state.pending || cardResolved) return;
    rewardSection.hidden = false;
    rewardTitle.textContent = "A little surprise, just for you.";
    rewardSubtitle.textContent = "Scratch with your finger or mouse to uncover it.";
    rewardFootnote.innerHTML = '<span aria-hidden="true">✦</span> Keep going — your next little moment is waiting.';
    scratchCanvas.classList.remove("is-revealed");
    scratchCanvas.style.opacity = "";
    scratchCanvas.style.pointerEvents = "";
    scratchCanvas.style.cursor = "crosshair";
    scratchCaption.hidden = false;
    revealedLabel.hidden = true;
    scratchCard.dataset.scene = String(state.pending.scene);
    requestAnimationFrame(() => {
      drawScene(sceneCanvas, state.pending.scene, state.pending.seed);
      paintScratchCover();
    });
  }

  function revealRatio() {
    const pixels = scratchContext.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
    const stride = 4 * 12;
    let total = 0;
    let clear = 0;
    for (let i = 3; i < pixels.length; i += stride) {
      total += 1;
      if (pixels[i] < 128) clear += 1;
    }
    return clear / total;
  }

  function checkRevealThreshold() {
    if (state.pending && !cardResolved && revealRatio() >= .5) resolveCard();
  }

  function resolveCard() {
    if (!state.pending || cardResolved) return;
    cardResolved = true;
    const card = state.pending;
    state.unlocked.unshift({ id: card.id, scene: card.scene, seed: card.seed, date: card.date, note: card.note });
    state.pending = null;
    saveState();
    scratchCanvas.classList.add("is-revealed");
    scratchCanvas.style.pointerEvents = "none";
    scratchCaption.hidden = true;
    revealedLabel.hidden = false;
    rewardTitle.textContent = "You made a little space for wonder.";
    rewardSubtitle.textContent = "This picture is yours to keep.";
    rewardFootnote.innerHTML = `<span aria-hidden="true">✦</span> ${sceneNames[card.scene]} · added to your collection`;
    renderGallery();
    updateSummary();
    finishButton.disabled = false;
    noteInput.disabled = false;
  }

  function makeGalleryItem(item) {
    const article = document.createElement("article");
    article.className = "gallery-item";
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", sceneNames[item.scene]);
    canvas.width = 480;
    canvas.height = 330;
    makeScene(canvas.getContext("2d"), canvas.width, canvas.height, item.scene, item.seed);
    const info = document.createElement("div");
    info.className = "gallery-item-info";
    const name = document.createElement("strong");
    name.textContent = sceneNames[item.scene];
    const date = document.createElement("time");
    date.dateTime = item.date;
    date.textContent = formatDate(item.date);
    info.append(name, date);
    article.append(canvas, info);
    return article;
  }

  function formatDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
  }

  function renderGallery() {
    galleryGrid.replaceChildren(...state.unlocked.map(makeGalleryItem));
  }

  function chooseScene() {
    const priorScene = state.unlocked.length ? state.unlocked[0].scene : null;
    let options = sceneNames.map((_, index) => index).filter(index => index !== priorScene);
    if (!options.length) options = sceneNames.map((_, index) => index);
    return options[Math.floor(Math.random() * options.length)];
  }

  noteInput.addEventListener("input", () => {
    charCount.textContent = `${noteInput.value.length} / 240`;
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const note = noteInput.value.trim();
    if (!note) {
      noteInput.focus();
      return;
    }
    if (state.pending) {
      showToast("Scratch your current card to reveal your picture before starting another.");
      return;
    }
    const now = new Date();
    const seed = Math.floor(Math.random() * 0x7fffffff);
    const card = {
      id: `${now.getTime()}-${seed}`,
      scene: chooseScene(),
      seed,
      date: localDate(now),
      note
    };
    state.entries.push({ date: card.date, note });
    state.pending = card;
    cardResolved = false;
    saveState();
    updateSummary();
    preparePendingCard();
    finishButton.disabled = true;
    noteInput.disabled = true;
    formHint.textContent = "Reveal your current picture before starting another practice.";
    noteInput.value = "";
    charCount.textContent = "0 / 240";
    rewardSection.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  function eventPoint(event) {
    const bounds = scratchCanvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  scratchCanvas.addEventListener("pointerdown", event => {
    if (!state.pending || cardResolved) return;
    event.preventDefault();
    isScratching = true;
    movesSinceCheck = 0;
    lastPoint = eventPoint(event);
    scratchCanvas.setPointerCapture(event.pointerId);
    scratchContext.globalCompositeOperation = "destination-out";
    scratchContext.beginPath();
    scratchContext.arc(lastPoint.x, lastPoint.y, 22, 0, Math.PI * 2);
    scratchContext.fill();
  });

  scratchCanvas.addEventListener("pointermove", event => {
    if (!isScratching || !lastPoint) return;
    event.preventDefault();
    const point = eventPoint(event);
    scratchContext.globalCompositeOperation = "destination-out";
    scratchContext.beginPath();
    scratchContext.moveTo(lastPoint.x, lastPoint.y);
    scratchContext.lineTo(point.x, point.y);
    scratchContext.lineCap = "round";
    scratchContext.lineJoin = "round";
    scratchContext.lineWidth = 44;
    scratchContext.stroke();
    lastPoint = point;
    movesSinceCheck += 1;
    if (movesSinceCheck >= 4) {
      movesSinceCheck = 0;
      checkRevealThreshold();
    }
  });

  function stopScratching() {
    if (isScratching) checkRevealThreshold();
    isScratching = false;
    lastPoint = null;
  }
  scratchCanvas.addEventListener("pointerup", stopScratching);
  scratchCanvas.addEventListener("pointercancel", stopScratching);
  scratchCanvas.addEventListener("lostpointercapture", stopScratching);

  window.addEventListener("resize", () => {
    if (state.pending && !cardResolved) preparePendingCard();
    if (state.unlocked.length) renderGallery();
  });

  renderGallery();
  updateSummary();
  if (state.pending) preparePendingCard();
  if (state.pending) {
    finishButton.disabled = true;
    noteInput.disabled = true;
    formHint.textContent = "Reveal your current picture before starting another practice.";
  }
})();
