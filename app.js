(() => {
  "use strict";

  const STORAGE_KEY = "egdl_cover_form_v4";
  const DEFAULT_SUBJECT_TITLE = "SUBJECT NAME";

  const DEFAULTS = Object.freeze({
    subjectName: "ENGINEERING GRAPHICS AND DESIGN LAB",
    teacherName: "",
    studentName: "",
    regNo: "",
    branch: "",
    semester: "",
    section: "",
    group: ""
  });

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
  const nameInput = document.getElementById("input-name");
  const regNoInput = document.getElementById("input-regno");
  const branchInput = document.getElementById("input-branch");
  const semesterSelect = document.getElementById("input-semester");
  const sectionInput = document.getElementById("input-section");
  const groupInput = document.getElementById("input-group");

  const branchCombobox = document.getElementById("branch-combobox");
  const branchToggleBtn = document.getElementById("branch-toggle");
  const branchListbox = document.getElementById("branch-listbox");

  const previewSubject = document.getElementById("preview-subject");
  const previewTeacher = document.getElementById("preview-teacher");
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

  const MIN_ZOOM = 0.1;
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

  // Branch Combobox Logic
  function renderBranchOptions(filterText = "") {
    const query = filterText.trim().toUpperCase();
    const items = query
      ? BRANCH_SUGGESTIONS.filter((b) => b.includes(query))
      : BRANCH_SUGGESTIONS;

    branchListbox.innerHTML = "";
    const listToRender = items.length > 0 ? items : BRANCH_SUGGESTIONS;

    listToRender.forEach((branch) => {
      const li = document.createElement("li");
      li.className = "combobox-option";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", branch === branchInput.value.trim().toUpperCase() ? "true" : "false");
      li.textContent = branch;
      li.addEventListener("mousedown", (e) => {
        // mousedown fires before blur so selection registers reliably
        e.preventDefault();
        branchInput.value = branch;
        closeBranchMenu();
        updatePreview();
        saveToStorage(getFormState());
      });
      branchListbox.appendChild(li);
    });
  }

  function openBranchMenu(showAll = false) {
    renderBranchOptions(showAll ? "" : branchInput.value);
    branchListbox.hidden = false;
    branchInput.setAttribute("aria-expanded", "true");
  }

  function closeBranchMenu() {
    branchListbox.hidden = true;
    branchInput.setAttribute("aria-expanded", "false");
  }

  branchToggleBtn.addEventListener("click", () => {
    if (branchListbox.hidden) {
      openBranchMenu(true);
      branchInput.focus();
    } else {
      closeBranchMenu();
    }
  });

  branchInput.addEventListener("input", (e) => {
    handleFieldInput(e);
    if (!branchListbox.hidden) {
      renderBranchOptions(branchInput.value);
    }
  });

  branchInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && branchListbox.hidden) {
      e.preventDefault();
      openBranchMenu(true);
    } else if (e.key === "Escape" && !branchListbox.hidden) {
      e.preventDefault();
      closeBranchMenu();
    }
  });

  document.addEventListener("click", (e) => {
    if (!branchCombobox.contains(e.target)) {
      closeBranchMenu();
    }
  });

  // Live Responsive Scaling & Zoom Preview via CSS transform: scale(...)
  function getFitScale(sheetWidth, sheetHeight) {
    const availableWidth = Math.max(240, previewViewport.clientWidth - 24);
    let scale = availableWidth / sheetWidth;

    if (window.innerWidth > 960) {
      const availableHeight = Math.max(320, previewViewport.clientHeight - 24);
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

  // Export to Single-Page A1 Horizontal PDF (841mm x 594mm)
  async function downloadPdf() {
    if (typeof window.html2canvas !== "function" || !window.jspdf || !window.jspdf.jsPDF) {
      setStatus("PDF engine unavailable; opening system Print dialog instead.", true);
      window.print();
      return;
    }

    const btnSpan = downloadPdfBtn.querySelector("span");
    const originalLabel = btnSpan?.textContent || "Download PDF";
    downloadPdfBtn.disabled = true;
    if (btnSpan) btnSpan.textContent = "Generating...";
    setStatus("Rendering high-resolution A1 landscape PDF...");

    let offscreenHost = null;
    try {
      // Clone the A1 sheet unscaled off-screen so preview zoom never affects export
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
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        width: clone.offsetWidth,
        height: clone.offsetHeight,
        windowWidth: clone.offsetWidth,
        windowHeight: clone.offsetHeight
      });

      const imgData = canvas.toDataURL("image/png", 1.0);
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [841, 594],
        compress: true
      });

      pdf.addImage(imgData, "PNG", 0, 0, 841, 594, undefined, "FAST");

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
    closeBranchMenu();
    setStatus("Reset all fields to defaults.");
  });

  downloadPdfBtn.addEventListener("click", downloadPdf);

  printBtn.addEventListener("click", () => {
    window.print();
  });

  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", () => {
      const base = manualZoom !== null ? manualZoom : currentScale;
      const next = Math.min(MAX_ZOOM, Math.ceil((base + 0.01) * 10) / 10);
      applyZoomKeepCenter(next);
    });
  }

  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", () => {
      const base = manualZoom !== null ? manualZoom : currentScale;
      const next = Math.max(MIN_ZOOM, Math.floor((base - 0.01) * 10) / 10);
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
    zoomTarget.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const base = manualZoom !== null ? manualZoom : currentScale;
        const delta = e.deltaY < 0 ? 0.05 : -0.05;
        applyZoomKeepCenter(Math.round((base + delta) * 100) / 100);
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
          applyZoomKeepCenter(Math.round(pinchStartZoom * ratio * 100) / 100);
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
