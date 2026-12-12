import csv
from satellite import get_satellite_data
from weather import get_weather_data


# Number of samples to collect
samples = 20


file_name = "sentinel_training_data.csv"


with open(file_name, "w", newline="") as file:

    writer = csv.writer(file)

    writer.writerow([
        "NDVI",
        "NDWI",
        "EVI",
        "Temperature",
        "Rainfall",
        "Stress"
    ])


    for i in range(samples):

        print("Collecting sample:", i+1)


        satellite = get_satellite_data(
            18.4386,
            79.1288
        )


        weather = get_weather_data()


        ndvi = satellite["ndvi"]
        ndwi = satellite["ndwi"]
        evi = satellite["evi"]


        temperature = weather["temperature"]
        rainfall = weather["rainfall"]


        # Automatic labeling

        if ndvi >= 0.7:

            stress = "Healthy"


        elif ndvi >= 0.4:

            stress = "Moderate"


        else:

            stress = "Severe"



        writer.writerow([

            ndvi,
            ndwi,
            evi,
            temperature,
            rainfall,
            stress

        ])


print("Dataset created successfully!")