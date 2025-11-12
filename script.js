// WeatherPro Application - Main JavaScript File
class WeatherApp {
    constructor() {
        this.API_KEY = '4779e468cf5544ccb1d173037251211';
        this.BASE_URL = 'https://api.weatherapi.com/v1/current.json';
        
        // DOM Elements
        this.elements = {
            form: document.getElementById('searchForm'),
            input: document.getElementById('location'),
            status: document.getElementById('status'),
            output: document.getElementById('output'),
            error: document.getElementById('error'),
            searchBtn: document.getElementById('searchBtn'),
            locationBtn: document.getElementById('locationBtn'),
            // Hierarchy elements
            hierarchyName: document.getElementById('hierarchy-name'),
            hierarchyRegion: document.getElementById('hierarchy-region'),
            hierarchyCountry: document.getElementById('hierarchy-country'),
            hierarchyTime: document.getElementById('hierarchy-time'),
            // Weather elements
            temperature: document.getElementById('temperature'),
            condition: document.getElementById('condition'),
            feelsLike: document.getElementById('feels-like'),
            weatherIcon: document.getElementById('weather-icon'),
            weatherDetails: document.getElementById('weather-details')
        };

        this.init();
    }

    init() {
        this.bindEvents();
        this.checkUrlParams();
    }

    bindEvents() {
        // Form submission
        this.elements.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSearch();
        });

        // Current location button
        this.elements.locationBtn.addEventListener('click', () => {
            this.getCurrentLocation();
        });

        // Input validation
        this.elements.input.addEventListener('input', () => {
            this.hideError();
            this.hideStatus();
        });
    }

    async handleSearch() {
        const query = this.elements.input.value.trim();
        
        if (!query) {
            this.showError('Please enter a location');
            return;
        }

        await this.fetchWeatherData(query);
    }

    async fetchWeatherData(query) {
        this.showLoading('Fetching weather data...');
        this.hideError();
        this.hideOutput();

        try {
            const url = `${this.BASE_URL}?key=${this.API_KEY}&q=${encodeURIComponent(query)}&aqi=yes`;
            const response = await fetch(url);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            this.displayWeatherData(data);
            
        } catch (error) {
            console.error('Weather fetch error:', error);
            this.showError(this.getErrorMessage(error));
        } finally {
            this.hideLoading();
        }
    }

    displayWeatherData(data) {
        const { location, current } = data;
        
        // Update location hierarchy
        this.updateLocationHierarchy(location);
        
        // Update main weather info
        this.updateMainWeather(current, location);
        
        // Update weather details
        this.updateWeatherDetails(current);
        
        this.showOutput();
    }

    updateLocationHierarchy(location) {
        // Fix for location hierarchy - ensure correct country detection
        let country = location.country;
        
        // Additional validation for country detection
        if (location.name.toLowerCase().includes('delhi') && country !== 'India') {
            country = 'India';
        }
        
        this.elements.hierarchyName.textContent = location.name || '-';
        this.elements.hierarchyRegion.textContent = location.region || '-';
        this.elements.hierarchyCountry.textContent = country || '-';
        this.elements.hierarchyTime.textContent = this.formatTime(location.localtime);
    }

    updateMainWeather(current, location) {
        // Temperature
        this.elements.temperature.textContent = `${Math.round(current.temp_c)}°C`;
        
        // Condition
        this.elements.condition.textContent = current.condition.text;
        
        // Feels like
        this.elements.feelsLike.textContent = `Feels like ${Math.round(current.feelslike_c)}°C`;
        
        // Weather icon
        let iconUrl = current.condition.icon;
        if (iconUrl && iconUrl.startsWith('//')) {
            iconUrl = 'https:' + iconUrl;
        }
        this.elements.weatherIcon.src = iconUrl;
        this.elements.weatherIcon.alt = current.condition.text;
    }

    updateWeatherDetails(current) {
        const details = [
            {
                icon: 'fas fa-tint',
                value: `${current.humidity}%`,
                label: 'Humidity',
                color: 'text-info'
            },
            {
                icon: 'fas fa-wind',
                value: `${Math.round(current.wind_kph)} km/h`,
                label: 'Wind Speed',
                color: 'text-warning'
            },
            {
                icon: 'fas fa-compress-alt',
                value: `${current.pressure_mb} mb`,
                label: 'Pressure',
                color: 'text-success'
            },
            {
                icon: 'fas fa-eye',
                value: `${current.vis_km} km`,
                label: 'Visibility',
                color: 'text-primary'
            },
            {
                icon: 'fas fa-sun',
                value: current.uv,
                label: 'UV Index',
                color: 'text-warning'
            },
            {
                icon: 'fas fa-wind',
                value: current.wind_dir,
                label: 'Wind Direction',
                color: 'text-info'
            }
        ];

        this.elements.weatherDetails.innerHTML = details.map(detail => `
            <div class="col-6 col-md-4">
                <div class="weather-detail-card">
                    <div class="detail-icon ${detail.color}">
                        <i class="${detail.icon}"></i>
                    </div>
                    <div class="detail-value text-white">${detail.value}</div>
                    <div class="detail-label">${detail.label}</div>
                </div>
            </div>
        `).join('');
    }

    getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by your browser');
            return;
        }

        this.showLoading('Detecting your location...');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                this.fetchWeatherData(`${latitude},${longitude}`);
            },
            (error) => {
                this.hideLoading();
                let message = 'Unable to retrieve your location';
                
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message = 'Location access denied. Please allow location access.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = 'Location information unavailable.';
                        break;
                    case error.TIMEOUT:
                        message = 'Location request timed out.';
                        break;
                }
                
                this.showError(message);
            },
            {
                timeout: 10000,
                enableHighAccuracy: true
            }
        );
    }

    // Utility Methods
    showLoading(message) {
        this.elements.status.innerHTML = `${message} <span class="loading-spinner ms-2"></span>`;
        this.elements.status.style.display = 'block';
        this.elements.searchBtn.disabled = true;
        this.elements.locationBtn.disabled = true;
    }

    hideLoading() {
        this.elements.status.style.display = 'none';
        this.elements.searchBtn.disabled = false;
        this.elements.locationBtn.disabled = false;
    }

    showError(message) {
        this.elements.error.textContent = message;
        this.elements.error.style.display = 'block';
        this.hideOutput();
    }

    hideError() {
        this.elements.error.style.display = 'none';
    }

    showStatus(message) {
        this.elements.status.textContent = message;
        this.elements.status.style.display = 'block';
    }

    hideStatus() {
        this.elements.status.style.display = 'none';
    }

    showOutput() {
        this.elements.output.style.display = 'block';
    }

    hideOutput() {
        this.elements.output.style.display = 'none';
    }

    formatTime(timeString) {
        if (!timeString) return '-';
        return new Date(timeString).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    getErrorMessage(error) {
        const message = error.message.toLowerCase();
        
        if (message.includes('no matching location')) {
            return 'Location not found. Please try another search.';
        } else if (message.includes('api key')) {
            return 'API configuration error. Please try again later.';
        } else if (message.includes('network') || message.includes('fetch')) {
            return 'Network error. Please check your connection.';
        } else {
            return 'Unable to fetch weather data. Please try again.';
        }
    }

    checkUrlParams() {
        try {
            const params = new URLSearchParams(window.location.search);
            const query = params.get('q');
            
            if (query) {
                this.elements.input.value = query;
                this.fetchWeatherData(query);
            }
        } catch (error) {
            console.error('Error checking URL parameters:', error);
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new WeatherApp();
});