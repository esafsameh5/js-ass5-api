const API_KEY = "8aebb79d389548a79e0134424250811";
const BASE_URL = "https://api.weatherapi.com/v1/forecast.json";

const cityInput = document.getElementById("city-input");
const useLocationBtn = document.getElementById("use-location");
const forecastRow = document.getElementById("forecast-row");
const currentContainer = document.getElementById("current-container");
const messageDiv = document.getElementById("message");
const locationNameDiv = document.getElementById("location-name");
const searchSpinner = document.getElementById("search-spinner");

useLocationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showMessage("Geolocation is not supported by your browser.", "danger");
    return;
  }
  showMessage("Getting your location...", "info");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      fetchWeather({ lat: latitude, lon: longitude });
    },
    (err) => {
      showMessage("Unable to get location: " + err.message, "danger");
    },
    { timeout: 10000 }
  );
});

function debounce(fn, wait){
  let t;
  return function(...args){
    clearTimeout(t);
    t = setTimeout(()=>fn.apply(this,args), wait);
  };
}

async function handleSearch(force=false){
  const q = cityInput.value.trim();
  if(!q && !force) return;
  if(!q && force){
    showMessage("Please enter a city name.", "warning");
    return;
  }
  searchSpinner.classList.remove("d-none");
  await fetchWeather({ q });
  searchSpinner.classList.add("d-none");
}

cityInput.addEventListener("input", () => handleSearch(false));


cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    handleSearch(true);
  }
});

function showMessage(text, type = "info") {
  messageDiv.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${text}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
}

async function fetchWeather({ q = "", lat = null, lon = null } = {}) {
  forecastRow.innerHTML = "";
  currentContainer.innerHTML = "";
  locationNameDiv.textContent = "";

  let query = q;
  if (lat !== null && lon !== null) query = `${lat},${lon}`;

  const url = `${BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(query)}&days=3&aqi=no&alerts=no`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`API error: ${res.status} ${res.statusText} — ${text}`);
    }
    const data = await res.json();
    renderWeather(data);
    messageDiv.innerHTML = "";
  } catch (err) {
    console.error(err);
    showMessage("Error fetching weather. Check API key, network, or city name.", "danger");
  }
}

function renderWeather(data) {
  const loc = `${data.location.name}, ${data.location.country}`;
  locationNameDiv.textContent = loc;

  const current = data.current;
  const localTime = data.location.localtime;
  const localDate = localTime.split(" ")[0];
  const weekday = getWeekdayFromDate(localDate);

  currentContainer.classList.add("weather-fade");
  forecastRow.classList.add("weather-fade");

  setTimeout(() => {
    currentContainer.innerHTML = `
      <div class="card p-3 mb-4 shadow-sm">
        <div class="d-flex gap-3 align-items-center">
          <img src="https:${current.condition.icon}" alt="${current.condition.text}" class="weather-icon" />
          <div>
            <div class="small-muted text-uppercase">${weekday} · ${localTime}</div>
            <div class="temp-big text-light" style="font-size:2.4rem;font-weight:700">${Math.round(current.temp_c)}°C</div>
            <div class="small-muted text-light">${current.condition.text} · feels like ${Math.round(current.feelslike_c)}°C</div>
          </div>
          <div class="ms-auto text-end small-muted">
            <div>Humidity: ${current.humidity}%</div>
            <div>Wind: ${current.wind_kph} kph</div>
            <div>UV: ${current.uv}</div>
          </div>
        </div>
      </div>
    `;

    const forecastDays = data.forecast.forecastday;
    forecastRow.innerHTML = "";

    forecastDays.forEach(dayObj => {
      const date = dayObj.date;
      const dayName = getWeekdayFromDate(date);
      const icon = dayObj.day.condition.icon;
      const text = dayObj.day.condition.text;
      const max = Math.round(dayObj.day.maxtemp_c);
      const min = Math.round(dayObj.day.mintemp_c);
      const avg = Math.round(dayObj.day.avgtemp_c);
      const chanceOfRain = dayObj.day.daily_chance_of_rain ?? 0;

      const col = document.createElement("div");
      col.className = "col";
      col.innerHTML = `
        <div class="card card-day h-100 p-3 shadow-sm">
          <div class="d-flex align-items-center">
            <div>
              <div class="fw-semibold text-info">${dayName}</div>
              <div class="small-muted">${date}</div>
            </div>
            <div class="ms-auto text-end">
              <img src="https:${icon}" alt="${text}" class="weather-icon" />
              <div class="small-muted text-light">${text}</div>
            </div>
          </div>

          <hr />

          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-bold text-light">${max}° / ${min}°</div>
              <div class="small-muted">Avg ${avg}°C</div>
            </div>
            <div class="small-muted text-end">
              <div>Chance rain: ${chanceOfRain}%</div>
              <div>Precip: ${dayObj.day.totalprecip_mm} mm</div>
            </div>
          </div>
        </div>
      `;
      forecastRow.appendChild(col);
    });

    currentContainer.classList.remove("weather-fade");
    currentContainer.classList.add("weather-visible");

    forecastRow.classList.remove("weather-fade");
    forecastRow.classList.add("weather-visible");

  }, 200);
}

function getWeekdayFromDate(isoDate) {
  const parts = isoDate.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const d = new Date(Date.UTC(year, month, day));
  const weekdayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  return weekdayNames[d.getUTCDay()];
}

window.addEventListener("load", () => {
  const defaultCity = "Cairo";
  cityInput.value = '';
  searchSpinner.classList.remove("d-none");
  fetchWeather({ q: defaultCity }).finally(()=>searchSpinner.classList.add("d-none"));
});
