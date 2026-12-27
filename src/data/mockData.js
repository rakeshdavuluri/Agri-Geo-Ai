// Multispectral Sentinel-2 Satellite & Agronomic Data for XGBoost Crop Stress Model

export const PADDY_VARIETIES = [
  'Paddy - Sona Masoori (BPT 5204)',
  'Paddy - Basmati 1121',
  'Paddy - IR64',
  'Paddy - Swarna (MTU 7029)',
  'Paddy - Telangana Sona (RNR 15048)',
  'Paddy - CR Dhan 304',
  'Paddy - Ponni Traditional'
];

export const CROP_GROWTH_STAGES = [
  {
    id: 'Sowing',
    label: 'Sowing & Germination',
    days: '0 - 15 Days'
  },
  {
    id: 'Vegetative Stage',
    label: 'Vegetative Stage',
    days: '16 - 45 Days'
  },
  {
    id: 'Flowering Stage',
    label: 'Flowering Stage',
    days: '46 - 75 Days'
  },
  {
    id: 'Grain Filling Stage',
    label: 'Grain Filling Stage',
    days: '76 - 105 Days'
  },
  {
    id: 'Harvest',
    label: 'Harvest Ready',
    days: '106 - 120 Days'
  }
];

export const DEMO_FARMS = [
  {
    id: 'farm-1',
    farmerName: 'Ramesh Kumar',
    email: 'ramesh.kumar@agrifarm.in',
    password: 'paddy123',
    phone: '+91 98765 43210',
    farmName: 'Green Acres Paddy Estate',
    cropType: 'Paddy - Sona Masoori (BPT 5204)',
    cropStage: 'Vegetative Stage',
    sowingDate: '2026-08-10',
    fieldSizeAcres: 6.5,
    location: {
      address: 'Karimnagar District, Telangana',
      lat: 18.4386,
      lng: 79.1288,
      pincode: '505001'
    },
    cropHealth: {
      status: 'Severe Stress',
      statusScore: 35,
      ndvi: 0.175,
      ndviStatus: 'Critical Vegetation Stress',
      ndwi: -0.022,
      ndwiStatus: 'Severe Moisture Deficit',
      evi: 0.218,
      eviStatus: 'Low Biomass Density',
      chlorophyllIndex: 22.5
    },
    weather: {
      temperature: 24.3,
      temperatureUnit: '°C',
      humidity: 86,
      rainfall: 0,
      rainfallUnit: 'mm',
      windSpeed: 4.9,
      forecast: [
        { day: 'Today', temp: 24.3, humidity: 86, rainProb: '10%' },
        { day: 'Tomorrow', temp: 26.5, humidity: 80, rainProb: '20%' },
        { day: 'Wed', temp: 28.0, humidity: 75, rainProb: '45%' },
        { day: 'Thu', temp: 29.2, humidity: 70, rainProb: '15%' },
        { day: 'Fri', temp: 27.8, humidity: 78, rainProb: '60%' }
      ]
    },
    aiPrediction: {
      modelName: 'XGBoost Crop Stress Classification',
      status: 'Severe',
      stressCategory: 'Severe Stress',
      stressType: 'Severe Vegetation Stress',
      confidence: 96.87,
      affectedAreaPercentage: 45,
      riskLevel: 'High Risk',
      detectedDate: '2026-10-03',
      diagnosticSummary:
        'XGBoost evaluated Sentinel-2 NDVI, NDWI, EVI and weather parameters. Severe vegetation stress detected in paddy field.'
    },
    aiRecommendations: [
      {
        id: 'rec-1',
        title: 'Immediate Field Inspection Required',
        priority: 'High',
        category: 'Crop Health',
        description:
          'Severe crop stress detected. Inspect field conditions and take corrective action.',
        timeframe: 'Immediate',
        icon: 'alert-triangle'
      },
      {
        id: 'rec-2',
        title: 'Review Irrigation Conditions',
        priority: 'High',
        category: 'Water Stress',
        description:
          'Check water supply and possible environmental stress factors.',
        timeframe: 'Immediate',
        icon: 'droplets'
      }
    ],
    trendData: [
      {
        day: 'Day 10',
        ndvi: 0.30,
        ndwi: 0.60,
        evi: 0.22,
        baselineNDVI: 0.75
      },
      {
        day: 'Day 20',
        ndvi: 0.35,
        ndwi: 0.40,
        evi: 0.25,
        baselineNDVI: 0.75
      },
      {
        day: 'Day 45 Current',
        ndvi: 0.175,
        ndwi: -0.022,
        evi: 0.218,
        baselineNDVI: 0.75
      }
    ]
  },
  {
    id: 'farm-2',
    farmerName: 'Priya Sharma',
    email: 'priya.sharma@krishiseva.org',
    password: 'paddy123',
    phone: '+91 91234 56789',
    farmName: 'Surya Paddy Farm',
    cropType: 'Paddy - Basmati 1121',
    cropStage: 'Flowering Stage',
    sowingDate: '2026-07-20',
    fieldSizeAcres: 8.2,
    location: {
      address: 'Karnal District, Haryana',
      lat: 29.6857,
      lng: 76.9905,
      pincode: '132001'
    },
    cropHealth: {
      status: 'Healthy',
      statusScore: 92,
      ndvi: 0.81,
      ndviStatus: 'Optimal Vegetation',
      ndwi: 0.58,
      ndwiStatus: 'Excellent Hydration',
      evi: 0.69,
      eviStatus: 'High Biomass Density',
      chlorophyllIndex: 46.8
    },
    weather: {
      temperature: 28.5,
      temperatureUnit: '°C',
      humidity: 82,
      rainfall: 28,
      rainfallUnit: 'mm',
      windSpeed: 8.5,
      forecast: [
        { day: 'Today', temp: 28.5, humidity: 82, rainProb: '30%' },
        { day: 'Tomorrow', temp: 29.0, humidity: 79, rainProb: '15%' },
        { day: 'Wed', temp: 30.1, humidity: 72, rainProb: '10%' },
        { day: 'Thu', temp: 28.8, humidity: 80, rainProb: '40%' },
        { day: 'Fri', temp: 27.5, humidity: 85, rainProb: '70%' }
      ]
    },
    aiPrediction: {
      modelName: 'XGBoost Crop Stress Classification',
      status: 'Healthy',
      stressCategory: 'Healthy',
      stressType: 'Optimal Vegetative Canopy & Water Balance',
      confidence: 97.8,
      affectedAreaPercentage: 2.1,
      riskLevel: 'Low Risk',
      detectedDate: '2026-10-03',
      diagnosticSummary:
        'XGBoost model evaluated Sentinel-2 indices NDVI 0.81, NDWI 0.58 and EVI 0.69. Crop condition is healthy.'
    },
    aiRecommendations: [
      {
        id: 'rec-101',
        title: 'Maintain 3-5cm Standing Water',
        priority: 'Medium',
        category: 'NDWI & Flowering Stage',
        description:
          'Maintain proper water level during flowering stage for better grain formation.',
        timeframe: 'Next 14 days',
        icon: 'droplets'
      },
      {
        id: 'rec-102',
        title: 'Apply Potassium Fertilizer',
        priority: 'Medium',
        category: 'EVI & Biomass',
        description:
          'Apply recommended potassium dose to improve grain quality.',
        timeframe: 'Within 5 days',
        icon: 'zap'
      }
    ],
    trendData: [
      {
        day: 'Day 10',
        ndvi: 0.32,
        ndwi: 0.62,
        evi: 0.25,
        baselineNDVI: 0.75
      },
      {
        day: 'Day 30',
        ndvi: 0.62,
        ndwi: 0.57,
        evi: 0.50,
        baselineNDVI: 0.75
      },
      {
        day: 'Day 50 Current',
        ndvi: 0.81,
        ndwi: 0.58,
        evi: 0.69,
        baselineNDVI: 0.75
      }
    ]
  },
  {
    id: 'farm-3',
    farmerName: 'Venkatesh Rao',
    email: 'venkat.paddy@deltaagri.com',
    password: 'paddy123',
    phone: '+91 94400 11223',
    farmName: 'Godavari Delta Paddy Field #4',
    cropType: 'Paddy - IR64',
    cropStage: 'Grain Filling Stage',
    sowingDate: '2026-07-01',
    fieldSizeAcres: 4.8,
    location: {
      address: 'East Godavari, Andhra Pradesh',
      lat: 16.9891,
      lng: 82.2475,
      pincode: '533001'
    },
    cropHealth: {
      status: 'Severe Stress',
      statusScore: 42,
      ndvi: 0.49,
      ndviStatus: 'Critical Drop',
      ndwi: 0.31,
      ndwiStatus: 'Severe Water Stress',
      evi: 0.39,
      eviStatus: 'Reduced Biomass',
      chlorophyllIndex: 26.4
    },
    weather: {
      temperature: 35.8,
      temperatureUnit: '°C',
      humidity: 61,
      rainfall: 0,
      rainfallUnit: 'mm',
      windSpeed: 16.4,
      forecast: [
        { day: 'Today', temp: 35.8, humidity: 61, rainProb: '0%' },
        { day: 'Tomorrow', temp: 36.2, humidity: 58, rainProb: '5%' },
        { day: 'Wed', temp: 35.0, humidity: 65, rainProb: '20%' },
        { day: 'Thu', temp: 34.5, humidity: 68, rainProb: '35%' },
        { day: 'Fri', temp: 33.0, humidity: 74, rainProb: '50%' }
      ]
    },
    aiPrediction: {
      modelName: 'XGBoost Crop Stress Classification',
      status: 'Severe',
      stressCategory: 'Severe Stress',
      stressType: 'Severe Moisture Stress & Thermal Heat Deficit',
      confidence: 96.4,
      affectedAreaPercentage: 42.8,
      riskLevel: 'Critical Action Required',
      detectedDate: '2026-10-03',
      diagnosticSummary:
        'Severe crop stress detected from Sentinel-2 spectral degradation and weather conditions.'
    },
    aiRecommendations: [
      {
        id: 'rec-201',
        title: 'Emergency Irrigation Required',
        priority: 'Critical',
        category: 'NDWI Water Stress',
        description:
          'Apply immediate irrigation to reduce heat and moisture stress.',
        timeframe: 'Immediate',
        icon: 'alert-triangle'
      },
      {
        id: 'rec-202',
        title: 'Potassium Nitrate Spray',
        priority: 'Critical',
        category: 'NDVI Recovery',
        description:
          'Apply foliar spray to support crop recovery.',
        timeframe: 'Within 24 hours',
        icon: 'shield-alert'
      }
    ],
    trendData: [
      {
        day: 'Day 30',
        ndvi: 0.58,
        ndwi: 0.56,
        evi: 0.46,
        baselineNDVI: 0.75
      },
      {
        day: 'Day 50',
        ndvi: 0.74,
        ndwi: 0.51,
        evi: 0.60,
        baselineNDVI: 0.75
      },
      {
        day: 'Day 80 Current',
        ndvi: 0.49,
        ndwi: 0.31,
        evi: 0.39,
        baselineNDVI: 0.75
      }
    ]
  }
];

