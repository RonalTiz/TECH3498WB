(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const musicButton = document.getElementById("site-music-toggle");
    const musicLabel = document.getElementById("site-music-label");
    const video = document.querySelector("#featured-video video");
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const notes = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];
    let audioContext = null;
    let masterGain = null;
    let noteTimer = null;
    let suspendTimer = null;
    let noteIndex = 0;
    let musicPlaying = false;

    function updateMusicButton() {
      if (!musicButton || !musicLabel) return;
      musicLabel.textContent = musicPlaying ? "Pause music" : "Play music";
      musicButton.setAttribute("aria-pressed", String(musicPlaying));
      musicButton.setAttribute("aria-label", musicPlaying ? "Pause homepage music" : "Play homepage music");
      musicButton.title = musicPlaying ? "Pause homepage music" : "Play homepage music";
      const icon = musicButton.querySelector("i");
      if (icon) icon.className = musicPlaying ? "bi bi-pause-fill me-1" : "bi bi-music-note-beamed me-1";
    }

    function playNote() {
      if (!audioContext || !masterGain || audioContext.state !== "running") return;
      const now = audioContext.currentTime;
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(notes[noteIndex % notes.length], now);
      noteIndex += 1;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(0.28, now + 0.04);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(now);
      oscillator.stop(now + 0.5);
    }

    async function startMusic() {
      if (!AudioContextClass) return false;
      try {
        if (!audioContext) {
          audioContext = new AudioContextClass();
          masterGain = audioContext.createGain();
          masterGain.gain.value = 0.16;
          masterGain.connect(audioContext.destination);
        }
        window.clearTimeout(suspendTimer);
        await audioContext.resume();
        if (audioContext.state !== "running") return false;
        if (!musicPlaying) {
          musicPlaying = true;
          playNote();
          noteTimer = window.setInterval(playNote, 500);
          updateMusicButton();
        }
        return true;
      } catch (error) {
        console.warn("Could not start homepage music:", error);
        return false;
      }
    }

    function stopMusic() {
      if (noteTimer !== null) {
        window.clearInterval(noteTimer);
        noteTimer = null;
      }
      musicPlaying = false;
      updateMusicButton();
      if (audioContext && audioContext.state === "running") {
        suspendTimer = window.setTimeout(function () {
          audioContext.suspend().catch(function () {});
        }, 650);
      }
      return true;
    }

    function toggleMusic() {
      return musicPlaying ? Promise.resolve(stopMusic()) : startMusic();
    }

    function playVideo() {
      if (!video) return Promise.resolve(false);
      video.scrollIntoView({ behavior: "smooth", block: "center" });
      try {
        return Promise.resolve(video.play()).then(function () { return true; }).catch(function () { return false; });
      } catch (error) {
        return Promise.resolve(false);
      }
    }

    function pauseVideo() {
      if (!video) return false;
      video.pause();
      return true;
    }

    if (musicButton) musicButton.addEventListener("click", toggleMusic);
    window.siteMediaControls = { startMusic, stopMusic, toggleMusic, playVideo, pauseVideo };
    updateMusicButton();
  });
})();