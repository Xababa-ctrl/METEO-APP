import fs from "fs";
import path from "path";

function mapWeatherCode(code) {
  // mapping minimal, suffisant pour démarrer
  if (code === 0) return { description: "clear sky", icon: "01d" };
  if ([1, 2, 3].includes(code)) return { description: "cloudy", icon: "03d" };
  if ([45, 48].includes(code)) return { description: "fog", icon: "50d" };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code))
    return { description: "rain", icon: "10d" };
  if ([71, 73, 75, 85, 86].includes(code)) return { description: "snow", icon: "13d" };
  if ([95, 96, 99].includes(code)) return { description: "thunderstorm", icon: "11d" };

  return { description: "unknown", icon: "01d" };
}

export default async function handler(req, res) {
  const configPath = path.join(process.cwd(), "config.json");
const configRaw = fs.readFileSync(configPath, "utf-8");
const config = JSON.parse(configRaw);

const { city, country, latitude, longitude } = config;

const getWeatherData = await fetch(
  `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m,visibility&daily=sunrise,sunset&timezone=auto`
);


const data = await getWeatherData.json();

const { description, icon } = mapWeatherCode(data.current_weather?.weathercode);

// Humidité et visibilité : on prend la première valeur de la série horaire
const humidity = data.hourly?.relativehumidity_2m?.[0] ?? null;
const visibilityMeters = data.hourly?.visibility?.[0] ?? null;

// Sunrise / Sunset : 1ère valeur du tableau daily
const sunrise = data.daily?.sunrise?.[0] ?? null;
const sunset = data.daily?.sunset?.[0] ?? null;

res.status(200).json({
  name: city,

  dt: data.current_weather?.time
  ? Math.floor(new Date(data.current_weather.time).getTime() / 1000)
  : Math.floor(Date.now() / 1000),
  
  timezone: -new Date().getTimezoneOffset() * 60,

  sys: {
    country,
    sunrise: sunrise ? Math.floor(new Date(sunrise).getTime() / 1000) : null,
    sunset: sunset ? Math.floor(new Date(sunset).getTime() / 1000) : null,
  },
  weather: [
    {
      description,
      icon,
    },
  ],
  main: {
    temp: data.current_weather?.temperature ?? null,
    feels_like: data.current_weather?.temperature ?? null, // approximation pour garder l’UI
    humidity,
  },
  wind: {
    speed: data.current_weather?.windspeed ?? null,
    deg: data.current_weather?.winddirection ?? null,
  },
  visibility: visibilityMeters ? Math.round(visibilityMeters) : null,
});

}
