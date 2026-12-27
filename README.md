# Agri-Geo-AI
### AI-Powered Paddy Crop Monitoring and Geospatial Intelligence Platform

**Agri-Geo-AI** is an intelligent agricultural monitoring platform that combines satellite remote sensing, geospatial technologies, machine learning and weather information to support data-driven paddy crop monitoring.

The platform is designed to help users assess agricultural field conditions, monitor vegetation health, identify potential crop stress and obtain useful insights through an interactive web dashboard.

---

## 1. Project Overview

Agriculture plays an important role in food security and the economy. However, monitoring crop conditions across large agricultural areas through traditional field inspections can be time-consuming and difficult.

Agri-Geo-AI addresses this challenge by integrating satellite-derived information and machine learning techniques into a location-based crop monitoring platform.

Users can identify their farm location, access agricultural monitoring information, analyse vegetation indicators and view crop-condition predictions through a centralized dashboard.

The project primarily focuses on paddy crop monitoring and is being developed incrementally, with scope for additional features and improvements.

## 2. Problem Statement

Farmers may experience difficulties in identifying changes in crop health, vegetation conditions and water availability at an early stage.

Traditional monitoring methods often require frequent field visits and manual observations. These methods can be difficult to scale across multiple agricultural fields.

There is a need for an accessible monitoring solution that combines geospatial information, satellite observations and machine learning to provide timely agricultural insights.

## 3. Proposed Solution

Agri-Geo-AI provides a web-based agricultural intelligence platform that combines:

- Farm location identification using geographical coordinates.
- Sentinel-2 satellite data for agricultural observation.
- Vegetation index analysis using NDVI, NDWI and EVI.
- Machine-learning-based crop stress prediction using XGBoost.
- Weather information for environmental monitoring.
- Crop monitoring dashboards and visual reports.
- Agricultural recommendations based on available analysis information.

The platform is intended to support agricultural decision-making and complement traditional field observations.

## 4. Project Objectives

1. Develop a centralized platform for monitoring paddy crop conditions.
2. Integrate geospatial information for farm location identification.
3. Use satellite observations to analyse agricultural vegetation.
4. Calculate vegetation indicators to understand crop conditions.
5. Apply machine learning to identify potential crop stress.
6. Present agricultural information through interactive dashboards.
7. Integrate weather information to provide additional environmental context.
8. Generate useful insights to support informed agricultural decisions.

## 5. Key Features

| Feature | Description |
|---|---|
| Farm Location Management | Identify and manage agricultural locations using geographical information. |
| Satellite Crop Analysis | Access and analyse Sentinel-2-related satellite information. |
| Vegetation Index Analysis | Examine NDVI, NDWI and EVI indicators. |
| AI Crop Stress Prediction | Apply an XGBoost model to estimate crop-condition categories. |
| Weather Monitoring | Display weather information relevant to agricultural monitoring. |
| Interactive Dashboard | Present crop indicators, farm information and analysis results. |
| Farm Health Visualization | Visualize geographical and crop monitoring information. |
| Recommendations | Display suggested actions based on available analysis results. |
| Reports | Present agricultural monitoring information in report form. |

## 6. System Workflow

The general project workflow is:

1. **Farm Identification:** The user selects or enters the agricultural location.
2. **Geospatial Processing:** The selected location is used to identify the relevant geographical area.
3. **Satellite Information:** Relevant satellite observations are accessed for agricultural analysis.
4. **Vegetation Analysis:** Vegetation indices such as NDVI, NDWI and EVI are used to examine crop conditions.
5. **Machine Learning:** Available features are passed to the trained XGBoost model for crop-condition prediction.
6. **Weather Integration:** Weather information provides additional environmental context.
7. **Dashboard Visualization:** Results are presented through the web interface.
8. **Recommendations:** The platform displays insights to support agricultural decision-making.

## 7. Technology Stack

### Frontend
- React.js
- JavaScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

### Backend
- Python
- Flask
- REST APIs
- SQLite

### Artificial Intelligence and Machine Learning
- XGBoost
- Scikit-learn
- Pandas
- Joblib

### Geospatial and Satellite Technologies
- Sentinel-2 satellite data
- NDVI (Normalized Difference Vegetation Index)
- NDWI (Normalized Difference Water Index)
- EVI (Enhanced Vegetation Index)
- Geographical coordinates and location services

### External Services
- OpenStreetMap Nominatim
- Photon Geocoding
- Open-Meteo
- Gemini API integration (where configured)

## 8. System Requirements

Before installing the project, make sure the following software is available:

| Software | Purpose |
|---|---|
| Git | Source-code management |
| Node.js and npm | Frontend dependencies and development server |
| Python 3 | Backend execution |
| Visual Studio Code | Development environment |
| Modern Web Browser | Accessing the application |

Check your installations:

```bash
git --version
node --version
npm --version
python --version
```

