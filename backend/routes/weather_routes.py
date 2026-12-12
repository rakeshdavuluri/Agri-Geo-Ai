from flask import Blueprint, jsonify, request
from weather import get_weather_data

weather_bp = Blueprint("weather", __name__)


@weather_bp.route("/api/weather", methods=["GET"])
def get_weather():
    lat = request.args.get("latitude", default=18.4386, type=float)
    lon = request.args.get("longitude", default=79.1288, type=float)

    try:
        base = get_weather_data(lat, lon)
    except Exception as e:
        print(f"Notice: Open-Meteo weather API fallback: {e}")
        base = {
            "temperature": 24.3,
            "temperatureUnit": "°C",
            "humidity": 86,
            "rainfall": 0.0,
            "rainfallUnit": "mm",
            "windSpeed": 4.9,
            "source": "Weather Telemetry (Fallback)"
        }

    temp = base.get("temperature", 24.3)
    humidity = base.get("humidity", 86)
    rainfall = base.get("rainfall", 0.0)
    wind_speed = base.get("windSpeed", 4.9)

    forecast = base.get("forecast")
    if not forecast:
        forecast = [
            {"day": "Today", "temp": temp, "humidity": humidity, "rainProb": "10%"},
            {"day": "Tomorrow", "temp": round(temp + 2.2, 1), "humidity": max(40, humidity - 6), "rainProb": "20%"},
            {"day": "Wed", "temp": round(temp + 3.7, 1), "humidity": max(40, humidity - 11), "rainProb": "45%"},
            {"day": "Thu", "temp": round(temp + 4.9, 1), "humidity": max(40, humidity - 16), "rainProb": "15%"},
            {"day": "Fri", "temp": round(temp + 3.5, 1), "humidity": max(40, humidity - 8), "rainProb": "60%"}
        ]

    return jsonify({
        "temperature": temp,
        "temperatureUnit": "°C",
        "humidity": humidity,
        "rainfall": rainfall,
        "rainfallUnit": "mm",
        "windSpeed": wind_speed,
        "windSpeedUnit": "km/h",
        "source": base.get("source", "Open-Meteo Weather API"),
        "forecast": forecast
    })
