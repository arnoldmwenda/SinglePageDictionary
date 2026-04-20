// ═════════════════════════════════════════════
//  STATE
// ═════════════════════════════════════════════
let favorites = JSON.parse(localStorage.getItem("wordly_favs") || "[]");
let recent = JSON.parse(localStorage.getItem("wordly_recent") || "[]");
let currentWord = null;
let audioPlayer = null;

const suggestions = [
  "ephemeral",
  "serendipity",
  "eloquent",
  "resilient",
  "loquacious",
  "perspicacious",
  "mellifluous",
  "tenacious",
  "equanimity",
  "luminous",
];

// ═════════════════════════════════════════════
//  VIEW ROUTER
// ═════════════════════════════════════════════
function showView(name) {
  document
    .querySelectorAll(".view")
    .forEach((v) => v.classList.remove("active"));
  document.getElementById("view-" + name).classList.add("active");
}

// ═════════════════════════════════════════════
//  NAV
// ═════════════════════════════════════════════
document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".nav-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    if (btn.dataset.view === "favorites") {
      renderFavorites();
      showView("favorites");
    } else {
      showView(currentWord ? "result" : "welcome");
    }
  });
});

// ═════════════════════════════════════════════
//  SEARCH
// ═════════════════════════════════════════════
document
  .getElementById("search-btn")
  .addEventListener("click", () => doSearch());
document.getElementById("search-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doSearch();
});

function doSearch() {
  const q = document.getElementById("search-input").value.trim();
  if (!q) return;
  switchToSearch();
  fetchWord(q);
}

function switchToSearch() {
  document
    .querySelectorAll(".nav-btn")
    .forEach((b) => b.classList.remove("active"));
  document.getElementById("nav-search").classList.add("active");
}

async function fetchWord(word) {
  showView("loading");
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
    );
    if (!res.ok) {
      showNotFound(word);
      return;
    }
    const data = await res.json();
    currentWord = data[0];
    addRecent(word.toLowerCase());
    renderResult(data[0]);
    showView("result");
  } catch (e) {
    showNotFound(word);
  }
}

function showNotFound(word) {
  document.getElementById("notfound-msg").textContent =
    `We couldn't find "${word}" in our dictionary. Check the spelling or try a different word.`;
  showView("notfound");
}

// ═════════════════════════════════════════════
//  RENDER RESULT
// ═════════════════════════════════════════════
function renderResult(entry) {
  const word = entry.word;
  const phonetic =
    entry.phonetics?.find((p) => p.text)?.text || entry.phonetic || "";
  const audioUrl =
    entry.phonetics?.find((p) => p.audio && p.audio.length > 0)?.audio || "";
  const isFav = favorites.some((f) => f.word === word);

  // Collect all parts of speech
  const meanings = entry.meanings || [];

  // Collect all synonyms and antonyms across meanings
  let allSyns = [],
    allAnts = [];
  meanings.forEach((m) => {
    allSyns.push(...(m.synonyms || []));
    allAnts.push(...(m.antonyms || []));
    m.definitions?.forEach((d) => {
      allSyns.push(...(d.synonyms || []));
      allAnts.push(...(d.antonyms || []));
    });
  });
  allSyns = [...new Set(allSyns)].slice(0, 14);
  allAnts = [...new Set(allAnts)].slice(0, 10);

  const sources = entry.sourceUrls || [];
  const license = entry.license;

  document.getElementById("word-content").innerHTML = `
    <div class="word-hero">
      <div class="word-pos-row">
        ${meanings.map((m) => `<span class="pos-tag">${m.partOfSpeech}</span>`).join("")}
      </div>
      <div class="word-main">${word}</div>
      <div class="phonetic-row">
        ${phonetic ? `<span class="phonetic">${phonetic}</span>` : ""}
        ${audioUrl ? `<button class="btn-audio" id="audio-btn">▶ Pronounce</button>` : ""}
        <button class="btn-save ${isFav ? "saved" : ""}" id="save-btn">
          ${isFav ? "★ Saved" : "☆ Save word"}
        </button>
      </div>
    </div>

    <div class="meanings-block">
      <div class="section-label">Definitions</div>
      ${meanings
        .map(
          (m) => `
        <div class="meaning-group">
          <div class="meaning-header">
            <span class="pos-pill">${m.partOfSpeech}</span>
          </div>
          <ul class="def-list">
            ${(m.definitions || [])
              .slice(0, 5)
              .map(
                (d, i) => `
              <li class="def-item">
                <span class="def-num">${i + 1}.</span>
                <div class="def-body">
                  <div class="def-text">${d.definition}</div>
                  ${d.example ? `<div class="def-example">"${d.example}"</div>` : ""}
                </div>
              </li>`,
              )
              .join("")}
          </ul>
        </div>`,
        )
        .join("")}
    </div>

    ${
      allSyns.length
        ? `
    <div class="syn-section">
      <div class="section-label">Synonyms</div>
      <div class="chip-group">
        ${allSyns.map((s) => `<button class="word-chip" data-word="${s}">${s}</button>`).join("")}
      </div>
    </div>`
        : ""
    }

    ${
      allAnts.length
        ? `
    <div class="syn-section">
      <div class="section-label">Antonyms</div>
      <div class="chip-group">
        ${allAnts.map((a) => `<button class="word-chip ant" data-word="${a}">${a}</button>`).join("")}
      </div>
    </div>`
        : ""
    }

    ${
      sources.length
        ? `
    <div class="source-bar">
      <span class="src-label">Source</span>
      <a href="${sources[0]}" target="_blank" rel="noopener">${sources[0]}</a>
      ${license ? `<span class="src-label">${license.name}</span>` : ""}
    </div>`
        : ""
    }
  `;

  // Audio button
  if (audioUrl) {
    document.getElementById("audio-btn").addEventListener("click", function () {
      if (audioPlayer) {
        audioPlayer.pause();
        audioPlayer = null;
      }
      audioPlayer = new Audio(audioUrl);
      this.textContent = "♪ Playing…";
      this.classList.add("playing");
      const btn = this;
      audioPlayer.play().catch(() => {});
      audioPlayer.addEventListener("ended", () => {
        btn.textContent = "▶ Pronounce";
        btn.classList.remove("playing");
      });
    });
  }

  // Save button
  document.getElementById("save-btn").addEventListener("click", function () {
    toggleFavorite(entry);
    const saved = favorites.some((f) => f.word === word);
    this.textContent = saved ? "★ Saved" : "☆ Save word";
    this.classList.toggle("saved", saved);
  });

  // Synonym/Antonym chips
  document.querySelectorAll(".word-chip[data-word]").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.getElementById("search-input").value = chip.dataset.word;
      switchToSearch();
      fetchWord(chip.dataset.word);
    });
  });
}

