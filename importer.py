import json
import psycopg2

conn = psycopg2.connect(
    host="localhost",
    database="starcitizen",
    user="scapp",
    password="55425026"
)

cur = conn.cursor()

with open("/opt/sc-platform/data/blueprints.json", "r", encoding="utf-8") as f:
    data = json.load(f)

if isinstance(data, dict):
    data = [data]

for blueprint in data:
    cur.execute(
        """
        INSERT INTO raw_blueprints (payload)
        VALUES (%s)
        """,
        [json.dumps(blueprint)]
    )

conn.commit()

cur.close()
conn.close()

print("IMPORT DONE")
