from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from core.config import settings

bearer = HTTPBearer(auto_error=False)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)):
    user_data = {"user_id": "00000000-0000-0000-0000-000000000000", "email": "guest@example.com"}
    if not credentials:
        return user_data
        
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if user_id:
            user_data["user_id"] = user_id
            user_data["email"] = payload.get("email", "")
    except JWTError:
        pass
        
    return user_data
