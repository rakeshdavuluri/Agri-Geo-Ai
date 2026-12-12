from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from satellite import get_satellite_data
from weather import get_weather_data
from prediction import predict_stress
from recommendation import generate_recommendation

                                                                                    
app = FastAPI(
    title="AI Paddy Crop Health Monitoring System"
)


# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Paddy Crop AI Backend Running"
    }


from fastapi import Query


@app.get("/farm-analysis")
def farm_analysis(
    latitude: float = Query(18.4386),
    longitude: float = Query(79.1288)
):

    satellite_data = get_satellite_data(
        latitude = latitude,
        longitude = longitude
    )
    weather_data = get_weather_data(latitude, longitude)

    prediction = predict_stress(
        satellite_data,
        weather_data
    )

    recommendations = generate_recommendation(
        prediction
    )


    return {

        "cropHealth": {

            "ndvi": satellite_data["ndvi"],
            "ndwi": satellite_data["ndwi"],
            "evi": satellite_data["evi"],

            "status": prediction["status"]

        },


        "weather": weather_data,


        "aiPrediction": prediction,


        "aiRecommendations": recommendations

    }