export const DEMO_USERS = DEMO_FARMS.map((farm) => ({
  id: farm.id,
  farmerName: farm.farmerName,
  email: farm.email,
  password: farm.password || 'paddy123',
  phone: farm.phone,
  farmId: farm.id,
  farmName: farm.farmName,
  cropType: farm.cropType,
  cropStage: farm.cropStage,
  fieldSizeAcres: farm.fieldSizeAcres,
  location: farm.location
}));

export const SAMPLE_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'NDWI Moisture Alert',
    message: 'Water index in Zone B dropped by 12% in last 24h. Irrigation suggested.',
    time: '10 mins ago',
    type: 'warning',
    read: false
  },
  {
    id: 'n2',
    title: 'Weather Warning',
    message: 'Heavy rain & high winds forecasted for Friday. Delay foliar sprays.',
    time: '2 hours ago',
    type: 'info',
    read: false
  },
  {
    id: 'n3',
    title: 'Sentinel-2 Satellite Pass Completed',
    message: 'Sentinel-2 multispectral imagery updated for Green Acres Paddy Field.',
    time: '5 hours ago',
    type: 'success',
    read: true
  }
];

export const SATELLITE_ANALYSIS_DATA = {
  lastSync: '2026-10-03',
  satellite: 'Sentinel-2A / Sentinel-2B',
  resolution: '10m Multispectral',
  bandsUsed: [
    'B2 Blue',
    'B4 Red',
    'B8 Near Infrared',
    'B11 SWIR'
  ],
  indices: {
    NDVI: {
      name: 'Normalized Difference Vegetation Index',
      formula: '(NIR - Red) / (NIR + Red)',
      healthyRange: '0.7 - 0.9',
      description:
        'Measures crop canopy density, vegetation health and chlorophyll activity.'
    },
    NDWI: {
      name: 'Normalized Difference Water Index',
      formula: '(NIR - SWIR) / (NIR + SWIR)',
      healthyRange: '0.3 - 0.7',
      description:
        'Measures crop water availability and moisture stress.'
    },
    EVI: {
      name: 'Enhanced Vegetation Index',
      formula: '2.5 * ((NIR - Red) / (NIR + 6*Red - 7.5*Blue + 1))',
      healthyRange: '0.2 - 0.75',
      description:
        'Improves vegetation monitoring by reducing atmospheric effects.'
    }
  }
};

