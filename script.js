// ---------------- DOM ELEMENTS ----------------
const userTab = document.querySelector("[userWeather]");
const searchTab = document.querySelector("[searchWeatherTab]");
const searchForm = document.querySelector("[searchWeatherForm]");
const locationContainer = document.querySelector(".location-container");
const loadingScreen = document.querySelector(".loading-container");
const weatherInfo = document.querySelector(".weather-info");
const forecastContainer = document.querySelector(".forecast-container");
const errorMsg = document.querySelector(".error");
const grantAccessBtn = document.querySelector("[grantAccess]");
const searchInput = document.querySelector("[searchInput]");
const favoriteList = document.querySelector(".favorite-list");
const saveCityBtn = document.querySelector("[saveCity]");

// ---------------- STATE ----------------
let currentTab = userTab;
let currentCity = null;
const API_KEY = "21e3f8e7edbb820311ee347c622fb833";

// ---------------- INIT ----------------
currentTab.classList.add("current-tab");
renderFavorites();
getCoordinatesFromSession();

// ---------------- TAB SWITCH ----------------
function switchTab(clickedTab) {
    currentTab.classList.remove("current-tab");
    currentTab = clickedTab;
    currentTab.classList.add("current-tab");

    errorMsg.classList.remove("active");
    loadingScreen.classList.remove("active");

    if (clickedTab === searchTab) {
        searchForm.classList.add("active");
        weatherInfo.classList.remove("active");
        forecastContainer.classList.remove("active");
        locationContainer.classList.remove("active");
    } else {
        searchForm.classList.remove("active");
        getCoordinatesFromSession();
    }
}

// ---------------- LOCATION FLOW ----------------
function getCoordinatesFromSession() {
    const coords = sessionStorage.getItem("user-coordinates");
    if (!coords) {
        locationContainer.classList.add("active");
    } else {
        fetchUserWeatherInfo(JSON.parse(coords));
    }
}

function getLocation() {
    navigator.geolocation.getCurrentPosition(showPosition);
}

function showPosition(position) {
    const coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
    };
    sessionStorage.setItem("user-coordinates", JSON.stringify(coords));
    fetchUserWeatherInfo(coords);
}

async function fetchUserWeatherInfo({ latitude, longitude }) {
    locationContainer.classList.remove("active");
    loadingScreen.classList.add("active");

    try {
        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`
        );
        const data = await res.json();

        loadingScreen.classList.remove("active");
        weatherInfo.classList.add("active");
        forecastContainer.classList.add("active");

        renderWeatherInfo(data);
        fetchForecast(data.name);
    } catch {
        renderError("Unable to fetch location weather");
    }
}

// ---------------- SEARCH FLOW ----------------
searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const city = searchInput.value.trim();
    if (!city) return;

    fetchSearchWeatherInfo(city);
    fetchForecast(city);
});

async function fetchSearchWeatherInfo(city) {
    loadingScreen.classList.add("active");
    errorMsg.classList.remove("active");

    try {
        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
        );

        if (res.status === 404) throw new Error("City not found");
        if (res.status === 401) throw new Error("Invalid API key");
        if (!res.ok) throw new Error("Unable to fetch weather");

        const data = await res.json();

        loadingScreen.classList.remove("active");
        weatherInfo.classList.add("active");
        renderWeatherInfo(data);
    } catch (err) {
        renderError(err.message);
    }
}

// ---------------- FORECAST ----------------
async function fetchForecast(city) {
    try {
        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric`
        );
        const data = await res.json();
        renderForecast(data);
    } catch {}
}

function renderForecast(data) {
    const container = document.querySelector(".forecast-cards");
    container.innerHTML = "";

    data.list.filter((_, i) => i % 8 === 0).forEach(day => {
        container.innerHTML += `
            <div class="forecast-card">
                <p class="day">${new Date(day.dt_txt).toDateString()}</p>
                <img src="https://openweathermap.org/img/w/${day.weather[0].icon}.png">
                <p class="temp">${day.main.temp} °C</p>
            </div>
        `;
    });

    forecastContainer.classList.add("active");
}

// ---------------- RENDER WEATHER ----------------
function renderWeatherInfo(data) {
    currentCity = data.name;

    document.querySelector("[cityName]").textContent = data.name;
    document.querySelector("[countryIcon]").src =
        `https://flagcdn.com/144x108/${data.sys.country.toLowerCase()}.png`;
    document.querySelector("[weatherDescr]").textContent = data.weather[0].description;
    document.querySelector("[weatherIcon]").src =
        `https://openweathermap.org/img/w/${data.weather[0].icon}.png`;
    document.querySelector("[weatherTemp]").textContent = `${data.main.temp} °C`;
    document.querySelector("[windSpeed]").textContent = `${data.wind.speed} m/s`;
    document.querySelector("[humidity]").textContent = `${data.main.humidity}%`;
    document.querySelector("[Cloudiness]").textContent = `${data.clouds.all}%`;

    errorMsg.classList.remove("active");
}

// ---------------- FAVORITES ----------------
function saveFavoriteCity(city) {
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    if (favorites.includes(city)) {
        alert("City already in favorites ⭐");
        return;
    }

    favorites.push(city);
    localStorage.setItem("favorites", JSON.stringify(favorites));
    renderFavorites();
}

function renderFavorites() {
    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    favoriteList.innerHTML = "";

    favorites.forEach(city => {
        const li = document.createElement("li");
        li.textContent = city;
        li.onclick = () => {
            fetchSearchWeatherInfo(city);
            fetchForecast(city);
        };
        favoriteList.appendChild(li);
    });
}

// ---------------- ERROR ----------------
function renderError(message) {
    loadingScreen.classList.remove("active");
    weatherInfo.classList.remove("active");
    forecastContainer.classList.remove("active");

    errorMsg.classList.add("active");
    errorMsg.querySelector(".error-message").textContent = message;
}

// ---------------- EVENTS ----------------
grantAccessBtn.addEventListener("click", getLocation);
saveCityBtn.addEventListener("click", () => {
    if (!currentCity) {
        alert("Search a city first!");
        return;
    }
    saveFavoriteCity(currentCity);
});

userTab.addEventListener("click", () => switchTab(userTab));
searchTab.addEventListener("click", () => switchTab(searchTab));
