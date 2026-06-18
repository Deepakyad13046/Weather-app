/* ─────────────────────────────────────────────────────
   Skywatcher — Weather App
   Features:
     1. Weather Search
     2. Weather Icons
     3. Error Handling
     4. Dark Mode
     5. Date & Time (live clock)
     6. Auto Location (Geolocation API)
     7. Search History (localStorage, max 8)
   ───────────────────────────────────────────────────── */

const API_KEY = "ee02074f5332034dc242409ebecfb04b";
const BASE_URL = "https://api.openweathermap.org/data/2.5/weather";
const HISTORY_KEY = "skywatcher_history";
const MAX_HISTORY = 8;

/* ── 1. Live Date & Time (Feature #5) ───────────────── */
function updateDateTime() {
  const el = document.getElementById("datetimeBar");
  if (!el) return;
  const now = new Date();
  const opts = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  const dateStr = now.toLocaleDateString(undefined, opts);
  const timeStr = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  el.textContent = `${dateStr} · ${timeStr}`;
}
updateDateTime();
setInterval(updateDateTime, 1000);

/* ── 2. Dark Mode Toggle (Feature #4) ───────────────── */
const themeToggle = document.getElementById("themeToggle");
const themeIcon   = themeToggle.querySelector(".theme-icon");

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem("skywatcher_theme", theme);
}

// Restore saved theme
const savedTheme = localStorage.getItem("skywatcher_theme") || "light";
applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

/* ── 3. Search History helpers (Feature #7) ─────────── */
function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function saveToHistory(cityName) {
  let history = getHistory();
  // Remove duplicate (case-insensitive), then unshift
  history = history.filter(c => c.toLowerCase() !== cityName.toLowerCase());
  history.unshift(cityName);
  if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  const section = document.getElementById("historySection");
  const list    = document.getElementById("historyList");

  if (history.length === 0) {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  list.innerHTML = history
    .map(city => `
      <button class="history-chip" onclick="searchFromHistory('${city.replace(/'/g, "\\'")}')">
        <span class="chip-icon">🕐</span>${city}
      </button>
    `)
    .join("");
}

function searchFromHistory(city) {
  document.getElementById("cityInput").value = city;
  getWeather();
}

// Render history on page load
renderHistory();

/* ── 4. Fetch weather by city name (Feature #1) ─────── */
async function getWeather() {
  const input = document.getElementById("cityInput");
  const city  = input.value.trim();

  if (!city) {
    showError("Please enter a city name.");
    return;
  }

  showLoading();
  try {
    const res  = await fetch(`${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
    const data = await res.json();

    if (data.cod === "404" || data.cod === 404) {
      showError(`City "${city}" not found. Check spelling and try again.`);
      return;
    }
    if (!res.ok) {
      showError("Something went wrong. Please try again.");
      return;
    }

    displayWeather(data);
    saveToHistory(data.name);
  } catch (err) {
    showError("Network error. Check your connection and try again.");
  }
}

/* ── 5. Auto Location (Feature #6) ──────────────────── */
function getLocationWeather() {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }

  showLoading("Getting your location…");

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude: lat, longitude: lon } = pos.coords;
      try {
        const res  = await fetch(`${BASE_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
        const data = await res.json();
        if (!res.ok) {
          showError("Could not fetch weather for your location.");
          return;
        }
        document.getElementById("cityInput").value = data.name;
        displayWeather(data);
        saveToHistory(data.name);
      } catch {
        showError("Network error. Check your connection and try again.");
      }
    },
    (err) => {
      const msgs = {
        1: "Location access denied. Allow location permission in your browser settings.",
        2: "Location unavailable. Try searching by city name.",
        3: "Location request timed out. Try again.",
      };
      showError(msgs[err.code] || "Could not get your location.");
    }
  );
}

/* ── 6. Render weather (Features #1 #2) ─────────────── */
function displayWeather(data) {
  const iconCode = data.weather[0].icon;
  const iconUrl  = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  const desc     = data.weather[0].description;
  const temp     = Math.round(data.main.temp);
  const feelsLike= Math.round(data.main.feels_like);
  const humidity = data.main.humidity;
  const wind     = data.wind.speed;
  const visibility = data.visibility ? (data.visibility / 1000).toFixed(1) + " km" : "N/A";

  document.getElementById("weatherBox").innerHTML = `
    <div class="weather-content">
      <div class="city-name">${data.name}, ${data.sys.country}</div>
      <img class="weather-icon" src="${iconUrl}" alt="${desc}" />
      <div class="weather-main">${desc}</div>
      <div class="temp-display">${temp}<span>°C</span></div>
      <div class="weather-stats">
        <div class="stat-chip">
          <span class="stat-label">💧 Humidity</span>
          <span class="stat-value">${humidity}%</span>
        </div>
        <div class="stat-chip">
          <span class="stat-label">🌬 Wind</span>
          <span class="stat-value">${wind} m/s</span>
        </div>
        <div class="stat-chip">
          <span class="stat-label">🌡 Feels Like</span>
          <span class="stat-value">${feelsLike}°C</span>
        </div>
        <div class="stat-chip">
          <span class="stat-label">👁 Visibility</span>
          <span class="stat-value">${visibility}</span>
        </div>
      </div>
    </div>
  `;
}

/* ── 7. UI state helpers ─────────────────────────────── */
function showLoading(msg = "Fetching weather…") {
  document.getElementById("weatherBox").innerHTML = `
    <div class="loading-box">
      <div class="spinner"></div>
      <span>${msg}</span>
    </div>
  `;
}

function showError(msg) {
  document.getElementById("weatherBox").innerHTML = `
    <div class="error-box">⚠️ ${msg}</div>
  `;
}

/* ── 8. Enter key triggers search ───────────────────── */
document.getElementById("cityInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") getWeather();
});