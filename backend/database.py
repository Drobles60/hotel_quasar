from motor.motor_asyncio import AsyncIOMotorClient
import os

client = AsyncIOMotorClient(
    os.environ.get('MONGO_URL', 'mongodb://localhost:27017'),
    serverSelectionTimeoutMS=2000
)
db = client[os.environ.get('DB_NAME', 'hotel_chamba')]
