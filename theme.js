/**
 * Theme Toggle Controller for the TECH 3498 portfolio.
 * Defaults to dark mode and stores the preference in localStorage.
 *
 * Color palette overrides are handled by auth.js.
 */

(function () {
  "use strict";

  const THEME_STORAGE_KEY = "theme";
  const VALID_THEMES = new Set(["dark", "light"]);
  const THEME_SCRIPT_URL = document.currentScript?.src;
  const SITE_ROOT_URL = THEME_SCRIPT_URL
    ? new URL(".", THEME_SCRIPT_URL)
    : new URL(".", window.location.href);

  function readSavedTheme() {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      return VALID_THEMES.has(savedTheme) ? savedTheme : "dark";
    } catch (error) {
      console.warn("Could not read the saved theme preference.", error);
      return "dark";
    }
  }

  function applyTheme(theme, persist = false) {
    const validTheme = VALID_THEMES.has(theme) ? theme : "dark";

    document.documentElement.setAttribute("data-theme", validTheme);
    document.documentElement.setAttribute("data-bs-theme", validTheme);
    updateToggleButtons(validTheme);

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, validTheme);
      } catch (error) {
        console.warn("Could not save the theme preference.", error);
      }
    }
  }
window.setSiteTheme = theme => applyTheme(theme, true);

  function updateToggleButtons(theme) {
    document.querySelectorAll(".theme-toggle-btn").forEach(button => {
      const isDark = theme === "dark";

      button.innerHTML = isDark
        ? '<i class="bi bi-sun-fill text-warning me-1" aria-hidden="true"></i> <span class="theme-label">Light Theme</span>'
        : '<i class="bi bi-moon-stars-fill text-info me-1" aria-hidden="true"></i> <span class="theme-label">Dark Mode</span>';

      button.title = isDark
        ? "Switch to Light Theme"
        : "Switch to Dark Theme";

      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", String(!isDark));

      button.classList.toggle("btn-outline-warning", isDark);
      button.classList.toggle("btn-outline-info", !isDark);
    });
  }

  function initializeSiteMedia() {
    const pathParts = window.location.pathname.toLowerCase().split("/").filter(Boolean);
    if (pathParts.includes("leaderboard")) return;

    const navbarList = document.querySelector("nav.navbar .navbar-nav");
    if (!navbarList || document.getElementById("site-music-toggle")) return;

    const songUrl = new URL("videos/background-music.mp3", SITE_ROOT_URL);
    const audio = new Audio(songUrl.href);
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0.35;
    let musicUnavailable = false;

    const item = document.createElement("li");
    item.className = "nav-item ms-lg-2 mt-2 mt-lg-0";
    const button = document.createElement("button");
    button.id = "site-music-toggle";
    button.type = "button";
    button.className = "btn btn-outline-info btn-sm d-flex align-items-center";
    button.setAttribute("aria-pressed", "false");

    function updateMusicButton() {
      const isPlaying = !audio.paused;
      const icon = musicUnavailable ? "bi-exclamation-circle" : isPlaying ? "bi-pause-fill" : "bi-music-note-beamed";
      const label = musicUnavailable ? "Song missing" : isPlaying ? "Pause music" : "Play music";
      button.innerHTML = `<i class="bi ${icon} me-1" aria-hidden="true"></i><span>${label}</span>`;
      button.setAttribute("aria-label", musicUnavailable ? "Music file not found. Add videos/background-music.mp3." : label);
      button.title = musicUnavailable ? "Add your song as videos/background-music.mp3, then reload the page." : label;
      button.setAttribute("aria-pressed", String(isPlaying));
    }

    function markMusicUnavailable() {
      musicUnavailable = true;
      updateMusicButton();
      status.textContent = "Music file not found. Add your song as videos/background-music.mp3, then reload the page.";
    }

    const status = document.createElement("span");
    status.className = "visually-hidden";
    status.setAttribute("aria-live", "polite");
    item.append(button, status);

    const appearanceItem = navbarList.querySelector(".theme-toggle-btn")?.closest("li");
    if (appearanceItem && appearanceItem.parentElement === navbarList) {
      navbarList.insertBefore(item, appearanceItem);
    } else {
      navbarList.appendChild(item);
    }

    async function startMusic() {
      try {
        await audio.play();
        musicUnavailable = false;
        updateMusicButton();
        return true;
      } catch (error) {
        markMusicUnavailable();
        return false;
      }
    }

    function stopMusic() {
      audio.pause();
      updateMusicButton();
      return true;
    }

    function toggleMusic() {
      return audio.paused ? startMusic() : Promise.resolve(stopMusic());
    }

    const video = document.querySelector("#featured-video video");
    function playVideo() {
      if (!video) return Promise.resolve(false);
      video.scrollIntoView({ behavior: "smooth", block: "center" });
      try {
        return Promise.resolve(video.play()).then(() => true).catch(() => false);
      } catch (error) {
        return Promise.resolve(false);
      }
    }
    function pauseVideo() {
      if (!video) return false;
      video.pause();
      return true;
    }

    button.addEventListener("click", toggleMusic);
    audio.addEventListener("play", updateMusicButton);
    audio.addEventListener("pause", updateMusicButton);
    audio.addEventListener("error", markMusicUnavailable);
    updateMusicButton();
    window.siteMediaControls = { startMusic, stopMusic, toggleMusic, playVideo, pauseVideo };
  }
  // Set the theme in the document head to reduce theme flicker on page load.
  applyTheme(readSavedTheme());

  document.addEventListener("DOMContentLoaded", () => {
    updateToggleButtons(
      document.documentElement.getAttribute("data-theme") || "dark"
    );
    initializeSiteMedia();
    document.querySelectorAll(".restore-appearance-btn").forEach(button => {
      button.addEventListener("click", () => {
        try {
          localStorage.removeItem("siteAppearancePrefs");
          localStorage.removeItem("siteCyberPalette");
        } catch (error) {
          console.warn("Could not clear saved appearance settings.", error);
        }
    
        // Restore the portfolio's default dark theme and clear appearance overrides.
        applyTheme("dark", true);
        ["--bg-main", "--bg-section-alt", "--bg-card", "--bg-subtle"]
          .forEach(name => document.documentElement.style.removeProperty(name));
    
        document.documentElement.style.fontSize = "";
        document.body.style.backgroundImage = "";
        document.getElementById("chatbot-appearance-overrides")?.remove();
        document.getElementById("cyber-palette-override")?.remove();
      });
    });
    
    document.querySelectorAll(".theme-toggle-btn").forEach(button => {
      button.addEventListener("click", () => {
        const currentTheme =
          document.documentElement.getAttribute("data-theme") || "dark";
        const nextTheme = currentTheme === "dark" ? "light" : "dark";

        applyTheme(nextTheme, true);
      });
    });
  });

  // Keep other open tabs in sync when the saved theme changes.
  window.addEventListener("storage", event => {
    if (event.key === THEME_STORAGE_KEY) {
      applyTheme(event.newValue || "dark");
    }
  });
})();
