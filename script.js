class WeatherApp {
    constructor() {
        this.apiKey = 'df74b4c85faf4084a1e125746262103'; // Replace with your free API key
        this.baseUrl = 'https://api.weatherapi.com/v1';
        this.recentSearches = this.loadRecentSearches();
        this.currentWeatherData = null;
        
        this.init();
    }
    
    init() {
        this.setupElements();
        this.setupEventListeners();
        this.loadDefaultLocation();
    }
    
    setupElements() {
        // Search elements
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.locationBtn = document.getElementById('locationBtn');
        
        // Weather display elements
        this.currentWeather = document.getElementById('currentWeather');
        this.weatherDetails = document.getElementById('weatherDetails');
        this.forecastSection = document.getElementById('forecastSection');
        this.recentSearchesSection = document.getElementById('recentSearches');
        
        // Weather data elements
        this.cityName = document.getElementById('cityName');
        this.countryName = document.getElementById('countryName');
        this.dateTime = document.getElementById('dateTime');
        this.weatherIcon = document.getElementById('weatherIcon');
        this.temperature = document.getElementById('temperature');
        this.weatherDescription = document.getElementById('weatherDescription');
        this.feelsLike = document.getElementById('feelsLike');
        
        // Detail elements
        this.windSpeed = document.getElementById('windSpeed');
        this.humidity = document.getElementById('humidity');
        this.pressure = document.getElementById('pressure');
        this.uvIndex = document.getElementById('uvIndex');
        this.visibility = document.getElementById('visibility');
        this.cloudiness = document.getElementById('cloudiness');
        
        // Other elements
        this.forecastContainer = document.getElementById('forecastContainer');
        this.recentList = document.getElementById('recentList');
        this.errorMessage = document.getElementById('errorMessage');
        this.errorText = document.getElementById('errorText');
        this.retryBtn = document.getElementById('retryBtn');
    }
    
    setupEventListeners() {
        // Search functionality
        this.searchBtn.addEventListener('click', () => this.handleSearch());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });
        
        // Location button
        this.locationBtn.addEventListener('click', () => this.getCurrentLocation());
        
        // Retry button
        this.retryBtn.addEventListener('click', () => this.hideError());
        
        // Auto-search on input (with debounce)
        let searchTimeout;
        this.searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (this.searchInput.value.trim().length > 2) {
                    this.handleSearch();
                }
            }, 500);
        });
    }
    
    async handleSearch() {
        const query = this.searchInput.value.trim();
        if (!query) return;
        
        this.showLoading();
        try {
            const weatherData = await this.getWeatherByCity(query);
            this.displayWeatherData(weatherData);
            this.addToRecentSearches(query, weatherData);
        } catch (error) {
            this.showError('City not found. Please try again.');
        }
    }
    
    async getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by your browser');
            return;
        }
        
        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    const weatherData = await this.getWeatherByCoords(latitude, longitude);
                    this.displayWeatherData(weatherData);
                    this.addToRecentSearches('Current Location', weatherData);
                } catch (error) {
                    this.showError('Unable to get weather for your location');
                }
            },
            (error) => {
                this.showError('Unable to access your location. Please enable location services.');
            }
        );
    }
    
    async getWeatherByCity(city) {
        const response = await fetch(
            `${this.baseUrl}/current.json?key=${this.apiKey}&q=${city}&aqi=no`
        );
        
        if (!response.ok) {
            throw new Error('City not found');
        }
        
        const data = await response.json();
        
        // Get forecast data
        const forecastResponse = await fetch(
            `${this.baseUrl}/forecast.json?key=${this.apiKey}&q=${city}&days=5&aqi=no&alerts=no`
        );
        const forecastData = await forecastResponse.json();
        
        return {
            current: data,
            forecast: forecastData
        };
    }
    
    async getWeatherByCoords(lat, lon) {
        const response = await fetch(
            `${this.baseUrl}/current.json?key=${this.apiKey}&q=${lat},${lon}&aqi=no`
        );
        
        if (!response.ok) {
            throw new Error('Location not found');
        }
        
        const data = await response.json();
        
        // Get forecast data
        const forecastResponse = await fetch(
            `${this.baseUrl}/forecast.json?key=${this.apiKey}&q=${lat},${lon}&days=5&aqi=no&alerts=no`
        );
        const forecastData = await forecastResponse.json();
        
        return {
            current: data,
            forecast: forecastData
        };
    }
    
    displayWeatherData(data) {
        this.currentWeatherData = data;
        const { current, forecast } = data;
        
        // Update current weather (WeatherAPI.com format)
        this.cityName.textContent = current.location.name;
        this.countryName.textContent = current.location.country;
        this.dateTime.textContent = this.formatDateTime(new Date());
        this.temperature.textContent = Math.round(current.current.temp_c);
        this.weatherDescription.textContent = current.current.condition.text;
        this.feelsLike.textContent = `${Math.round(current.current.feelslike_c)}°C`;
        
        // Update weather icon (WeatherAPI.com uses condition codes)
        this.weatherIcon.className = this.getWeatherIcon(current.current.condition.code);
        
        // Update weather details
        this.windSpeed.textContent = `${current.current.wind_kph} km/h`;
        this.humidity.textContent = `${current.current.humidity}%`;
        this.pressure.textContent = `${current.current.pressure_mb} hPa`;
        this.visibility.textContent = `${current.current.vis_km} km`;
        this.cloudiness.textContent = `${current.current.cloud}%`;
        
        // UV Index (WeatherAPI.com provides this)
        this.uvIndex.textContent = current.current.uv || 'N/A';
        
        // Show weather sections
        this.showWeatherSections();
        
        // Display forecast
        this.displayForecast(forecast);
        
        // Display recent searches
        this.displayRecentSearches();
    }
    
    displayForecast(forecastData) {
        const forecastDays = forecastData.forecast.forecastday;
        
        this.forecastContainer.innerHTML = forecastDays.map(day => {
            const date = new Date(day.date);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
            const temp = Math.round(day.day.avgtemp_c);
            const icon = this.getWeatherIcon(day.day.condition.code);
            
            return `
                <div class="forecast-item">
                    <div class="forecast-day">${dayName}</div>
                    <i class="${icon} forecast-icon"></i>
                    <div class="forecast-temp">${temp}°C</div>
                </div>
            `;
        }).join('');
    }
    
    getWeatherIcon(conditionCode) {
        // WeatherAPI.com condition code mapping
        if (conditionCode >= 1000 && conditionCode < 1004) {
            return 'fas fa-sun'; // Sunny
        } else if (conditionCode >= 1006 && conditionCode < 1030) {
            return 'fas fa-cloud'; // Partly cloudy / Cloudy
        } else if (conditionCode >= 1063 && conditionCode < 1087) {
            return 'fas fa-cloud-rain'; // Patchy rain possible / Rain
        } else if (conditionCode >= 1114 && conditionCode < 1117) {
            return 'fas fa-snowflake'; // Blowing snow / Blizzard
        } else if (conditionCode >= 1135 && conditionCode < 1147) {
            return 'fas fa-smog'; // Fog / Freezing fog
        } else if (conditionCode >= 1150 && conditionCode < 1201) {
            return 'fas fa-cloud-drizzle'; // Patchy drizzle / Drizzle
        } else if (conditionCode >= 1204 && conditionCode < 1237) {
            return 'fas fa-cloud-showers-heavy'; // Rain / Heavy rain
        } else if (conditionCode >= 1240 && conditionCode < 1247) {
            return 'fas fa-cloud-rain'; // Light rain shower / Moderate or heavy rain shower
        } else if (conditionCode >= 1249 && conditionCode < 1264) {
            return 'fas fa-cloud-rain'; // Light sleet showers / Moderate or heavy sleet showers
        } else if (conditionCode >= 1273 && conditionCode < 1282) {
            return 'fas fa-bolt'; // Patchy light rain with thunder / Moderate or heavy rain with thunder
        } else if (conditionCode >= 1286 && conditionCode < 1303) {
            return 'fas fa-snowflake'; // Patchy snow possible / Snow
        } else {
            return 'fas fa-question'; // Default
        }
    }
    
    formatDateTime(date) {
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        return date.toLocaleDateString('en-US', options);
    }
    
    showWeatherSections() {
        // Hide loading, show weather content
        const loadingElement = this.currentWeather.querySelector('.weather-loading');
        const contentElement = this.currentWeather.querySelector('.weather-content');
        
        if (loadingElement) loadingElement.style.display = 'none';
        if (contentElement) contentElement.style.display = 'block';
        
        // Show other sections
        this.weatherDetails.style.display = 'block';
        this.forecastSection.style.display = 'block';
        this.recentSearchesSection.style.display = 'block';
    }
    
    showLoading() {
        const loadingElement = this.currentWeather.querySelector('.weather-loading');
        const contentElement = this.currentWeather.querySelector('.weather-content');
        
        if (loadingElement) loadingElement.style.display = 'flex';
        if (contentElement) contentElement.style.display = 'none';
        
        // Hide other sections
        this.weatherDetails.style.display = 'none';
        this.forecastSection.style.display = 'none';
        this.recentSearchesSection.style.display = 'none';
        
        this.hideError();
    }
    
    showError(message) {
        this.errorText.textContent = message;
        this.errorMessage.style.display = 'block';
    }
    
    hideError() {
        this.errorMessage.style.display = 'none';
    }
    
    addToRecentSearches(city, weatherData) {
        const searchItem = {
            city: city,
            temp: `${Math.round(weatherData.current.main.temp)}°C`,
            timestamp: Date.now(),
            weather: weatherData.current.weather[0].description
        };
        
        // Remove existing entry for same city
        this.recentSearches = this.recentSearches.filter(item => item.city !== city);
        
        // Add new entry to beginning
        this.recentSearches.unshift(searchItem);
        
        // Keep only last 5 searches
        this.recentSearches = this.recentSearches.slice(0, 5);
        
        // Save to localStorage
        this.saveRecentSearches();
        
        // Update display
        this.displayRecentSearches();
    }
    
    displayRecentSearches() {
        if (this.recentSearches.length === 0) {
            this.recentSearchesSection.style.display = 'none';
            return;
        }
        
        this.recentList.innerHTML = this.recentSearches.map(item => `
            <div class="recent-item" onclick="weatherApp.searchCity('${item.city}')">
                <div>
                    <div class="recent-city">${item.city}</div>
                    <div style="font-size: 12px; color: #888;">${item.weather}</div>
                </div>
                <div class="recent-temp">${item.temp}</div>
            </div>
        `).join('');
        
        this.recentSearchesSection.style.display = 'block';
    }
    
    async searchCity(city) {
        this.searchInput.value = city;
        await this.handleSearch();
    }
    
    loadRecentSearches() {
        try {
            const saved = localStorage.getItem('weatherAppRecentSearches');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('Error loading recent searches:', error);
            return [];
        }
    }
    
    saveRecentSearches() {
        try {
            localStorage.setItem('weatherAppRecentSearches', JSON.stringify(this.recentSearches));
        } catch (error) {
            console.error('Error saving recent searches:', error);
        }
    }
    
    loadDefaultLocation() {
        // Try to get user's location on load
        this.getCurrentLocation();
    }
}

// Initialize the weather app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.weatherApp = new WeatherApp();
});
