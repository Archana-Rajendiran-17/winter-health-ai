import uuid
from datetime import datetime, timezone
from typing import List
import boto3
from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
from app.config import settings
from app.models import ReminderCreate, ReminderItem

# In-memory fallback store for local development without AWS credentials
_MEMORY_REMINDERS: List[ReminderItem] = [
    ReminderItem(
        id="demo-1",
        user_id="default-user",
        reminder_type="hydration",
        title="Morning Warm Water & Herbal Tea",
        time_of_day="08:00 AM",
        notes="250ml warm water to stay hydrated in dry winter air",
        created_at="2026-12-19T08:00:00Z",
        completed=False,
    ),
    ReminderItem(
        id="demo-2",
        user_id="default-user",
        reminder_type="medicine",
        title="Prescribed Daily Inhaler / Medication",
        time_of_day="09:00 AM",
        notes="Follow your clinician-prescribed instructions",
        created_at="2026-12-19T08:05:00Z",
        completed=False,
    ),
]

def _get_table():
    dynamodb = boto3.resource("dynamodb", region_name=settings.AWS_REGION)
    return dynamodb.Table(settings.DYNAMODB_TABLE_REMINDERS)

def list_reminders(user_id: str = "default-user") -> List[ReminderItem]:
    if not settings.USE_MOCK_AWS:
        try:
            table = _get_table()
            resp = table.query(
                KeyConditionExpression=boto3.dynamodb.conditions.Key("user_id").eq(user_id)
            )
            items = resp.get("Items", [])
            return [ReminderItem(**item) for item in items]
        except (BotoCoreError, ClientError, NoCredentialsError, Exception):
            pass
    return [r for r in _MEMORY_REMINDERS if r.user_id == user_id]

def create_reminder(payload: ReminderCreate) -> ReminderItem:
    item = ReminderItem(
        id=str(uuid.uuid4())[:8],
        created_at=datetime.now(timezone.utc).isoformat(),
        completed=False,
        **payload.model_dump(),
    )
    if not settings.USE_MOCK_AWS:
        try:
            table = _get_table()
            table.put_item(Item=item.model_dump())
            return item
        except (BotoCoreError, ClientError, NoCredentialsError, Exception):
            pass
    _MEMORY_REMINDERS.append(item)
    return item

def toggle_reminder(reminder_id: str, user_id: str = "default-user") -> ReminderItem | None:
    if not settings.USE_MOCK_AWS:
        try:
            table = _get_table()
            resp = table.get_item(Key={"user_id": user_id, "id": reminder_id})
            existing = resp.get("Item")
            if existing:
                new_val = not bool(existing.get("completed", False))
                table.update_item(
                    Key={"user_id": user_id, "id": reminder_id},
                    UpdateExpression="SET completed = :c",
                    ExpressionAttributeValues={":c": new_val},
                )
                existing["completed"] = new_val
                return ReminderItem(**existing)
        except (BotoCoreError, ClientError, NoCredentialsError, Exception):
            pass

    for r in _MEMORY_REMINDERS:
        if r.id == reminder_id and r.user_id == user_id:
            r.completed = not r.completed
            return r
    return None

def delete_reminder(reminder_id: str, user_id: str = "default-user") -> bool:
    if not settings.USE_MOCK_AWS:
        try:
            table = _get_table()
            table.delete_item(Key={"user_id": user_id, "id": reminder_id})
            return True
        except (BotoCoreError, ClientError, NoCredentialsError, Exception):
            pass

    global _MEMORY_REMINDERS
    before = len(_MEMORY_REMINDERS)
    _MEMORY_REMINDERS = [r for r in _MEMORY_REMINDERS if not (r.id == reminder_id and r.user_id == user_id)]
    return len(_MEMORY_REMINDERS) < before
