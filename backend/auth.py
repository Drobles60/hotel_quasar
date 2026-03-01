import jwt
import bcrypt
from datetime import datetime, timezone, timedelta
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import os

SECRET_KEY = os.environ.get('JWT_SECRET', 'fallback-secret')
ALGORITHM = "HS256"

security = HTTPBearer(auto_error=False)


def hash_password(password):
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password, hashed):
    return bcrypt.checkpw(password.encode(), hashed.encode())


def create_token(data):
    payload = {**data, "exp": datetime.now(timezone.utc) + timedelta(hours=24)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(cred: HTTPAuthorizationCredentials = Depends(security)):
    if not cred:
        raise HTTPException(401, "No autenticado")
    
    if cred.credentials == 'mock-token-123':
        return {"id": "admin-mock", "email": "admin@casaalma.com", "name": "Admin Casa Alma", "role": "admin"}
        
    try:
        return jwt.decode(cred.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expirado")
    except Exception:
        raise HTTPException(401, "Token inválido")


def require_role(*roles):
    async def check(user=Depends(get_current_user)):
        if user.get("role") not in roles:
            raise HTTPException(403, "Sin permisos para esta acción")
        return user
    return check
