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

blueprints = data["blueprints"]

for bp in blueprints:

    guid = bp.get("guid")
    tag = bp.get("tag")
    product_name = bp.get("productName")
    bp_type = bp.get("type")
    subtype = bp.get("subtype")

    craft_time_seconds = None

    if bp.get("tiers"):
        first_tier = bp["tiers"][0]
        craft_time_seconds = first_tier.get("craftTimeSeconds")

    cur.execute(
        """
        INSERT INTO blueprints (
            guid,
            tag,
            product_name,
            type,
            subtype,
            craft_time_seconds,
            payload
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (guid) DO NOTHING
        """,
        (
            guid,
            tag,
            product_name,
            bp_type,
            subtype,
            craft_time_seconds,
            json.dumps(bp)
        )
    )

    for tier in bp.get("tiers", []):

        for slot in tier.get("slots", []):

            slot_name = slot.get("name")

            for option in slot.get("options", []):

                resource_name = option.get("resourceName")
                quantity = option.get("quantity")
                min_quality = option.get("minQuality")

                cur.execute(
                    """
                    INSERT INTO blueprint_ingredients (
                        blueprint_guid,
                        slot_name,
                        resource_name,
                        quantity,
                        min_quality
                    )
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (
                        guid,
                        slot_name,
                        resource_name,
                        quantity,
                        min_quality
                    )
                )

conn.commit()

cur.close()
conn.close()

print("NORMALIZATION DONE")
