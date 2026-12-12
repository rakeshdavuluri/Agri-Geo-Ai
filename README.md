# 🌾 Agri-Geo-AI
### AI-Powered Paddy Crop Monitoring and Geospatial Intelligence Platform

**Agri-Geo-AI** is an AI-powered agricultural intelligence platform designed to help farmers monitor paddy crop health using satellite-based geospatial analysis, machine learning, weather information, and intelligent recommendations.

The platform combines Sentinel-2 satellite data, vegetation indices, and an XGBoost machine learning model to support crop stress identification and data-driven farm management.

---

## 🚨 Problem Statement

Farmers often face difficulties identifying crop health problems, vegetation stress, and water-related issues at an early stage.

Traditional field monitoring methods can be time-consuming, expensive, and difficult to scale across large agricultural areas.

There is a need for an intelligent, geospatially enabled system that helps farmers monitor crop conditions and make informed agricultural decisions.

## 💡 Proposed Solution

Agri-Geo-AI provides an integrated crop monitoring platform that:

- Uses geospatial farm location information.
- Integrates Sentinel-2 satellite-based vegetation analysis.
- Evaluates NDVI, NDWI, and EVI indicators.
- Uses machine learning for crop stress classification.
- Provides weather information for agricultural monitoring.
- Generates crop health insights and recommendations.
- Presents farm information through an interactive dashboard.

## ✨ Key Features

### 1. Geospatial Farm Monitoring
- Farm location search and selection.
- Latitude and longitude-based farm registration.
- Geocoding using OpenStreetMap Nominatim, Photon, and Open-Meteo.

### 2. Satellite-Based Crop Analysis
- Sentinel-2 satellite data integration.
- NDVI – Normalized Difference Vegetation Index.
- NDWI – Normalized Difference Water Index.
- EVI – Enhanced Vegetation Index.
- Vegetation and water-related crop monitoring.

### 3. AI-Based Crop Stress Prediction
- XGBoost machine learning model.
- Crop health classification.
- Stress identification and confidence reporting.
- Prediction-based monitoring insights.

### 4. Weather Intelligence
- Weather information integration.
- Temperature, humidity, rainfall, and wind monitoring.
- Weather information for agricultural decision support.

### 5. Intelligent Recommendations
- Crop health monitoring insights.
- Water stress recommendations.
- Farm management suggestions.
- Historical crop health trends.

### 6. Interactive Dashboard
- Farm health overview.
- Satellite analysis interface.
- Crop prediction dashboard.
- Weather monitoring.
- Reports and notifications.

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Farmer / User] --> B[React Web Application]
    B --> C[Farm Location Selection]
    C --> D[Flask Backend API]
    D --> E[Geospatial Processing]
    E --> F[Sentinel-2 Satellite Data]
    F --> G[NDVI NDWI EVI]
    G --> H[XGBoost ML Model]
    I[Weather Services] --> D
    H --> J[Crop Health Classification]
    J --> K[AI Recommendations]
    K --> L[Dashboard and Reports]
```

## 🧠 Machine Learning Approach

**Model:** XGBoost Classification

The machine learning component is designed to evaluate crop-related features and classify crop health conditions.

Input features include:
- NDVI
- NDWI
- EVI
- Weather-related parameters

Expected output:
- Healthy crop condition
- Moderate crop stress
- Severe crop stress

The system also provides prediction confidence and crop management recommendations.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Backend | Python, Flask |
| Machine Learning | XGBoost, Scikit-learn |
| Satellite Data | Sentinel-2 |
| Geospatial Services | OpenStreetMap, Photon, Open-Meteo Geocoding |
| Data Processing | Pandas, NumPy |
| Database | SQLite |
| API Communication | REST API, Axios |
| Model Storage | Joblib |

## 📂 Project Structure

```text
Agri-Geo-AI/
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── app.py
│   ├── main.py
│   ├── geocode.py
│   ├── satellite.py
│   ├── prediction.py
│   ├── recommendation.py
│   ├── weather.py
│   ├── train_xgboost.py
│   ├── requirements.txt
│   └── database.db
│
├── public/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── pages/
│   ├── services/
│   └── main.jsx
│
├── index.html
├── package.json
├── package-lock.json
├── tailwind.config.js
├── vite.config.js
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Python 3.10 or compatible version
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/rakeshdavuluri/Agri-Geo-Ai.git
cd Agri-Geo-Ai
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 4. Start the Backend

Run the configured backend entry point (`main.py` or `app.py`, depending on the application configuration).

For example:

```bash
python main.py
```

### 5. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local development URL displayed by Vite in your browser.

## 🔮 Future Enhancements

- Real-time satellite data processing and monitoring.
- Field-level crop stress mapping.
- Improved prediction accuracy using additional agricultural datasets.
- Mobile application for farmers.
- Multilingual farmer assistance.
- Early warning notifications for crop stress.
- Integration with additional agricultural data sources.

## 🌍 Impact

Agri-Geo-AI aims to support:

- Smarter agricultural monitoring.
- Early identification of crop stress.
- Better water resource management.
- Data-driven farming decisions.
- Sustainable agricultural practices.

## 👨‍💻 Project Repository

**GitHub:** https://github.com/rakeshdavuluri/Agri-Geo-Ai

---

*Agri-Geo-AI – Transforming Agricultural Monitoring Through Artificial Intelligence and Geospatial Intelligence.*
