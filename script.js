document.addEventListener("DOMContentLoaded", () => {
  const isIndex =
    window.location.pathname.endsWith("index.html") ||
    window.location.pathname.endsWith("/") ||
    !window.location.pathname.includes(".html");
  const pageMatch = window.location.pathname.match(/(\d+)\.html$/);
  const currentPageNum = pageMatch ? parseInt(pageMatch[1], 10) : null;

  // Global Keyboard Navigation
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const activeModal = document.querySelector(".note-modal.active");
      if (activeModal) {
        const closeBtn = activeModal.querySelector(".close-note");
        if (closeBtn) {
          closeBtn.click();
          return;
        }
      }
      if (!isIndex) window.location.href = "index.html";
      return;
    }

    if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;

    if (e.key === "ArrowRight" && currentPageNum) {
      if (currentPageNum < 50)
        window.location.href = `${currentPageNum + 1}.html`;
    } else if (e.key === "ArrowLeft" && currentPageNum) {
      if (currentPageNum > 1)
        window.location.href = `${currentPageNum - 1}.html`;
    }
  });

  // Helper function to update character and word counts
  function getCounts(text) {
    const chars = text.length;
    const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
    return `${words} word${words !== 1 ? "s" : ""} | ${chars} char${chars !== 1 ? "s" : ""}`;
  }

  // Debounce helper
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  if (isIndex) {
    // --- HOME PAGE SCRIPTS ---

    // Scroll positioning behavior
    const savedScroll = localStorage.getItem("grammar_index_scroll");
    if (savedScroll !== null) {
      window.scrollTo(0, parseInt(savedScroll, 10));
    }
    window.addEventListener(
      "scroll",
      debounce(() => {
        localStorage.setItem("grammar_index_scroll", window.scrollY);
      }, 300),
    );

    // Scrape page titles from index.html list
    const pageTitles = {};
    const listItems = document.querySelectorAll(".list-item");
    listItems.forEach((item) => {
      const numSpan = item.querySelector(".number");
      const titleSpan = item.querySelector(".title");
      if (numSpan && titleSpan) {
        const num = parseInt(numSpan.textContent.trim(), 10);
        pageTitles[num] = titleSpan.textContent.trim();
      }
    });

    // Create FAB Container for Home page using Ionicons
    const fabContainer = document.createElement("div");
    fabContainer.className = "fab-container";
    fabContainer.id = "homeFabContainer";
    fabContainer.innerHTML = `
      <div class="fab-menu-options" id="homeFabMenu">
        <button class="fab-btn" id="homeDownloadBtn" title="Download all notes">
          <ion-icon name="download-outline"></ion-icon>
        </button>
        <button class="fab-btn fab-btn-danger" id="homeDeleteBtn" title="Delete all notes">
          <ion-icon name="trash-outline"></ion-icon>
        </button>
      </div>
      <button class="fab-btn fab-btn-primary" id="homeMainFab" title="Manage Notes">
        <ion-icon name="add-outline"></ion-icon>
      </button>
    `;
    document.body.appendChild(fabContainer);

    const mainFab = document.getElementById("homeMainFab");
    const fabMenu = document.getElementById("homeFabMenu");
    const downloadBtn = document.getElementById("homeDownloadBtn");
    const deleteBtn = document.getElementById("homeDeleteBtn");

    // Toggle FAB menu with 135deg rotation
    mainFab.addEventListener("click", () => {
      fabMenu.classList.toggle("active");
      if (fabMenu.classList.contains("active")) {
        mainFab.style.transform = "rotate(135deg)";
      } else {
        mainFab.style.transform = "none";
      }
    });

    // Close menu when clicking outside
    document.addEventListener("click", (e) => {
      if (!fabContainer.contains(e.target)) {
        fabMenu.classList.remove("active");
        mainFab.style.transform = "none";
      }
    });

    // Download notes logic
    downloadBtn.addEventListener("click", () => {
      let allNotes = [];
      const generalNote = localStorage.getItem("grammar_note_general");
      if (generalNote && generalNote.trim()) {
        allNotes.push(
          `=========================================\n=== GENERAL STUDY NOTES ===\n=========================================\n${generalNote.trim()}\n`,
        );
      }

      let hasPageNotes = false;
      for (let i = 1; i <= 50; i++) {
        const note = localStorage.getItem(`grammar_note_${i}`);
        if (note && note.trim()) {
          if (!hasPageNotes) {
            allNotes.push(
              `=========================================\n=== PAGE-SPECIFIC NOTES ===\n=========================================\n`,
            );
            hasPageNotes = true;
          }
          const title = pageTitles[i] || `Page ${i}`;
          allNotes.push(
            `--- Note for Page ${i}: ${title} ---\n${note.trim()}\n`,
          );
        }
      }

      if (allNotes.length === 0) {
        alert("No notes found to download!");
        return;
      }

      const text = allNotes.join("\n");
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "grammar_notes.txt";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Close menu
      fabMenu.classList.remove("active");
      mainFab.style.transform = "none";
    });

    // Delete all notes logic
    deleteBtn.addEventListener("click", () => {
      if (
        confirm(
          "Are you sure you want to delete all notes? This cannot be undone.",
        )
      ) {
        localStorage.removeItem("grammar_note_general");
        for (let i = 1; i <= 50; i++) {
          localStorage.removeItem(`grammar_note_${i}`);
        }
        alert("All notes deleted.");
      }

      // Close menu
      fabMenu.classList.remove("active");
      mainFab.style.transform = "none";
    });
  } else if (currentPageNum) {
    // --- GRAMMAR PAGE ENHANCED NOTES SIDE PANEL & VERTICAL STACK ---

    // Create vertical button stack container (FAB) using Ionicons
    const fabContainer = document.createElement("div");
    fabContainer.className = "fab-container";
    fabContainer.id = "pageFabContainer";

    fabContainer.innerHTML = `
      <div class="fab-menu-options" id="pageFabMenu">
        ${currentPageNum > 1 ? `<button class="fab-btn ${currentPageNum === 1 ? "disabled" : ""}" id="pageBackBtn" title="Back (Left Arrow)" ${currentPageNum === 1 ? "disabled" : ""}>
          <ion-icon name="arrow-back-outline"></ion-icon>
        </button>` : ""}
        ${currentPageNum < 50 ? `<button class="fab-btn ${currentPageNum === 50 ? "disabled" : ""}" id="pageNextBtn" title="Next (Right Arrow)" ${currentPageNum === 50 ? "disabled" : ""}>
          <ion-icon name="arrow-forward-outline"></ion-icon>
        </button>` : ""}
        <button class="fab-btn" id="pageNoteBtn" title="Notes (Ctrl+M)">
          <ion-icon name="document-text-outline"></ion-icon>
        </button>
        <button class="fab-btn" id="pageHomeBtn" title="Home (Esc)">
          <ion-icon name="home-outline"></ion-icon>
        </button>
      </div>
      <button class="fab-btn fab-btn-primary" id="pageMainFab" title="Controls">
        <ion-icon name="add-outline"></ion-icon>
      </button>
    `;
    document.body.appendChild(fabContainer);

    // Create Modal Drawer
    const modal = document.createElement("div");
    modal.className = "note-modal";
    modal.innerHTML = `
      <div class="note-header">
        <h3>Page ${currentPageNum} Notes</h3>
        <button class="close-note" title="Close Panel">&times;</button>
      </div>
      <div class="note-body">
        <textarea class="note-textarea" placeholder="Type your detailed notes for this page here..."></textarea>
        <div class="note-status">Saved</div>
      </div>
      <div class="note-footer">
        <button class="save-note">Save Note</button>
      </div>
    `;

    document.body.appendChild(modal);

    const textarea = modal.querySelector(".note-textarea");
    const closeBtn = modal.querySelector(".close-note");
    const saveBtn = modal.querySelector(".save-note");
    const statsSpan = modal.querySelector(".note-stats");
    const statusSpan = modal.querySelector(".note-status");
    const pageMainFab = document.getElementById("pageMainFab");
    const pageFabMenu = document.getElementById("pageFabMenu");
    const pageNoteBtn = document.getElementById("pageNoteBtn");
    const pageBackBtn = document.getElementById("pageBackBtn");
    const pageNextBtn = document.getElementById("pageNextBtn");
    const pageHomeBtn = document.getElementById("pageHomeBtn");

    if (pageBackBtn && currentPageNum > 1) {
      pageBackBtn.addEventListener("click", () => {
        window.location.href = `${currentPageNum - 1}.html`;
      });
    }

    if (pageNextBtn && currentPageNum < 50) {
      pageNextBtn.addEventListener("click", () => {
        window.location.href = `${currentPageNum + 1}.html`;
      });
    }

    if (pageHomeBtn) {
      pageHomeBtn.addEventListener("click", () => {
        window.location.href = "index.html";
      });
    }

    // Load and apply persistent FAB active state
    const isFabActive =
      localStorage.getItem("grammar_page_fab_active") === "true";
    if (isFabActive) {
      pageFabMenu.classList.add("active");
      pageMainFab.style.transform = "rotate(135deg)";
    }

    // Toggle grammar page FAB Menu
    pageMainFab.addEventListener("click", () => {
      pageFabMenu.classList.toggle("active");
      const isActive = pageFabMenu.classList.contains("active");
      localStorage.setItem(
        "grammar_page_fab_active",
        isActive ? "true" : "false",
      );
      if (isActive) {
        pageMainFab.style.transform = "rotate(135deg)";
      } else {
        pageMainFab.style.transform = "none";
      }
    });

    // Close menu when clicking outside
    document.addEventListener("click", (e) => {
      if (!fabContainer.contains(e.target)) {
        pageFabMenu.classList.remove("active");
        pageMainFab.style.transform = "none";
        localStorage.setItem("grammar_page_fab_active", "false");
      }
    });

    // Load existing note
    const existingNote =
      localStorage.getItem(`grammar_note_${currentPageNum}`) || "";
    textarea.value = existingNote;

    // Track state (modified/saved)
    let isModified = false;

    // Textarea input event handler
    textarea.addEventListener("input", () => {
      if (!isModified) {
        isModified = true;
        statusSpan.textContent = "Unsaved Changes";
        statusSpan.className = "note-status";
      }
    });

    // Auto-save logic (saves every 5 seconds if modified)
    setInterval(() => {
      if (isModified) {
        localStorage.setItem(`grammar_note_${currentPageNum}`, textarea.value);
        isModified = false;
        statusSpan.textContent = "Auto-saved";
        statusSpan.className = "note-status saved";
      }
    }, 5000);

    // Open/Close Actions
    pageNoteBtn.addEventListener("click", () => {
      modal.classList.add("active");
      textarea.focus();

      // Auto-collapse page menu on opening notes drawer
      pageFabMenu.classList.remove("active");
      pageMainFab.style.transform = "none";
      localStorage.setItem("grammar_page_fab_active", "false");
    });

    closeBtn.addEventListener("click", () => {
      if (isModified) {
        // Save immediately when closing
        localStorage.setItem(`grammar_note_${currentPageNum}`, textarea.value);
        isModified = false;
      }
      modal.classList.remove("active");
    });

    saveBtn.addEventListener("click", () => {
      localStorage.setItem(`grammar_note_${currentPageNum}`, textarea.value);
      isModified = false;
      statusSpan.textContent = "Saved!";
      statusSpan.className = "note-status saved";
      pageNoteBtn.innerHTML = '<ion-icon name="checkmark-outline"></ion-icon>';

      // Close side panel after a short delay
      setTimeout(() => {
        modal.classList.remove("active");
        pageNoteBtn.innerHTML =
          '<ion-icon name="document-text-outline"></ion-icon>';
      }, 800);
    });

    // Ctrl+M Keyboard shortcut to toggle note drawer
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "m") {
        e.preventDefault();
        if (modal.classList.contains("active")) {
          closeBtn.click();
        } else {
          pageNoteBtn.click();
        }
      }
    });
  }
});
