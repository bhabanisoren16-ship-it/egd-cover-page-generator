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

  const BRANCH_SUGGESTIONS = [
    "BIOTECHNOLOGY",
    "CIVIL ENGINEERING",
    "COMPUTER SCIENCE AND ENGINEERING",
    "ELECTRICAL ENGINEERING",
    "ELECTRONICS AND INSTRUMENTATION ENGINEERING",
    "INFORMATION TECHNOLOGY",
    "MECHANICAL ENGINEERING",
    "TEXTILE ENGINEERING",
    "ARCHITECTURE",
    "FASHION AND APPAREL TECHNOLOGY"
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

  const branchCombobox = document.getElementById("branch-combobox");
  const branchToggleBtn = document.getElementById("branch-toggle");
  const branchListbox = document.getElementById("branch-listbox");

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
    function renderOptions(filterText = "") {
      const query = filterText.trim().toUpperCase();
      const items = query
        ? suggestions.filter((item) => item.includes(query))
        : suggestions;

      listbox.innerHTML = "";
      const listToRender = items.length > 0 ? items : suggestions;

      listToRender.forEach((item) => {
        const li = document.createElement("li");
        li.className = "combobox-option";
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", item === input.value.trim().toUpperCase() ? "true" : "false");
        li.textContent = item;
        li.addEventListener("mousedown", (e) => {
          // mousedown fires before blur so selection registers reliably
          e.preventDefault();
          input.value = item;
          closeMenu();
          updatePreview();
          saveToStorage(getFormState());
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
      if (e.key === "ArrowDown" && listbox.hidden) {
        e.preventDefault();
        openMenu(true);
      } else if (e.key === "Escape" && !listbox.hidden) {
        e.preventDefault();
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

  const branchMenu = setupCombobox({
    input: branchInput,
    combobox: branchCombobox,
    toggleBtn: branchToggleBtn,
    listbox: branchListbox,
    suggestions: BRANCH_SUGGESTIONS
  });

  // Live Responsive Scaling & Zoom Preview via CSS transform: scale(...)
  function getFitScale(sheetWidth, sheetHeight) {
    const styles = getComputedStyle(previewViewport);
    const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
    const padY = (parseFloat(styles.paddingTop) || 0) + (parseFloat(styles.paddingBottom) || 0);
    const availableWidth = Math.max(120, previewViewport.clientWidth - padX);
    let scale = availableWidth / sheetWidth;

    if (previewViewport.clientHeight > 0) {
      const availableHeight = Math.max(120, previewViewport.clientHeight - padY);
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
    scaleWrapper.style.width = `${Math.round(sheetWidth * scale)}px`;
    scaleWrapper.style.height = `${Math.round(sheetHeight * scale)}px`;
    updateZoomUi();
  }

  function isWinAnsiSafe(text) {
    return /^[\x00-\xFF]*$/.test(String(text || ""));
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

  function buildVectorPdf(pdf) {
    const PAGE_W = 841;
    const PAGE_H = 594;
    const MARGIN = 24;
    const CONTENT_MAX_W = PAGE_W - 2 * (MARGIN + 16);

    // Pure white page & crisp vector outer border (2.2pt)
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, PAGE_W, PAGE_H, "F");
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(ptToMm(2.2));
    pdf.rect(MARGIN, MARGIN, PAGE_W - MARGIN * 2, PAGE_H - MARGIN * 2, "S");

    pdf.setTextColor(0, 0, 0);

    // Top Header (y = 81.5mm, y = 115.1mm)
    pdf.setFont("helvetica", "bold");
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
    const logoSrc = (coverLogo && coverLogo.src) || window.OUTR_LOGO_DATA_URI;
    if (logoSrc && logoSrc.startsWith("data:image/")) {
      const imgFormat = logoSrc.startsWith("data:image/png") ? "PNG" : "JPEG";
      pdf.addImage(logoSrc, imgFormat, (PAGE_W - 120) / 2, 157.2, 120, 123.5, undefined, "NONE");
    }

    // Middle Subject Title (y = 297.0mm)
    const subjectText = subjectInput.value.trim().toUpperCase() || DEFAULT_SUBJECT_TITLE;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(62.1);
    drawWrappedText(pdf, subjectText, PAGE_W / 2, 297.0, CONTENT_MAX_W, ptToMm(62.1 * 1.15), "center");

    // Bottom Two Columns (y = 354.7mm)
    const colTopY = 354.7;
    const leftX = MARGIN + 80.4;
    const leftMaxW = 368;
    const rightX = leftX + leftMaxW + 19.5;
    const rightMaxW = PAGE_W - MARGIN - 12 - rightX;
    const headingLineMm = ptToMm(51.9 * 1.18);
    const detailLineMm = ptToMm(46.6 * 1.22);
    const leftDetailMm = ptToMm(46.6 * 1.24);

    // Left Column: Submitted To
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(51.9);
    pdf.text("Submitted To:", leftX, colTopY, { baseline: "top" });

    let leftY = colTopY + headingLineMm + 8;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(46.6);
    const teacherText = teacherInput.value.trim().toUpperCase();
    if (teacherText) {
      leftY = drawWrappedText(pdf, teacherText, leftX, leftY, leftMaxW, leftDetailMm) + 5.5;
    }
    const schoolText = schoolInput.value.trim().toUpperCase() || DEFAULT_SCHOOL_NAME;
    drawWrappedText(pdf, schoolText, leftX, leftY, leftMaxW, leftDetailMm);

    // Right Column: Submitted By
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(51.9);
    pdf.text("Submitted By:", rightX, colTopY, { baseline: "top" });

    let rightY = colTopY + headingLineMm + 8;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(46.6);

    const rows = [
      { label: "Name:", value: nameInput.value.trim().toUpperCase() },
      { label: "Registration No.:", value: regNoInput.value.trim().toUpperCase() },
      { label: "Branch:", value: branchInput.value.trim().toUpperCase() },
      { label: "Semester:", value: semesterSelect.value, isSemester: true }
    ];

    const sectionText = sectionInput.value.trim().toUpperCase();
    if (sectionText) {
      rows.push({ label: "Section:", value: sectionText });
    }
    const groupText = groupInput.value.trim().toUpperCase();
    if (groupText) {
      rows.push({ label: "Group:", value: groupText });
    }

    rows.forEach((row) => {
      if (row.isSemester) {
        const match = String(row.value || "").match(/^(\d+)(st|nd|rd|th)$/i);
        if (match) {
          const baseText = `${row.label} ${match[1]}`;
          pdf.setFontSize(46.6);
          pdf.text(baseText, rightX, rightY, { baseline: "top" });
          const baseW = pdf.getTextWidth(baseText);
          pdf.setFontSize(46.6 * 0.64);
          pdf.text(match[2].toLowerCase(), rightX + baseW + 0.5, rightY - 1.2, { baseline: "top" });
          pdf.setFontSize(46.6);
          rightY += detailLineMm + 5.2;
          return;
        }
      }
      const lineText = row.value ? `${row.label} ${row.value}` : row.label;
      rightY = drawWrappedText(pdf, lineText, rightX, rightY, rightMaxW, detailLineMm) + 5.2;
    });
  }

  // Export to Single-Page A1 Horizontal Vector PDF (841mm x 594mm)
  async function downloadPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      setStatus("PDF engine unavailable; opening system Print dialog instead.", true);
      window.print();
      return;
    }

    const btnSpan = downloadPdfBtn.querySelector("span");
    const originalLabel = btnSpan?.textContent || "Download PDF";
    downloadPdfBtn.disabled = true;
    if (btnSpan) btnSpan.textContent = "Generating...";
    setStatus("Generating print-ready vector A1 PDF...");

    let offscreenHost = null;
    try {
      const { jsPDF } = window.jspdf;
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

      if (isWinAnsiSafe(allText)) {
        buildVectorPdf(pdf);
      } else if (typeof window.html2canvas === "function") {
        // Fallback to high-res raster capture only when non-Latin1 Unicode characters are entered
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

        const canvas = await window.html2canvas(clone, {
          scale: 3,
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

      const rawRegNo = regNoInput.value.trim().toUpperCase();
      const safeRegNo = rawRegNo.replace(/[^A-Za-z0-9_-]/g, "") || "Student";
      const fileName = `EGDL_Cover_${safeRegNo}.pdf`;

      pdf.save(fileName);
      setStatus(`Downloaded ${fileName}`);
    } catch (err) {
      console.error("PDF export failed:", err);
      setStatus("Could not generate PDF automatically. Use Print -> Save as PDF.", true);
    } finally {
      if (offscreenHost && offscreenHost.parentNode) {
        offscreenHost.parentNode.removeChild(offscreenHost);
      }
      downloadPdfBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = originalLabel;
    }
  }

  // Event Listeners for Editable Fields
  [subjectInput, teacherInput, nameInput, regNoInput, sectionInput, groupInput].forEach((input) => {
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
    branchMenu.closeMenu();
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
      if (previewViewport) {
        previewViewport.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }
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
  if (typeof ResizeObserver === "function" && previewViewport) {
    const ro = new ResizeObserver(updatePreviewScale);
    ro.observe(previewViewport);
  }

  // Initialize App
  initLockedLogo();
  applyFormState(loadFromStorage());
  updatePreviewScale();
})();
