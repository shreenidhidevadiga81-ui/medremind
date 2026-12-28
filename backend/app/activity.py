from . import models


def log_activity(db, user, action, details):
    db.add(models.ActivityLog(user_id=user.id, action=action, details=details))