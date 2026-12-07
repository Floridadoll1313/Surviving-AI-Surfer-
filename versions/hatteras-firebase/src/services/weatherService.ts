export interface WeatherData {
  temp: number;
  condition: string;
  windSpeed: number;
  isRaining: boolean;
  description: string;
  lastUpdated: number;
}

export async function getHatterasWeather(): Promise<WeatherData> {
  try {
    // Using Open-Meteo (free, no key required) for Hatteras, NC (35.22, -75.69)
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=35.22&longitude=-75.69&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto"
    );
    const data = await response.json();
    const current = data.current;

    // Interpret weather code (WMO codes)
    let condition = "Clear";
    if (current.weather_code >= 1 && current.weather_code <= 3) condition = "Partly Cloudy";
    if (current.weather_code >= 45 && current.weather_code <= 48) condition = "Foggy";
    if (current.weather_code >= 51 && current.weather_code <= 67) condition = "Raining";
    if (current.weather_code >= 71 && current.weather_code <= 77) condition = "Snowing";
    if (current.weather_code >= 80 && current.weather_code <= 99) condition = "Stormy";

    return {
      temp: Math.round(current.temperature_2m),
      condition: condition,
      windSpeed: Math.round(current.wind_speed_10m),
      isRaining: current.precipitation > 0,
      description: `It's currently ${condition} in Hatteras with a temperature of ${Math.round(current.temperature_2m)}°C and winds at ${Math.round(current.wind_speed_10m)} km/h.`,
      lastUpdated: Date.now()
    };
  } catch (error) {
    console.error("Failed to fetch Hatteras weather:", error);
    // Fallback to a default "island" weather
    return {
      temp: 22,
      condition: "Sunny",
      windSpeed: 15,
      isRaining: false,
      description: "The sun is shining over Hatteras Island.",
      lastUpdated: Date.now()
    };
  }
}
