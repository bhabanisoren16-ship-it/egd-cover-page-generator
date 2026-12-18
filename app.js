(() => {
  "use strict";

  const STORAGE_KEY = "egdl_cover_form_v3";

  const DEFAULTS = Object.freeze({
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
  const previewViewport = document.getElementById("preview-viewport");
  const scaleWrapper = document.getElementById("a1-scale-wrapper");
  const a1Sheet = document.getElementById("a1-sheet");
  const zoomPill = document.getElementById("preview-zoom-pill");

  const resetBtn = document.getElementById("btn-reset");
  const downloadPdfBtn = document.getElementById("btn-download-pdf");
  const printBtn = document.getElementById("btn-print");
  const statusEl = document.getElementById("status-message");

  let statusTimer = null;

  function setStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.style.color = isError ? "#fca5a5" : "#6ee7b7";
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

  function updatePreview() {
    const teacher = teacherInput.value.trim().toUpperCase();
    const student = nameInput.value.trim().toUpperCase();
    const regNo = regNoInput.value.trim().toUpperCase();
    const branch = branchInput.value.trim().toUpperCase();
    const semester = semesterSelect.value;
    const section = sectionInput.value.trim().toUpperCase();
    const group = groupInput.value.trim().toUpperCase();

    semesterSelect.classList.toggle("is-placeholder", !semester);

    previewTeacher.hidden = !teacher;
    previewTeacher.textContent = teacher;
    previewName.textContent = student;
    previewRegNo.textContent = regNo;
    previewBranch.textContent = branch;
    renderSemesterValue(previewSemester, semester);

    if (rowSection) {
      rowSection.hidden = !section;
    }
    previewSection.textContent = section;

    if (rowGroup) {
      rowGroup.hidden = !group;
    }
    previewGroup.textContent = group;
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

  // Live Responsive Scaling via CSS transform: scale(...)
  function updatePreviewScale() {
    if (!previewViewport || !a1Sheet || !scaleWrapper) return;

    // Temporarily ensure we read unscaled millimeter-derived dimensions (841mm x 594mm)
    const sheetWidth = a1Sheet.offsetWidth;
    const sheetHeight = a1Sheet.offsetHeight;
    if (!sheetWidth || !sheetHeight) return;

    const availableWidth = Math.max(240, previewViewport.clientWidth - 8);
    let scale = availableWidth / sheetWidth;

    if (window.innerWidth > 960) {
      const availableHeight = Math.max(360, window.innerHeight - 96);
      scale = Math.min(scale, availableHeight / sheetHeight);
    }

    scale = Math.min(1, Math.max(0.1, scale));

    a1Sheet.style.transform = `scale(${scale})`;
    scaleWrapper.style.width = `${Math.round(sheetWidth * scale)}px`;
    scaleWrapper.style.height = `${Math.round(sheetHeight * scale)}px`;

    if (zoomPill) {
      zoomPill.textContent = `${Math.round(scale * 100)}%`;
    }
  }

  // Export to Single-Page A1 Horizontal PDF (841mm x 594mm)
  async function downloadPdf() {
    if (typeof window.html2canvas !== "function" || !window.jspdf || !window.jspdf.jsPDF) {
      setStatus("PDF engine unavailable; opening system Print dialog instead.", true);
      window.print();
      return;
    }

    const originalLabel = downloadPdfBtn.querySelector("span")?.textContent || "Download PDF";
    const btnSpan = downloadPdfBtn.querySelector("span");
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
  [teacherInput, nameInput, regNoInput, sectionInput, groupInput].forEach((input) => {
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