## 9. Installation and Setup

### Step 1: Clone the Repository

Open a terminal and execute:

```bash
git clone https://github.com/rakeshdavuluri/Agri-Geo-Ai.git
```

Navigate to the project directory:

```bash
cd Agri-Geo-Ai
```

### Step 2: Install Frontend Dependencies

Install the required Node.js packages:

```bash
npm install
```

### Step 3: Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

If script execution is restricted, use Command Prompt:

```cmd
venv\Scripts\activate.bat
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

### Step 4: Configure Environment Variables

Create your local environment file using the supplied example:

```powershell
Copy-Item .env.example .env
```

Open `backend/.env` and configure the required values according to the variable names in `.env.example`.

Do not upload `.env` or private API keys to GitHub.

### Step 5: Start the Backend

From the `backend` directory, run:

```bash
python app.py
```

Keep the backend terminal running.

### Step 6: Start the Frontend

Open a second terminal in the project root directory:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser. It is commonly:

```text
http://localhost:5173
```

**Important:** The frontend and backend must both be running for features that depend on backend APIs.

## 10. Project Structure

```text
Agri-Geo-Ai/
│
├── backend/
│   ├── app.py
│   ├── models/
│   │   └── farm_model.py
│   ├── routes/
│   │   ├── auth_routes.py
│   │   ├── farm_routes.py
│   │   ├── predict_routes.py
│   │   ├── satellite_routes.py
│   │   └── weather_routes.py
│   ├── services/
│   ├── utils/
│   ├── satellite.py
│   ├── prediction.py
│   ├── recommendation.py
│   ├── weather.py
│   ├── requirements.txt
│   └── .env.example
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
│   ├── App.jsx
│   └── main.jsx
│
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tailwind.config.js
├── vite.config.js
└── README.md
```

*The structure above is a simplified overview. Additional files and model artifacts are maintained in the repository.*

## 11. Machine Learning Component

The project uses an XGBoost-based machine learning approach for crop-condition prediction.

The model uses available agricultural features to estimate crop-condition categories.

Vegetation indices provide information about vegetation characteristics:

- **NDVI:** Helps assess vegetation greenness and vigour.
- **NDWI:** Provides information about water-related vegetation or surface conditions, depending on the index formulation.
- **EVI:** Helps assess vegetation characteristics while reducing some atmospheric and canopy-related influences.

Model predictions should be interpreted as decision-support information rather than a definitive diagnosis of a crop disease.

Model performance should be evaluated using the documented test dataset and evaluation metrics.

## 12. API and Backend

The Flask backend provides application services through REST API routes.

The backend is responsible for:

- User authentication.
- Farm information and location management.
- Geocoding and location-related operations.
- Satellite analysis operations.
- Crop-condition prediction.
- Weather information.
- Recommendation generation.

The React frontend communicates with backend services using Axios.

## 13. Security Considerations

The following practices should be followed during development:

- Keep API keys and credentials in local environment variables.
- Never commit `.env` files.
- Do not upload private user information or production databases.
- Validate incoming API requests.
- Keep dependencies updated.
- Review changes before merging them into the main branch.
- Use secure authentication and password-handling practices.

## 14. Current Development Status

Agri-Geo-AI is an ongoing development project.

The repository is maintained through incremental updates, with improvements to the frontend, backend, machine-learning components and agricultural monitoring capabilities.

Planned areas of improvement include:

- Improving satellite-data processing and reliability.
- Expanding and validating the crop-monitoring dataset.
- Improving machine-learning model evaluation.
- Enhancing map-based agricultural visualization.
- Improving API reliability and error handling.
- Adding automated tests and deployment support.

## 15. Contribution Guidelines

Contributions and improvements are welcome.

The project follows a branch-based development workflow:

1. Clone the repository.
2. Create a feature branch.
3. Implement the required changes.
4. Test the frontend and backend.
5. Commit and push your changes.
6. Submit a pull request for review.

Example:

```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name

git add .
git commit -m "Describe your changes"
git push -u origin feature/your-feature-name
```

Submit a pull request according to the repository's branch protection rules.

## 16. Future Scope

- More extensive satellite time-series analysis.
- Improved crop stress classification.
- Additional crop monitoring support.
- Enhanced field-level geospatial visualization.
- Improved weather-based agricultural insights.
- Better model explainability and evaluation.
- Scalable deployment for wider agricultural use.

## 17. Disclaimer

Agri-Geo-AI is a developing agricultural monitoring and decision-support project. Satellite observations and machine-learning predictions may be affected by data availability, image quality, model limitations and environmental conditions.

The platform is intended to complement, not replace, expert agricultural advice and direct field inspection.

## 18. Repository

**GitHub:** https://github.com/rakeshdavuluri/Agri-Geo-Ai

---

**Agri-Geo-AI — Connecting Satellite Intelligence, Machine Learning and Agriculture.**