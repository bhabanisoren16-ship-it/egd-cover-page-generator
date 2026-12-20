(() => {
  "use strict";

  const STORAGE_KEY = "egdl_cover_form_v5";
  const DEFAULT_SUBJECT_TITLE = "SUBJECT NAME";
  const DEFAULT_SCHOOL_NAME = "SCHOOL NAME";

  const DEFAULTS = Object.freeze({
    subjectName: "",
    teacherName: "",
    school: "",
    studentName: "",
    regNo: "",
    branch: "",
    semester: "",
    section: "",
    group: ""
  });

  const SCHOOL_SUGGESTIONS = [
    "SCHOOL OF MECHANICAL SCIENCES",
    "SCHOOL OF INFRASTRUCTURE AND PLANNING"
  ];

  // DOM Elements
  const subjectInput = document.getElementById("input-subject");
  const teacherInput = document.getElementById("input-teacher");
  const schoolInput = document.getElementById("input-school");
  const nameInput = document.getElementById("input-name");
  const regNoInput = document.getElementById("input-regno");
  const branchInput = document.getElementById("input-branch");
  const semesterSelect = document.getElementById("input-semester");
  const sectionInput = document.getElementById("input-section");
  const groupInput = document.getElementById("input-group");

  const schoolCombobox = document.getElementById("school-combobox");
  const schoolToggleBtn = document.getElementById("school-toggle");
  const schoolListbox = document.getElementById("school-listbox");

  const previewSubject = document.getElementById("preview-subject");
  const previewTeacher = document.getElementById("preview-teacher");
  const previewSchool = document.getElementById("preview-school");
  const previewName = document.getElementById("preview-name");
  const previewRegNo = document.getElementById("preview-regno");
  const previewBranch = document.getElementById("preview-branch");
  const previewSemester = document.getElementById("preview-semester");
  const rowSection = document.getElementById("row-section");
  const previewSection = document.getElementById("preview-section");
  const rowGroup = document.getElementById("row-group");
  const previewGroup = document.getElementById("preview-group");

  const coverLogo = document.getElementById("cover-logo");
  const previewPanel = document.querySelector(".preview-panel");
  const previewViewport = document.getElementById("preview-viewport");
  const scaleWrapper = document.getElementById("a1-scale-wrapper");
  const a1Sheet = document.getElementById("a1-sheet");

  const resetBtn = document.getElementById("btn-reset");
  const downloadPdfBtn = document.getElementById("btn-download-pdf");
  const printBtn = document.getElementById("btn-print");
  const statusEl = document.getElementById("status-message");

  const zoomOutBtn = document.getElementById("btn-zoom-out");
  const zoomInBtn = document.getElementById("btn-zoom-in");
  const zoomFitBtn = document.getElementById("btn-zoom-fit");
  const zoomValueEl = document.getElementById("zoom-value");

  const MIN_ZOOM = 0.07;
  const MAX_ZOOM = 1.0;
  let manualZoom = null;
  let currentScale = 0.29;
  let statusTimer = null;

  function setStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.style.color = isError ? "#fca5a5" : "#a5b4fc";
    if (statusTimer) clearTimeout(statusTimer);
    if (message) {
      statusTimer = setTimeout(() => {
        statusEl.textContent = "";
      }, 3500);
    }
  }

  function initLockedLogo() {
    if (coverLogo && typeof window.OUTR_LOGO_DATA_URI === "string" && window.OUTR_LOGO_DATA_URI.startsWith("data:image/")) {
      coverLogo.src = window.OUTR_LOGO_DATA_URI;
    }
  }

  function uppercasePreserveCaret(input) {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const upper = input.value.toUpperCase();
    if (input.value !== upper) {
      input.value = upper;
      if (typeof start === "number" && typeof end === "number") {
        input.setSelectionRange(start, end);
      }
    }
  }

  function getFormState() {
    return {
      subjectName: subjectInput.value,
      teacherName: teacherInput.value,
      school: schoolInput.value,
      studentName: nameInput.value,
      regNo: regNoInput.value,
      branch: branchInput.value,
      semester: semesterSelect.value,
      section: sectionInput.value,
      group: groupInput.value
    };
  }

  function applyFormState(state) {
    subjectInput.value = (state.subjectName ?? DEFAULTS.subjectName).toUpperCase();
    teacherInput.value = (state.teacherName ?? DEFAULTS.teacherName).toUpperCase();
    schoolInput.value = (state.school ?? DEFAULTS.school).toUpperCase();
    nameInput.value = (state.studentName ?? DEFAULTS.studentName).toUpperCase();
    regNoInput.value = (state.regNo ?? DEFAULTS.regNo).toUpperCase();
    branchInput.value = (state.branch ?? DEFAULTS.branch).toUpperCase();
    semesterSelect.value = state.semester ?? DEFAULTS.semester;
    sectionInput.value = (state.section ?? DEFAULTS.section).toUpperCase();
    groupInput.value = (state.group ?? DEFAULTS.group).toUpperCase();
    updatePreview();
  }

  function saveToStorage(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      const parsed = JSON.parse(raw);
      return {
        subjectName: typeof parsed.subjectName === "string" ? parsed.subjectName : DEFAULTS.subjectName,
        teacherName: typeof parsed.teacherName === "string" ? parsed.teacherName : DEFAULTS.teacherName,
        school: typeof parsed.school === "string" ? parsed.school : DEFAULTS.school,
        studentName: typeof parsed.studentName === "string" ? parsed.studentName : DEFAULTS.studentName,
        regNo: typeof parsed.regNo === "string" ? parsed.regNo : DEFAULTS.regNo,
        branch: typeof parsed.branch === "string" ? parsed.branch : DEFAULTS.branch,
        semester: typeof parsed.semester === "string" ? parsed.semester : DEFAULTS.semester,
        section: typeof parsed.section === "string" ? parsed.section : DEFAULTS.section,
        group: typeof parsed.group === "string" ? parsed.group : DEFAULTS.group
      };
    } catch (_) {
      return { ...DEFAULTS };
    }
  }

  function renderSemesterValue(targetEl, semValue) {
    targetEl.textContent = "";
    const match = String(semValue || "").match(/^(\d+)(st|nd|rd|th)$/i);
    if (!match) {
      targetEl.textContent = semValue || "";
      return;
    }
    targetEl.appendChild(document.createTextNode(match[1]));
    const sup = document.createElement("sup");
    sup.textContent = match[2].toLowerCase();
    targetEl.appendChild(sup);
  }

  function toggleDetailRow(rowEl, valueEl, text) {
    if (rowEl) {
      rowEl.hidden = !text;
    }
    valueEl.textContent = text;
  }

  const borderFrameEl = a1Sheet ? a1Sheet.querySelector(".a1-border-frame") : null;
  const coverBottomEl = a1Sheet ? a1Sheet.querySelector(".cover-bottom") : null;
  const leftColEl = a1Sheet ? a1Sheet.querySelector(".cover-col-left") : null;
  const rightColEl = a1Sheet ? a1Sheet.querySelector(".cover-col-right") : null;
  const studentDetailsEl = a1Sheet ? a1Sheet.querySelector(".student-details") : null;

  function fitPreviewTextOverflow() {
    if (!a1Sheet || !borderFrameEl || !coverBottomEl) return;

    // Reset any prior dynamic font/gap overrides
    if (previewSubject) previewSubject.style.fontSize = "";
    if (previewTeacher) previewTeacher.style.fontSize = "";
    if (previewSchool) previewSchool.style.fontSize = "";
    if (studentDetailsEl) studentDetailsEl.style.gap = "";
    a1Sheet.querySelectorAll(".detail-line").forEach((el) => {
      el.style.fontSize = "";
    });

    const sheetScale = a1Sheet.getBoundingClientRect().width / 841;
    if (!sheetScale || !Number.isFinite(sheetScale)) return;

    // Prevent long multi-line subject titles from overlapping Submitted To / By
    if (previewSubject) {
      let subjectPt = 62.1;
      const minSubjectPt = 40;
      const gapPx = 4 * sheetScale;
      while (subjectPt > minSubjectPt) {
        const sRect = previewSubject.getBoundingClientRect();
        const bRect = coverBottomEl.getBoundingClientRect();
        if (sRect.bottom + gapPx <= bRect.top) break;
        subjectPt -= 2.5;
        previewSubject.style.fontSize = `${subjectPt}pt`;
      }
    }

    // Prevent long left/right column fields from overflowing past bottom border
    const frameBottom = borderFrameEl.getBoundingClientRect().bottom - 5 * sheetScale;
    if (leftColEl && leftColEl.getBoundingClientRect().bottom > frameBottom) {
      let leftPt = 46.6;
      while (leftPt > 34 && leftColEl.getBoundingClientRect().bottom > frameBottom) {
        leftPt -= 2;
        if (previewTeacher) previewTeacher.style.fontSize = `${leftPt}pt`;
        if (previewSchool) previewSchool.style.fontSize = `${leftPt}pt`;
      }
    }

    if (rightColEl && rightColEl.getBoundingClientRect().bottom > frameBottom) {
      if (studentDetailsEl) {
        studentDetailsEl.style.gap = "5mm";
      }
      let rightPt = 46.6;
      const detailLines = a1Sheet.querySelectorAll(".detail-line");
      while (rightPt > 34 && rightColEl.getBoundingClientRect().bottom > frameBottom) {
        rightPt -= 2;
        detailLines.forEach((el) => {
          el.style.fontSize = `${rightPt}pt`;
        });
      }
    }
  }

  function updatePreview() {
    const subject = subjectInput.value.trim().toUpperCase();
    const teacher = teacherInput.value.trim().toUpperCase();
    const school = schoolInput.value.trim().toUpperCase();
    const student = nameInput.value.trim().toUpperCase();
    const regNo = regNoInput.value.trim().toUpperCase();
    const branch = branchInput.value.trim().toUpperCase();
    const semester = semesterSelect.value;
    const section = sectionInput.value.trim().toUpperCase();
    const group = groupInput.value.trim().toUpperCase();

    semesterSelect.classList.toggle("is-placeholder", !semester);

    if (previewSubject) {
      previewSubject.textContent = subject || DEFAULT_SUBJECT_TITLE;
    }
    toggleDetailRow(previewTeacher, previewTeacher, teacher);
    if (previewSchool) {
      previewSchool.textContent = school || DEFAULT_SCHOOL_NAME;
    }
    previewName.textContent = student;
    previewRegNo.textContent = regNo;
    previewBranch.textContent = branch;
    renderSemesterValue(previewSemester, semester);
    toggleDetailRow(rowSection, previewSection, section);
    toggleDetailRow(rowGroup, previewGroup, group);
    fitPreviewTextOverflow();
  }

  function handleFieldInput(event) {
    const target = event.target;
    if (target.tagName === "INPUT") {
      uppercasePreserveCaret(target);
    }
    updatePreview();
    saveToStorage(getFormState());
  }

  /** Wire up a reusable text-input + suggestion-menu combobox. */
  function setupCombobox({ input, combobox, toggleBtn, listbox, suggestions, openOnFocus = false }) {
    let activeIndex = -1;

    function getOptions() {
      return Array.from(listbox.querySelectorAll(".combobox-option"));
    }

    function highlightOption(index) {
      const options = getOptions();
      if (!options.length) {
        activeIndex = -1;
        return;
      }
      activeIndex = ((index % options.length) + options.length) % options.length;
      options.forEach((opt, i) => {
        opt.setAttribute("aria-selected", i === activeIndex ? "true" : "false");
      });
    }

    function selectItem(item) {
      input.value = item;
      closeMenu();
      updatePreview();
      saveToStorage(getFormState());
    }

    function renderOptions(filterText = "") {
      const query = filterText.trim().toUpperCase();
      const items = query
        ? suggestions.filter((item) => item.includes(query))
        : suggestions;

      listbox.innerHTML = "";
      activeIndex = -1;
      const listToRender = items.length > 0 ? items : suggestions;

      listToRender.forEach((item, idx) => {
        const li = document.createElement("li");
        li.className = "combobox-option";
        li.setAttribute("role", "option");
        const isCurrent = item === input.value.trim().toUpperCase();
        if (isCurrent) activeIndex = idx;
        li.setAttribute("aria-selected", isCurrent ? "true" : "false");
        li.textContent = item;
        li.addEventListener("mousedown", (e) => {
          // mousedown fires before blur so selection registers reliably
          e.preventDefault();
          selectItem(item);
        });
        listbox.appendChild(li);
      });
    }

    function openMenu(showAll = false) {
      renderOptions(showAll ? "" : input.value);
      listbox.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }

    function closeMenu() {
      listbox.hidden = true;
      activeIndex = -1;
      input.setAttribute("aria-expanded", "false");
    }

    toggleBtn.addEventListener("click", () => {
      if (listbox.hidden) {
        openMenu(true);
        input.focus();
      } else {
        closeMenu();
      }
    });

    if (openOnFocus) {
      input.addEventListener("focus", () => openMenu(true));
      input.addEventListener("click", () => {
        if (listbox.hidden) openMenu(true);
      });
    }

    input.addEventListener("input", (e) => {
      handleFieldInput(e);
      if (!listbox.hidden) {
        renderOptions(input.value);
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (listbox.hidden) {
          openMenu(true);
          highlightOption(activeIndex >= 0 ? activeIndex : 0);
        } else {
          highlightOption(activeIndex + 1);
        }
      } else if (e.key === "ArrowUp" && !listbox.hidden) {
        e.preventDefault();
        highlightOption(activeIndex <= 0 ? getOptions().length - 1 : activeIndex - 1);
      } else if (e.key === "Enter" && !listbox.hidden && activeIndex >= 0) {
        const opt = getOptions()[activeIndex];
        if (opt) {
          e.preventDefault();
          selectItem(opt.textContent);
        }
      } else if (e.key === "Escape" && !listbox.hidden) {
        e.preventDefault();
        closeMenu();
      }
    });

    combobox.addEventListener("focusout", (e) => {
      if (!combobox.contains(e.relatedTarget)) {
        closeMenu();
      }
    });

    document.addEventListener("click", (e) => {
      if (!combobox.contains(e.target)) {
        closeMenu();
      }
    });

    return { closeMenu };
  }

  const schoolMenu = setupCombobox({
    input: schoolInput,
    combobox: schoolCombobox,
    toggleBtn: schoolToggleBtn,
    listbox: schoolListbox,
    suggestions: SCHOOL_SUGGESTIONS,
    openOnFocus: true
  });

  // Live Responsive Scaling & Zoom Preview via CSS transform: scale(...)
  function getFitScale(sheetWidth, sheetHeight) {
    const styles = getComputedStyle(previewViewport);
    const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
    const padY = (parseFloat(styles.paddingTop) || 0) + (parseFloat(styles.paddingBottom) || 0);
    const availableWidth = Math.max(120, previewViewport.clientWidth - padX - 1);
    let scale = availableWidth / sheetWidth;

    if (previewViewport.clientHeight > 0) {
      const availableHeight = Math.max(120, previewViewport.clientHeight - padY - 1);
      scale = Math.min(scale, availableHeight / sheetHeight);
    }

    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
  }

  function updateZoomUi() {
    if (zoomValueEl) {
      zoomValueEl.textContent = `${Math.round(currentScale * 100)}%`;
    }
    if (zoomFitBtn) {
      zoomFitBtn.classList.toggle("is-active", manualZoom === null);
    }
    if (zoomOutBtn) {
      zoomOutBtn.disabled = currentScale <= MIN_ZOOM + 0.005;
    }
    if (zoomInBtn) {
      zoomInBtn.disabled = currentScale >= MAX_ZOOM - 0.005;
    }
    if (previewViewport) {
      const pannable = previewViewport.scrollWidth > previewViewport.clientWidth + 2 ||
        previewViewport.scrollHeight > previewViewport.clientHeight + 2;
      previewViewport.classList.toggle("is-pannable", pannable);
    }
  }

  function applyZoomKeepCenter(nextScale) {
    if (!previewViewport || !a1Sheet || !scaleWrapper) return;
    const prevWidth = previewViewport.scrollWidth;
    const prevHeight = previewViewport.scrollHeight;
    const centerXRatio = prevWidth > 0
      ? (previewViewport.scrollLeft + previewViewport.clientWidth / 2) / prevWidth
      : 0.5;
    const centerYRatio = prevHeight > 0
      ? (previewViewport.scrollTop + previewViewport.clientHeight / 2) / prevHeight
      : 0.5;

    manualZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextScale));
    updatePreviewScale();

    const newWidth = previewViewport.scrollWidth;
    const newHeight = previewViewport.scrollHeight;
    previewViewport.scrollLeft = Math.max(0, centerXRatio * newWidth - previewViewport.clientWidth / 2);
    previewViewport.scrollTop = Math.max(0, centerYRatio * newHeight - previewViewport.clientHeight / 2);
  }

  function updatePreviewScale() {
    if (!previewViewport || !a1Sheet || !scaleWrapper) return;

    // Read unscaled millimeter-derived dimensions (841mm x 594mm)
    const sheetWidth = a1Sheet.offsetWidth;
    const sheetHeight = a1Sheet.offsetHeight;
    if (!sheetWidth || !sheetHeight) return;

    const scale = manualZoom !== null
      ? Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, manualZoom))
      : getFitScale(sheetWidth, sheetHeight);

    currentScale = scale;
    a1Sheet.style.transform = `scale(${scale})`;
    scaleWrapper.style.width = `${Math.floor(sheetWidth * scale)}px`;
    scaleWrapper.style.height = `${Math.floor(sheetHeight * scale)}px`;
    if (manualZoom === null) {
      previewViewport.scrollLeft = 0;
      previewViewport.scrollTop = 0;
    }
    updateZoomUi();
  }

  function normalizeWinAnsiText(text) {
    return String(text || "")
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
      .replace(/[\u2010-\u2015\u2212]/g, "-")
      .replace(/\u2026/g, "...")
      .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, " ");
  }

  function isWinAnsiSafe(text) {
    return /^[\x00-\xFF]*$/.test(normalizeWinAnsiText(text));
  }

  function ptToMm(pt) {
    return (pt * 25.4) / 72;
  }

  function drawWrappedText(pdf, text, x, y, maxWidth, lineHeightMm, align = "left") {
    const lines = pdf.splitTextToSize(text, maxWidth);
    lines.forEach((line, idx) => {
      pdf.text(line, x, y + idx * lineHeightMm, { align, baseline: "top" });
    });
    return y + lines.length * lineHeightMm;
  }

  function getLogoDataUri() {
    if (coverLogo && coverLogo.src && coverLogo.src.startsWith("data:image/")) {
      return coverLogo.src;
    }
    if (typeof window.OUTR_LOGO_DATA_URI === "string" && window.OUTR_LOGO_DATA_URI.startsWith("data:image/")) {
      return window.OUTR_LOGO_DATA_URI;
    }
    if (coverLogo && coverLogo.complete && coverLogo.naturalWidth > 0) {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = coverLogo.naturalWidth;
        canvas.height = coverLogo.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(coverLogo, 0, 0);
          return canvas.toDataURL("image/jpeg", 0.98);
        }
      } catch (_) {
        // Ignore tainted canvas errors
      }
    }
    return null;
  }

  let carlitoFontCache = null;
  let carlitoFontPromise = null;

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunks = [];
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK)));
    }
    return btoa(chunks.join(""));
  }

  function loadCarlitoFonts() {
    if (carlitoFontCache) return Promise.resolve(carlitoFontCache);
    if (carlitoFontPromise) return carlitoFontPromise;
    carlitoFontPromise = Promise.all([
      fetch("vendor/fonts/Carlito-Regular.ttf").then((r) => {
        if (!r.ok) throw new Error(`Font fetch failed: ${r.status}`);
        return r.arrayBuffer();
      }),
      fetch("vendor/fonts/Carlito-Bold.ttf").then((r) => {
        if (!r.ok) throw new Error(`Font fetch failed: ${r.status}`);
        return r.arrayBuffer();
      })
    ])
      .then(([regBuf, boldBuf]) => {
        carlitoFontCache = {
          regular: arrayBufferToBase64(regBuf),
          bold: arrayBufferToBase64(boldBuf)
        };
        return carlitoFontCache;
      })
      .catch(() => null);
    return carlitoFontPromise;
  }

  function buildVectorPdf(pdf, fontCache = carlitoFontCache) {
    const PAGE_W = 841;
    const PAGE_H = 594;
    const MARGIN = 24;
    const CONTENT_MAX_W = PAGE_W - 2 * (MARGIN + 16);

    let fontFamily = "helvetica";
    if (fontCache && fontCache.regular && fontCache.bold) {
      pdf.addFileToVFS("Carlito-Regular.ttf", fontCache.regular);
      pdf.addFont("Carlito-Regular.ttf", "Carlito", "normal");
      pdf.addFileToVFS("Carlito-Bold.ttf", fontCache.bold);
      pdf.addFont("Carlito-Bold.ttf", "Carlito", "bold");
      fontFamily = "Carlito";
    }

    // Pure white page & crisp vector outer border (1.6pt matching reference)
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, PAGE_W, PAGE_H, "F");
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(ptToMm(1.6));
    pdf.rect(MARGIN, MARGIN, PAGE_W - MARGIN * 2, PAGE_H - MARGIN * 2, "S");

    pdf.setTextColor(0, 0, 0);

    // Top Header (y = 81.5mm, y = 115.1mm)
    pdf.setFont(fontFamily, "bold");
    pdf.setFontSize(72.4);
    pdf.text("ODISHA UNIVERSITY OF TECHNOLOGY AND RESEARCH", PAGE_W / 2, 81.5, {
      align: "center",
      baseline: "top"
    });

    pdf.setFontSize(62.1);
    pdf.text("TECHNO CAMPUS, GHATIKIA, BHUBANESWAR", PAGE_W / 2, 115.1, {
      align: "center",
      baseline: "top"
    });

    // Circular OUTR Emblem (120mm x 123.5mm at y = 157.2mm)
    const logoSrc = getLogoDataUri();
    if (logoSrc && logoSrc.startsWith("data:image/")) {
      const imgFormat = logoSrc.startsWith("data:image/png") ? "PNG" : "JPEG";
      pdf.addImage(logoSrc, imgFormat, (PAGE_W - 120) / 2, 157.2, 120, 123.5, undefined, "NONE");
    }

    // Middle Subject Title (y = 297.0mm) with auto-fit to prevent column collision
    const colTopY = 354.7;
    const subjectText = normalizeWinAnsiText(subjectInput.value).trim().toUpperCase() || DEFAULT_SUBJECT_TITLE;
    pdf.setFont(fontFamily, "bold");
    let subjectPt = 62.1;
    pdf.setFontSize(subjectPt);
    while (subjectPt > 40) {
      const lines = pdf.splitTextToSize(subjectText, CONTENT_MAX_W);
      const subjectEndY = 297.0 + lines.length * ptToMm(subjectPt * 1.15);
      if (subjectEndY <= colTopY - 5) break;
      subjectPt -= 2.5;
      pdf.setFontSize(subjectPt);
    }
    drawWrappedText(pdf, subjectText, PAGE_W / 2, 297.0, CONTENT_MAX_W, ptToMm(subjectPt * 1.15), "center");

    // Bottom Two Columns matching reference proportions (x = 104.7mm & 492.2mm)
    const leftX = MARGIN + 80.7;
    const leftMaxW = 368;
    const rightX = leftX + leftMaxW + 19.5;
    const rightMaxW = PAGE_W - MARGIN - 12 - rightX;
    const headingLineMm = ptToMm(51.9 * 1.18);
    const frameBottomY = PAGE_H - MARGIN - 6;

    // Left Column: Submitted To (auto-fit inside bottom border)
    pdf.setFont(fontFamily, "bold");
    pdf.setFontSize(51.9);
    pdf.text("Submitted To:", leftX, colTopY, { baseline: "top" });

    const teacherText = normalizeWinAnsiText(teacherInput.value).trim().toUpperCase();
    const schoolText = normalizeWinAnsiText(schoolInput.value).trim().toUpperCase() || DEFAULT_SCHOOL_NAME;
    pdf.setFont(fontFamily, "normal");
    let leftPt = 46.6;
    while (leftPt > 34) {
      pdf.setFontSize(leftPt);
      const lineMm = ptToMm(leftPt * 1.18);
      const teacherLines = teacherText ? pdf.splitTextToSize(teacherText, leftMaxW).length : 0;
      const schoolLines = pdf.splitTextToSize(schoolText, leftMaxW).length;
      const endY = colTopY + headingLineMm + 5.5 + (teacherLines + schoolLines) * lineMm + (teacherText ? 3.5 : 0);
      if (endY <= frameBottomY) break;
      leftPt -= 2;
    }
    pdf.setFontSize(leftPt);
    const leftDetailMm = ptToMm(leftPt * 1.18);
    let leftY = colTopY + headingLineMm + 5.5;
    if (teacherText) {
      leftY = drawWrappedText(pdf, teacherText, leftX, leftY, leftMaxW, leftDetailMm) + 3.5;
    }
    drawWrappedText(pdf, schoolText, leftX, leftY, leftMaxW, leftDetailMm);

    // Right Column: Submitted By (auto-fit inside bottom border)
    pdf.setFont(fontFamily, "bold");
    pdf.setFontSize(51.9);
    pdf.text("Submitted By:", rightX, colTopY, { baseline: "top" });

    pdf.setFont(fontFamily, "normal");

    const rows = [
      { label: "Name:", value: normalizeWinAnsiText(nameInput.value).trim().toUpperCase() },
      { label: "Registration No.:", value: normalizeWinAnsiText(regNoInput.value).trim().toUpperCase() },
      { label: "Branch:", value: normalizeWinAnsiText(branchInput.value).trim().toUpperCase() },
      { label: "Semester:", value: semesterSelect.value, isSemester: true }
    ];

    const sectionText = normalizeWinAnsiText(sectionInput.value).trim().toUpperCase();
    if (sectionText) {
      rows.push({ label: "Section:", value: sectionText });
    }
    const groupText = normalizeWinAnsiText(groupInput.value).trim().toUpperCase();
    if (groupText) {
      rows.push({ label: "Group:", value: groupText });
    }

    let rightPt = 46.6;
    let rowGapMm = 8.5;
    while (rightPt >= 34) {
      pdf.setFontSize(rightPt);
      const totalLines = rows.reduce((sum, row) => {
        if (row.isSemester) return sum + 1;
        const lineText = row.value ? `${row.label} ${row.value}` : row.label;
        return sum + pdf.splitTextToSize(lineText, rightMaxW).length;
      }, 0);
      rowGapMm = totalLines >= 7 ? 5.0 : 8.5;
      const lineMm = ptToMm(rightPt * 1.2);
      const endY = colTopY + headingLineMm + 11 + totalLines * lineMm + (rows.length - 1) * rowGapMm;
      if (endY <= frameBottomY || rightPt <= 34) break;
      rightPt -= 2;
    }

    pdf.setFontSize(rightPt);
    const detailLineMm = ptToMm(rightPt * 1.2);
    let rightY = colTopY + headingLineMm + 11;

    rows.forEach((row) => {
      if (row.isSemester) {
        const match = String(row.value || "").match(/^(\d+)(st|nd|rd|th)$/i);
        if (match) {
          const baseText = `${row.label} ${match[1]}`;
          pdf.setFontSize(rightPt);
          pdf.text(baseText, rightX, rightY, { baseline: "top" });
          const baseW = pdf.getTextWidth(baseText);
          pdf.setFontSize(rightPt * 0.64);
          pdf.text(match[2].toLowerCase(), rightX + baseW + 0.4, rightY - 1.2, { baseline: "top" });
          pdf.setFontSize(rightPt);
          rightY += detailLineMm + rowGapMm;
          return;
        }
      }
      const lineText = row.value ? `${row.label} ${row.value}` : row.label;
      rightY = drawWrappedText(pdf, lineText, rightX, rightY, rightMaxW, detailLineMm) + rowGapMm;
    });
  }

  function getJsPdfCtorSync() {
    if (window.jspdf && typeof window.jspdf.jsPDF === "function") {
      return window.jspdf.jsPDF;
    }
    if (typeof window.jsPDF === "function") {
      return window.jsPDF;
    }
    return null;
  }

  function loadJsPdfScript() {
    return new Promise((resolve, reject) => {
      const existing = getJsPdfCtorSync();
      if (existing) {
        resolve(existing);
        return;
      }
      const script = document.createElement("script");
      script.src = "vendor/jspdf.umd.min.js";
      script.async = true;
      script.onload = () => {
        const loaded = getJsPdfCtorSync();
        if (loaded) resolve(loaded);
        else reject(new Error("jsPDF failed to initialize"));
      };
      script.onerror = () => reject(new Error("Could not load PDF engine script"));
      document.head.appendChild(script);
    });
  }

  function sanitizeFileSegment(text) {
    return normalizeWinAnsiText(text)
      .trim()
      .toUpperCase()
      .replace(/[^A-Za-z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function buildPdfFileName() {
    const rawName = normalizeWinAnsiText(nameInput.value).trim();
    const firstWord = rawName ? rawName.split(/\s+/)[0] : "";
    const firstName = sanitizeFileSegment(firstWord).slice(0, 25).replace(/_+$/g, "");
    const subject = sanitizeFileSegment(subjectInput.value).slice(0, 50).replace(/_+$/g, "");

    if (firstName && subject) return `${firstName}_${subject}.pdf`;
    if (firstName) return `${firstName}_Cover.pdf`;
    if (subject) return `${subject}_Cover.pdf`;
    return "Cover_Page.pdf";
  }

  function triggerPdfDownload(pdf, fileName) {
    if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      const pdfBlob = pdf.output("blob");
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      link.rel = "noopener";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 60000);
      return;
    }
    pdf.save(fileName);
  }

  // Export to Single-Page A1 Horizontal Vector PDF (841mm x 594mm) — never opens Print dialog
  async function downloadPdf() {
    const btnSpan = downloadPdfBtn.querySelector("span");
    const originalLabel = btnSpan?.textContent || "Download PDF";
    downloadPdfBtn.disabled = true;
    if (btnSpan) btnSpan.textContent = "Generating...";
    setStatus("Generating print-ready vector A1 PDF...");

    let offscreenHost = null;
    try {
      const jsPDF = getJsPdfCtorSync() || (await loadJsPdfScript());
      const fonts = carlitoFontCache || (await loadCarlitoFonts());
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [841, 594],
        compress: true
      });

      const allText = [
        subjectInput.value,
        teacherInput.value,
        schoolInput.value || DEFAULT_SCHOOL_NAME,
        nameInput.value,
        regNoInput.value,
        branchInput.value,
        semesterSelect.value,
        sectionInput.value,
        groupInput.value
      ].join("");

      if (fonts || isWinAnsiSafe(allText)) {
        buildVectorPdf(pdf, fonts);
      } else if (typeof window.html2canvas === "function") {
        // Fallback to raster capture only when non-Latin1 Unicode characters are entered
        offscreenHost = document.createElement("div");
        offscreenHost.style.position = "fixed";
        offscreenHost.style.left = "-10000px";
        offscreenHost.style.top = "0";
        offscreenHost.style.width = "841mm";
        offscreenHost.style.height = "594mm";
        offscreenHost.style.background = "#ffffff";
        offscreenHost.style.zIndex = "-1";

        const clone = a1Sheet.cloneNode(true);
        clone.removeAttribute("id");
        clone.style.position = "static";
        clone.style.transform = "none";
        clone.style.boxShadow = "none";
        clone.style.margin = "0";
        clone.style.width = "841mm";
        clone.style.height = "594mm";

        offscreenHost.appendChild(clone);
        document.body.appendChild(offscreenHost);

        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }

        const basePixels = Math.max(1, clone.offsetWidth * clone.offsetHeight);
        const safeScale = Math.max(1, Math.min(2, Math.sqrt(15000000 / basePixels)));

        const canvas = await window.html2canvas(clone, {
          scale: safeScale,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          width: clone.offsetWidth,
          height: clone.offsetHeight,
          windowWidth: clone.offsetWidth,
          windowHeight: clone.offsetHeight
        });

        const imgData = canvas.toDataURL("image/png", 1.0);
        pdf.addImage(imgData, "PNG", 0, 0, 841, 594, undefined, "NONE");
      } else {
        buildVectorPdf(pdf);
      }

      const fileName = buildPdfFileName();

      triggerPdfDownload(pdf, fileName);
      setStatus(`Downloaded ${fileName}`);
    } catch (err) {
      console.error("PDF export failed:", err);
      setStatus("Could not generate PDF. Please try again.", true);
    } finally {
      if (offscreenHost && offscreenHost.parentNode) {
        offscreenHost.parentNode.removeChild(offscreenHost);
      }
      downloadPdfBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = originalLabel;
    }
  }

  // Event Listeners for Editable Fields
  [subjectInput, teacherInput, nameInput, regNoInput, branchInput, sectionInput, groupInput].forEach((input) => {
    input.addEventListener("input", handleFieldInput);
  });

  semesterSelect.addEventListener("change", () => {
    updatePreview();
    saveToStorage(getFormState());
  });

  resetBtn.addEventListener("click", () => {
    applyFormState(DEFAULTS);
    saveToStorage(DEFAULTS);
    schoolMenu.closeMenu();
    setStatus("Reset all fields to defaults.");
  });

  downloadPdfBtn.addEventListener("click", downloadPdf);

  printBtn.addEventListener("click", () => {
    window.print();
  });

  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", () => {
      const base = manualZoom !== null ? manualZoom : currentScale;
      const next = Math.min(MAX_ZOOM, Math.ceil((base + 0.005) * 20) / 20);
      applyZoomKeepCenter(next);
    });
  }

  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", () => {
      const base = manualZoom !== null ? manualZoom : currentScale;
      const next = Math.max(MIN_ZOOM, Math.floor((base - 0.005) * 20) / 20);
      applyZoomKeepCenter(next);
    });
  }

  if (zoomFitBtn) {
    zoomFitBtn.addEventListener("click", () => {
      manualZoom = null;
      updatePreviewScale();
    });
  }

  // Keep trackpad pinch / Ctrl+wheel and touch pinch scoped strictly to the white preview sheet
  const zoomTarget = previewPanel || previewViewport;
  if (zoomTarget) {
    const WHEEL_ZOOM_SENSITIVITY = 0.0018;
    const WHEEL_ZOOM_MAX_STEP = 0.04;
    const TOUCH_PINCH_DAMPING = 0.55;

    zoomTarget.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const base = manualZoom !== null ? manualZoom : currentScale;
        const normalizedDelta =
          e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
        const step = Math.max(
          -WHEEL_ZOOM_MAX_STEP,
          Math.min(WHEEL_ZOOM_MAX_STEP, -normalizedDelta * WHEEL_ZOOM_SENSITIVITY)
        );
        applyZoomKeepCenter(base * Math.exp(step));
      },
      { passive: false }
    );

    let pinchStartDist = 0;
    let pinchStartZoom = 0;

    const getTouchDistance = (touches) => {
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    zoomTarget.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 2) {
          pinchStartDist = getTouchDistance(e.touches);
          pinchStartZoom = manualZoom !== null ? manualZoom : currentScale;
        }
      },
      { passive: true }
    );

    zoomTarget.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length === 2 && pinchStartDist > 0) {
          e.preventDefault();
          const ratio = getTouchDistance(e.touches) / pinchStartDist;
          const dampedRatio = Math.max(0.1, 1 + (ratio - 1) * TOUCH_PINCH_DAMPING);
          applyZoomKeepCenter(pinchStartZoom * dampedRatio);
        }
      },
      { passive: false }
    );

    zoomTarget.addEventListener("touchend", (e) => {
      if (e.touches.length < 2) {
        pinchStartDist = 0;
      }
    });

    // Safari gesture events (prevent whole-page pinch zoom)
    zoomTarget.addEventListener("gesturestart", (e) => e.preventDefault());
    zoomTarget.addEventListener("gesturechange", (e) => e.preventDefault());
  }

  // Click-and-drag panning inside preview viewport when zoomed in
  if (previewViewport) {
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let scrollStartX = 0;
    let scrollStartY = 0;

    previewViewport.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || !previewViewport.classList.contains("is-pannable")) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      scrollStartX = previewViewport.scrollLeft;
      scrollStartY = previewViewport.scrollTop;
      previewViewport.classList.add("is-panning");
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      previewViewport.scrollLeft = scrollStartX - (e.clientX - dragStartX);
      previewViewport.scrollTop = scrollStartY - (e.clientY - dragStartY);
    });

    window.addEventListener("mouseup", () => {
      if (!isDragging) return;
      isDragging = false;
      previewViewport.classList.remove("is-panning");
    });
  }

  window.addEventListener("resize", updatePreviewScale);
  window.addEventListener("orientationchange", () => {
    setTimeout(updatePreviewScale, 120);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updatePreviewScale);
  }
  if (typeof ResizeObserver === "function" && previewViewport) {
    const ro = new ResizeObserver(updatePreviewScale);
    ro.observe(previewViewport);
  }

  // Initialize App
  initLockedLogo();
  loadCarlitoFonts();
  applyFormState(loadFromStorage());
  updatePreviewScale();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fitPreviewTextOverflow();
      updatePreviewScale();
    });
  }
})();
