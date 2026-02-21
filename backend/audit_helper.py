from database import db
import uuid
from datetime import datetime, timezone


async def log_audit(user_id, user_name, action, entity_type, entity_id="", metadata=None):
    await db.audit_logs.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "user_name": user_name,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc).isoformat()
    })


async def log_session(user_id, user_name, user_agent=""):
    await db.user_sessions.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "user_name": user_name,
        "user_agent": user_agent,
        "login_at": datetime.now(timezone.utc).isoformat()
    })