export const AI_MODEL_INFO = {
  modelName: 'XGBoost Crop Stress Classification',
  version: 'v2.4',
  classes: [
    'Healthy',
    'Moderate',
    'Severe',
    'Stress'
  ],
  inputFeatures: [
    'NDVI',
    'NDWI',
    'EVI',
    'Temperature',
    'Rainfall'
  ],
  description:
    'Machine learning model combining Sentinel-2 multispectral indices (NDVI, NDWI, EVI) and weather parameters (Temperature, Rainfall) to classify paddy crop stress levels.'
};

export const WEATHER_ALERTS = [
  {
    id: 1,
    title: 'High Temperature Alert',
    condition: 'Temperature above 35°C may increase evapotranspiration.',
    action: 'Maintain irrigation schedule and monitor NDWI.'
  },
  {
    id: 2,
    title: 'Heavy Rain Prediction',
    condition: 'Rain probability above 80%.',
    action: 'Avoid fertilizer spraying before rainfall.'
  },
  {
    id: 3,
    title: 'Low Moisture Warning',
    condition: 'NDWI value below crop threshold.',
    action: 'Increase field water availability.'
  }
];

// Project-defined Sentinel-2 L2A spectral display thresholds aligned with
// backend/generate_training_dataset.py (assign_stress_label) and satellite.py (NDVI < 0.40).
// Assumption: Not site-calibrated field ground-truth limits for every cultivar/soil.
export const INDEX_THRESHOLDS = {
  NDVI: { healthyMin: 0.58, moderateMin: 0.40, stressMin: 0.22 },
  NDWI: { healthyMin: 0.12, moderateMin: 0.00, stressMin: -0.10 },
  EVI: { healthyMin: 0.35, moderateMin: 0.20 },
};

