const tracks = [
  { title: "Blue Hour", duration: 44, color: "#99a8ff", shade: "#414cb7", key: 45, bpm: 88 },
  { title: "Glass Transit", duration: 48, color: "#a5dfaa", shade: "#28775e", key: 48, bpm: 100 },
  { title: "Soft Focus", duration: 42, color: "#ffc78d", shade: "#ad4f40", key: 50, bpm: 80 },
  { title: "City Static", duration: 51, color: "#ef9ccb", shade: "#9c3d77", key: 43, bpm: 106 },
  { title: "Quiet Orbit", duration: 46, color: "#a7e3ed", shade: "#376b91", key: 46, bpm: 92 },
  { title: "First Light", duration: 49, color: "#e2c8ff", shade: "#7949b1", key: 47, bpm: 96 }
].map((track, index) => ({
  ...track, artist: "Aftertone Studio", file: `audio/track-${index + 1}.wav`
}));

if (typeof module !== "undefined" && module.exports) {
  module.exports = tracks;
} else {
  initPlayer();
}

function initPlayer() {
  const byId = id => document.getElementById(id);
  const audio = byId("audio");
  const play = byId("play");
  const progress = byId("progress");
  const backward = byId("backward");
  const forward = byId("forward");
  const volume = byId("volume");
  const mute = byId("mute");
  const autoplay = byId("autoplay");
  const cover = byId("cover");
  const message = byId("message");

  const rewind = '<path d="M4.5 10a8 8 0 1 1 .7 6M4.5 5.5V10H9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
  const icons = {
    play: '<path d="M8 4.8v14.4L20 12z"/>',
    pause: '<path d="M7 5h4v14H7zm6 0h4v14h-4z"/>',
    previous: '<path d="M5 5h2v14H5zm14 0v14L8 12z"/>',
    next: '<path d="M17 5h2v14h-2zM5 5v14l11-7z"/>',
    backward: rewind,
    forward: `<g transform="translate(24 0) scale(-1 1)">${rewind}</g>`,
    volume: '<path d="M3 9v6h4l5 4V5L7 9z"/><path d="M15 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    mute: '<path d="M3 9v6h4l5 4V5L7 9z"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
  };

  const showIcon = (button, symbol) => {
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[symbol]}</svg>`;
  };
  const format = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  const paintRange = input => input.style.setProperty("--fill", `${100 * input.value / input.max}%`);
  const ordinal = index => String(index + 1).padStart(2, "0");
  let current = 0;
  let request = 0;

  const rows = tracks.map((track, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "song";
    button.innerHTML = `
      <span class="song-index" aria-hidden="true">${ordinal(index)}</span>
      <span class="song-detail"><span class="thumb" aria-hidden="true"></span>
      <span><span class="song-name">${track.title}</span><span class="song-artist">${track.artist}</span></span></span>
      <span class="song-time">${format(track.duration)}</span>`;
    button.querySelector(".thumb").style.setProperty("--thumb", track.color);
    button.addEventListener("click", () => {
      if (current === index) toggle();
      else loadTrack(index, true);
    });
    item.append(button);
    byId("playlist").append(item);
    return button;
  });

  const total = tracks.reduce((sum, track) => sum + track.duration, 0);
  byId("queue-summary").textContent = `${tracks.length} tracks · ${Math.floor(total / 60)} min ${total % 60} sec`;

  function syncTransport() {
    const playing = !audio.paused && !audio.ended;
    document.body.classList.toggle("is-playing", playing);
    showIcon(play, playing ? "pause" : "play");
    play.setAttribute("aria-label", playing ? "Pause" : "Play");
    const status = playing ? "NOW PLAYING" : audio.ended ? "TRACK ENDED" : audio.currentTime ? "PAUSED" : "READY TO PLAY";
    byId("play-status").textContent = status;
  }

  function syncProgress() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : tracks[current].duration;
    progress.max = duration;
    progress.disabled = audio.readyState < 1 || audio.error !== null;
    backward.disabled = progress.disabled;
    forward.disabled = progress.disabled;
    progress.value = audio.currentTime;
    paintRange(progress);
    byId("elapsed").textContent = format(audio.currentTime);
    byId("duration").textContent = format(duration);
    progress.setAttribute("aria-valuetext", `${format(audio.currentTime)} of ${format(duration)}`);
  }

  function showError(text) {
    message.textContent = text;
    message.hidden = false;
  }

  async function start() {
    message.hidden = true;
    const playbackRequest = ++request;
    try {
      await audio.play();
    } catch (error) {
      if (request !== playbackRequest || error.name === "AbortError") return;
      showError("Playback could not start. Try again or choose another track.");
      syncTransport();
    }
  }

  function loadTrack(index, shouldPlay = false) {
    ++request;
    current = (index + tracks.length) % tracks.length;
    const track = tracks[current];
    audio.pause();
    audio.src = track.file;
    audio.load();
    message.hidden = true;
    byId("track-title").textContent = track.title;
    byId("artist").textContent = track.artist;
    byId("art-title").textContent = track.title;
    byId("art-number").textContent = `${ordinal(current)} / ${String(tracks.length).padStart(2, "0")}`;
    cover.style.setProperty("--art", track.color);
    cover.style.setProperty("--shade", track.shade);
    rows.forEach((row, i) => {
      if (i === current) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    });
    syncTransport();
    syncProgress();
    if (shouldPlay) start();
  }

  function toggle() {
    if (audio.error) loadTrack(current, true);
    else if (audio.paused || audio.ended) start();
    else {
      ++request;
      audio.pause();
    }
  }

  function syncVolume() {
    const silent = audio.muted || audio.volume === 0;
    volume.value = audio.muted ? 0 : Math.round(audio.volume * 100);
    paintRange(volume);
    volume.setAttribute("aria-valuetext", `${volume.value}%`);
    mute.setAttribute("aria-pressed", String(silent));
    showIcon(mute, silent ? "mute" : "volume");
  }

  showIcon(byId("previous"), "previous");
  showIcon(byId("next"), "next");
  showIcon(backward, "backward");
  showIcon(forward, "forward");
  byId("previous").addEventListener("click", () => loadTrack(current - 1, !audio.paused));
  byId("next").addEventListener("click", () => loadTrack(current + 1, !audio.paused));
  play.addEventListener("click", toggle);
  function seek(time) {
    if (!progress.disabled) {
      audio.currentTime = Math.max(0, Math.min(audio.duration, time));
      syncProgress();
      syncTransport();
    }
  }
  backward.addEventListener("click", () => seek(audio.currentTime - 20));
  forward.addEventListener("click", () => seek(audio.currentTime + 30));
  progress.addEventListener("input", () => seek(Number(progress.value)));
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value) / 100;
    audio.muted = false;
    syncVolume();
  });
  mute.addEventListener("click", () => {
    if (audio.volume === 0) {
      audio.volume = 0.75;
      audio.muted = false;
    } else {
      audio.muted = !audio.muted;
    }
    syncVolume();
  });
  for (const event of ["play", "pause"]) audio.addEventListener(event, syncTransport);
  for (const event of ["timeupdate", "loadedmetadata", "durationchange", "seeked"]) {
    audio.addEventListener(event, syncProgress);
  }
  audio.addEventListener("volumechange", syncVolume);
  audio.addEventListener("ended", () => {
    if (autoplay.checked && current + 1 < tracks.length) loadTrack(current + 1, true);
    else syncTransport();
  });
  audio.addEventListener("error", () => {
    if (!audio.error) return;
    showError("This track could not load. Try again or choose another track.");
    syncProgress();
  });
  document.addEventListener("keydown", event => {
    if (event.code !== "Space" || event.repeat || event.defaultPrevented || event.target.closest("button, input, select, textarea, a, [contenteditable]")) return;
    event.preventDefault();
    toggle();
  });
  audio.volume = 0.75;
  syncVolume();
  loadTrack(0);
}
