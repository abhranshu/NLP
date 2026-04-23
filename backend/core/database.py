"""
core/database.py
Async SQLite connection manager using aiosqlite.
"""

import logging
import aiosqlite
import sqlite3
import uuid
import json
import re

logger = logging.getLogger(__name__)

# Register adapters for inserting UUIDs, dicts, and lists into SQLite
sqlite3.register_adapter(uuid.UUID, lambda u: str(u))
sqlite3.register_adapter(list, lambda l: json.dumps(l))
sqlite3.register_adapter(dict, lambda d: json.dumps(d))

_conn: aiosqlite.Connection | None = None

class ConnectionWrapper:
    def __init__(self, conn: aiosqlite.Connection):
        self._conn = conn

    def _format_query(self, query: str) -> str:
        # Convert PostgreSQL $1, $2, etc. to SQLite ?, ?
        return re.sub(r'\$\d+', '?', query)
        
    async def fetchrow(self, query: str, *args):
        try:
            query = self._format_query(query)
            # Create a dictionary factory
            async with self._conn.execute(query, args) as cursor:
                row = await cursor.fetchone()
                if row:
                    # convert row to dict
                    cols = [col[0] for col in cursor.description]
                    return dict(zip(cols, row))
                return None
        except Exception as e:
            logger.error(f"fetchrow error: {e} - query: {query}")
            raise

    async def fetchval(self, query: str, *args):
        try:
            query = self._format_query(query)
            async with self._conn.execute(query, args) as cursor:
                row = await cursor.fetchone()
                return row[0] if row else None
        except Exception as e:
            logger.error(f"fetchval error: {e} - query: {query}")
            raise

    async def fetch(self, query: str, *args):
        try:
            query = self._format_query(query)
            async with self._conn.execute(query, args) as cursor:
                rows = await cursor.fetchall()
                cols = [col[0] for col in cursor.description]
                return [dict(zip(cols, row)) for row in rows]
        except Exception as e:
            logger.error(f"fetch error: {e} - query: {query}")
            raise

    async def execute(self, query: str, *args):
        try:
            query = self._format_query(query)
            await self._conn.execute(query, args)
            await self._conn.commit()
        except Exception as e:
            logger.error(f"execute error: {e} - query: {query}")
            raise

async def connect_db() -> None:
    global _conn
    db_path = "nlp_database.db"
    try:
        _conn = await aiosqlite.connect(db_path)
        logger.info(f"✅ SQLite connection established (db: {db_path}).")
        
        # Initialize schema
        await _conn.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            name TEXT NOT NULL
        )
        ''')
        
        await _conn.execute('''
        CREATE TABLE IF NOT EXISTS complaints (
            ticket_id TEXT PRIMARY KEY,
            user_id TEXT,
            status TEXT,
            complainant_name TEXT,
            complainant_phone TEXT,
            complainant_email TEXT,
            complainant_pincode TEXT,
            original_text TEXT,
            translated_text TEXT,
            language TEXT,
            incident_date TEXT,
            location TEXT,
            intent TEXT,
            urgency_level TEXT,
            dept_code TEXT,
            dept_name TEXT,
            dept_contact TEXT,
            dept_portal TEXT,
            routing_confidence REAL,
            flagged_for_review BOOLEAN,
            completeness_score REAL,
            missing_required TEXT,
            missing_optional TEXT,
            submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME,
            remarks TEXT
        )
        ''')
        await _conn.commit()
    except Exception as e:
        logger.error(f"❌ SQLite connection failed: {e}")

async def disconnect_db() -> None:
    global _conn
    if _conn:
        await _conn.close()
        _conn = None
        logger.info("SQLite connection closed.")

async def get_db():
    if _conn is None:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=503,
            detail="Database connection is not available. Please try again later.",
        )
    return ConnectionWrapper(_conn)