// ═════════════════════════════════════════════
//  FAVORITES
// ═════════════════════════════════════════════
function toggleFavorite(entry) {
  const idx = favorites.findIndex((f) => f.word === entry.word);
  if (idx >= 0) {
    favorites.splice(idx, 1);
  } else {
    const phonetic =
      entry.phonetics?.find((p) => p.text)?.text || entry.phonetic || "";
    const preview = entry.meanings?.[0]?.definitions?.[0]?.definition || "";
    favorites.unshift({
      word: entry.word,
      phonetic,
      preview,
      savedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      entry,
    });
  }
  saveFavorites();
  updateFavCount();
}

function saveFavorites() {
  try {
    localStorage.setItem("wordly_favs", JSON.stringify(favorites));
  } catch (e) {}
}

function updateFavCount() {
  const badge = document.getElementById("fav-count");
  if (favorites.length > 0) {
    badge.style.display = "inline";
    badge.textContent = favorites.length;
  } else {
    badge.style.display = "none";
  }
}

function renderFavorites() {
  const container = document.getElementById("fav-list");
  if (favorites.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="es-icon">★</div>
        <h3>No saved words yet</h3>
        <p>Search for words and click "Save word" to build your vocabulary list.</p>
      </div>`;
    return;
  }
  container.innerHTML = `<div class="fav-grid">${favorites
    .map(
      (f, i) => `
    <div class="fav-card" data-idx="${i}">
      <button class="fav-remove" data-rm="${i}" title="Remove">×</button>
      <div class="fav-word">${f.word}</div>
      ${f.phonetic ? `<div class="fav-phonetic">${f.phonetic}</div>` : ""}
      <div class="fav-preview">${f.preview}</div>
      <div class="fav-date">Saved ${f.savedAt}</div>
    </div>`,
    )
    .join("")}</div>`;

  container.querySelectorAll(".fav-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".fav-remove")) return;
      const f = favorites[+card.dataset.idx];
      document.getElementById("search-input").value = f.word;
      switchToSearch();
      document
        .querySelectorAll(".nav-btn")
        .forEach((b) => b.classList.remove("active"));
      document.getElementById("nav-search").classList.add("active");
      if (f.entry) {
        currentWord = f.entry;
        renderResult(f.entry);
        showView("result");
      } else {
        fetchWord(f.word);
      }
    });
  });

  container.querySelectorAll(".fav-remove").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      favorites.splice(+btn.dataset.rm, 1);
      saveFavorites();
      updateFavCount();
      renderFavorites();
    });
  });
}

// ═════════════════════════════════════════════
//  RECENT WORDS
// ═════════════════════════════════════════════
function addRecent(word) {
  recent = [word, ...recent.filter((w) => w !== word)].slice(0, 8);
  try {
    localStorage.setItem("wordly_recent", JSON.stringify(recent));
  } catch (e) {}
  renderRecent();
}

function renderRecent() {
  const container = document.getElementById("recent-words");
  if (recent.length === 0) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = recent
    .map((w) => `<button class="recent-chip" data-word="${w}">${w}</button>`)
    .join("");
  container.querySelectorAll(".recent-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.getElementById("search-input").value = chip.dataset.word;
      switchToSearch();
      fetchWord(chip.dataset.word);
    });
  });
}

// ═════════════════════════════════════════════
//  SUGGESTIONS
// ═════════════════════════════════════════════
const grid = document.getElementById("suggestion-grid");
suggestions.forEach((word) => {
  const btn = document.createElement("button");
  btn.className = "suggest-btn";
  btn.textContent = word;
  btn.addEventListener("click", () => {
    document.getElementById("search-input").value = word;
    switchToSearch();
    fetchWord(word);
  });
  grid.appendChild(btn);
});

// ═════════════════════════════════════════════
//  INIT
// ═════════════════════════════════════════════
updateFavCount();
renderRecent();