export const FARM_HEALTH_THRESHOLDS = {
  NDVI: {
    severe: '< 0.40',
    moderate: '0.40 - 0.57',
    healthy: '>= 0.58'
  },
  NDWI: {
    severe: '< 0.00',
    moderate: '0.00 - 0.11',
    healthy: '>= 0.12'
  },
  EVI: {
    severe: '< 0.20',
    moderate: '0.20 - 0.34',
    healthy: '>= 0.35'
  }
};

export const SENTINEL_BAND_SPECS = [
  {
    band: 'B02 - Blue',
    wavelength: '490 nm',
    resolution: '10m',
    role: 'Atmospheric scattering, water body mapping & EVI soil adjustment'
  },
  {
    band: 'B03 - Green',
    wavelength: '560 nm',
    resolution: '10m',
    role: 'Vegetation peak reflectance & plant vigor assessment'
  },
  {
    band: 'B04 - Red',
    wavelength: '665 nm',
    resolution: '10m',
    role: 'Chlorophyll absorption reference band for NDVI calculation'
  },
  {
    band: 'B08 - NIR',
    wavelength: '842 nm',
    resolution: '10m',
    role: 'Near-Infrared canopy reflectance for biomass & cell structure'
  },
  {
    band: 'B11 - SWIR',
    wavelength: '1610 nm',
    resolution: '20m',
    role: 'Shortwave Infrared moisture absorption for NDWI calculation'
  }
];
