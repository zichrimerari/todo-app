import base64
import os
from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .database import initialize


@lru_cache
def clerk():
    key = os.getenv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "")
    if not key.startswith(("pk_test_", "pk_live_")):
        raise HTTPException(503, "Clerk is not configured")
    domain = base64.b64decode(key.split("_", 2)[2] + "==").decode().removesuffix("$")
    issuer = "https://" + domain
    return issuer, jwt.PyJWKClient(issuer + "/.well-known/jwks.json", timeout=5)


def owner(auth: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())]):
    issuer, keys = clerk()
    origin = os.getenv("APP_ORIGIN") or (
        "https://" + os.environ["VERCEL_PROJECT_PRODUCTION_URL"]
        if os.getenv("VERCEL")
        else "http://localhost:3000"
    )
    try:
        key = keys.get_signing_key_from_jwt(auth.credentials)
        claims = jwt.decode(
            auth.credentials,
            key.key,
            algorithms=["RS256"],
            issuer=issuer,
            options={"require": ["exp", "iat", "nbf", "sub", "sid", "azp"]},
        )
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Unable to check session")
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired session")
    if claims["azp"] != origin or claims.get("sts") == "pending":
        raise HTTPException(403, "Session not allowed")
    initialize()
    return claims["sub"]


User = Annotated[str, Depends(owner)]
