from .farm_routes import farm_bp
from .weather_routes import weather_bp
from .satellite_routes import satellite_bp
from .predict_routes import predict_bp
from .auth_routes import auth_bp

__all__ = ["farm_bp", "weather_bp", "satellite_bp", "predict_bp", "auth_bp"]
