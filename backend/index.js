const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");

const cron=require("node-cron");
const updateBlueprints=
require("../updateBlueprints");

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: "scapp",
    host: "localhost",
    database: "starcitizen",
    password: "55425026",
    port: 5432,
});

app.get("/blueprints/search", async (req, res) => {

    const q = req.query.q || "";

const types =
req.query.types
? req.query.types.split(",")
: [];

const subtype =
req.query.subtype || "";

const userId =
req.query.userId || 1;



    try {

        const result = await pool.query(
    `
   SELECT DISTINCT ON (family)

guid,
tag,
product_name,
type,
subtype,
is_owned,
is_wishlist,
has_other_owner

FROM (

    SELECT

        b.guid,
        b.tag,
        b.product_name,
        b.type,
        b.subtype,

      CASE

WHEN b.type='ammo'
THEN b.guid::text

WHEN b.type='armour'
THEN regexp_replace(
    regexp_replace(
        b.product_name,
        '\s+(Shrike|Talon|".*?")',
        '',
        'ig'
    ),
    '\s+',
    ' ',
    'g'
)

WHEN b.type='weapons'
THEN trim(
    regexp_replace(
        regexp_replace(
            b.product_name,
            '\s*".*?"\s*',
            ' ',
            'g'
        ),
        '\s+',
        ' ',
        'g'
    )
)

ELSE b.product_name

END AS family,

        EXISTS (
            SELECT 1
            FROM blueprint_ownership o
            WHERE
                o.user_id = $4
            AND
                o.blueprint_guid = b.guid
        ) AS is_owned,

        EXISTS (
            SELECT 1
            FROM blueprint_wishlist w
            WHERE
                w.user_id = $4
            AND
                w.blueprint_guid = b.guid
        ) AS is_wishlist
        
        ,

EXISTS (

SELECT 1

FROM blueprint_ownership o

WHERE

o.blueprint_guid=b.guid

AND

o.user_id<>$4

)

AS has_other_owner

    FROM blueprints b

    WHERE b.product_name ILIKE $1

AND NOT(
    b.type='ammo'
    AND array_length($2::text[],1) IS NULL
)

AND (
    array_length($2::text[],1) IS NULL
    OR
    b.type = ANY($2)
)

AND (
    $3=''
    OR
    b.subtype=$3
)

) grouped

ORDER BY
    family,

CASE

    -- расходники всегда вниз
    WHEN type='ammo'
      OR product_name ILIKE '%Magazine%'
      OR product_name ILIKE '%Battery%'
      OR product_name ILIKE '%Cap%'
    THEN 3

    -- варианты/скины ниже стандарта
    WHEN product_name LIKE '%"%"'
    THEN 1

    ELSE 0

END,

length(product_name),

product_name

LIMIT 50
    `,
   [
`%${q}%`,
types.length
? types
: null,
subtype,
userId
]
);

        res.json(result.rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "database error"
        });
    }
});

app.get("/blueprints/owned/:userId", async (req,res)=>{

    const result = await pool.query(`

        SELECT
            b.guid,
            b.product_name,
            b.type,
            b.subtype,
            true AS is_owned,
            EXISTS(
                SELECT 1
                FROM blueprint_wishlist w
                WHERE
                w.user_id=$1
                AND
                w.blueprint_guid=b.guid
            ) AS is_wishlist

        FROM blueprints b

        JOIN blueprint_ownership o
        ON b.guid=o.blueprint_guid

        WHERE o.user_id=$1

    `,[req.params.userId]);

    res.json(result.rows);

});


app.get("/blueprints/wishlist/:userId", async (req,res)=>{

    const result = await pool.query(`

        SELECT
            b.guid,
            b.product_name,
            b.type,
            b.subtype,
            EXISTS(
                SELECT 1
                FROM blueprint_ownership o
                WHERE
                o.user_id=$1
                AND
                o.blueprint_guid=b.guid
            ) AS is_owned,
            true AS is_wishlist

        FROM blueprints b

        JOIN blueprint_wishlist w
        ON b.guid=w.blueprint_guid

        WHERE w.user_id=$1

    `,[req.params.userId]);

    res.json(result.rows);

});

app.get("/blueprints/:guid", async (req, res) => {

    const guid = req.params.guid;
    
    console.log(
"REQUEST:",
guid
);
    
    try {

        const blueprintResult = await pool.query(
            `
            SELECT
                guid,
                product_name,
                type,
                subtype,
                craft_time_seconds
            FROM blueprints
            WHERE guid = $1
            `,
            [guid]
        );

        if (blueprintResult.rows.length === 0) {

            return res.status(404).json({
                error: "blueprint not found"
            });
        }

     let ingredientsResult =
await pool.query(
`
SELECT
slot_name,
COALESCE(
resource_name,
slot_name
) AS resource_name,
quantity,
min_quality
FROM blueprint_ingredients
WHERE blueprint_guid=$1
`,
[guid]
);

if(
ingredientsResult.rows.length===0
){

console.log(
"EMPTY INGREDIENTS"
);


const parentName=
await pool.query(
`

SELECT
product_name

FROM blueprints

WHERE guid=$1

`,
[guid]
);

const parent=
await pool.query(
`

SELECT
guid,
product_name

FROM blueprints

WHERE

$1 LIKE product_name || '%'

AND guid<>$2

ORDER BY
length(product_name) DESC

LIMIT 1

`,
[
parentName.rows[0].product_name,
guid
]
);

console.log(
"parent:",
parent.rows
);

if(
parent.rows.length>0
){

ingredientsResult=
await pool.query(
`

SELECT
slot_name,
COALESCE(
resource_name,
slot_name
) AS resource_name,
quantity,
min_quality

FROM blueprint_ingredients

WHERE blueprint_guid=$1

`,
[
parent.rows[0].guid
]
);

console.log(
"loaded:",
ingredientsResult.rows
);

}

}



        const ownersResult = await pool.query(
            `
            SELECT
                users.id,
                users.username
            FROM blueprint_ownership
            JOIN users
            ON users.id = blueprint_ownership.user_id
            WHERE blueprint_guid = $1
            `,
            [guid]
        );

        const wishlistResult = await pool.query(
            `
            SELECT
                users.id,
                users.username
            FROM blueprint_wishlist
            JOIN users
            ON users.id = blueprint_wishlist.user_id
            WHERE blueprint_guid = $1
            `,
            [guid]
        );

        res.json({
            blueprint: blueprintResult.rows[0],
            ingredients: ingredientsResult.rows,
            owners: ownersResult.rows,
            wishlist: wishlistResult.rows
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "database error"
        });
    }
});

app.get(
"/blueprints/:guid/variants",
async (req,res)=>{

    try{

        const guid =
            req.params.guid;

        const variants =
    await pool.query(
        `
        SELECT
            guid,
            product_name,
            tag

        FROM blueprints

        WHERE

        split_part(tag,'_',1)
        || '_' ||
        split_part(tag,'_',2)
        || '_' ||
        split_part(tag,'_',3)
        || '_' ||
        split_part(tag,'_',4)
        || '_' ||
        split_part(tag,'_',5)

        =

        (

            SELECT

            split_part(tag,'_',1)
            || '_' ||
            split_part(tag,'_',2)
            || '_' ||
            split_part(tag,'_',3)
            || '_' ||
            split_part(tag,'_',4)
            || '_' ||
            split_part(tag,'_',5)

            FROM blueprints
            WHERE guid=$1

        )

        AND tag NOT LIKE '%_mag%'

        ORDER BY

        CASE
            WHEN product_name LIKE '%"%'
            THEN 1
            ELSE 0
        END,

        tag
        `,
        [guid]
    );

        res.json(
            variants.rows
        );

    }catch(err){

        console.log(err);

        res
        .status(500)
        .json({
            error:"load failed"
        });

    }

});

app.post("/user/sync", async(req,res)=>{

const {
id,
username,
first_name
}=req.body;

try{

await pool.query(
`
INSERT INTO users(
id,
username
)
VALUES(
$1,
$2
)
ON CONFLICT(id)
DO NOTHING
`,
[
id,
username || first_name
]
);

res.json({
ok:true
});

}catch(err){

console.log(err);

res.status(500).json({
error:"sync failed"
});

}

});

app.post("/ownership/toggle", async (req, res) => {

    const { user_id, blueprint_guid } = req.body;

    try {

        const existing = await pool.query(
            `
            SELECT *
            FROM blueprint_ownership
            WHERE user_id = $1
            AND blueprint_guid = $2
            `,
            [user_id, blueprint_guid]
        );

        if (existing.rows.length > 0) {

            await pool.query(
                `
                DELETE FROM blueprint_ownership
                WHERE user_id = $1
                AND blueprint_guid = $2
                `,
                [user_id, blueprint_guid]
            );

            return res.json({
                owned: false
            });
        }

        await pool.query(
            `
            INSERT INTO blueprint_ownership (
                user_id,
                blueprint_guid
            )
            VALUES ($1, $2)
            `,
            [user_id, blueprint_guid]
        );

        res.json({
            owned: true
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "database error"
        });
    }
});

app.post("/wishlist/toggle", async (req, res) => {

    const { user_id, blueprint_guid } = req.body;

    try {

        const existing = await pool.query(
            `
            SELECT *
            FROM blueprint_wishlist
            WHERE user_id = $1
            AND blueprint_guid = $2
            `,
            [user_id, blueprint_guid]
        );

        if (existing.rows.length > 0) {

            await pool.query(
                `
                DELETE FROM blueprint_wishlist
                WHERE user_id = $1
                AND blueprint_guid = $2
                `,
                [user_id, blueprint_guid]
            );

            return res.json({
                wished: false
            });
        }

        await pool.query(
            `
            INSERT INTO blueprint_wishlist (
                user_id,
                blueprint_guid
            )
            VALUES ($1, $2)
            `,
            [user_id, blueprint_guid]
        );

        res.json({
            wished: true
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "database error"
        });
    }
});

app.get("/blueprints/:guid/state/:user_id", async (req, res) => {

    const guid = req.params.guid;
    const userId = req.params.user_id;

    try {

        const ownershipResult = await pool.query(
            `
            SELECT *
            FROM blueprint_ownership
            WHERE blueprint_guid = $1
            AND user_id = $2
            `,
            [guid, userId]
        );

        const wishlistResult = await pool.query(
            `
            SELECT *
            FROM blueprint_wishlist
            WHERE blueprint_guid = $1
            AND user_id = $2
            `,
            [guid, userId]
        );

        res.json({
            owned: ownershipResult.rows.length > 0,
            wished: wishlistResult.rows.length > 0
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "database error"
        });
    }
});

app.get(
"/materials/status/:userId",
async(req,res)=>{

try{

const userId=
req.params.userId;

const result=
await pool.query(
`

SELECT

b.guid,

CASE

WHEN NOT EXISTS(

SELECT 1

FROM blueprint_ingredients i

WHERE
i.blueprint_guid=b.guid

AND

ROUND(

COALESCE(

(
SELECT
p.current_amount

FROM blueprint_material_progress p

WHERE

p.user_id=$1
AND
p.blueprint_guid=b.guid
AND
p.resource_name=i.resource_name

LIMIT 1
),

0

)::numeric

,2)

<

ROUND(
i.quantity::numeric
,2
)

)

THEN 'ready'

WHEN EXISTS(

SELECT 1

FROM blueprint_material_progress p

WHERE

p.user_id=$1

AND
p.blueprint_guid=
b.guid

AND
p.current_amount>0

)

THEN 'partial'

ELSE 'empty'

END AS state

FROM blueprints b

`
,
[userId]
);

res.json(
result.rows
);

}catch(err){

console.log(err);

res
.status(500)
.json({
error:
"status failed"
});

}

}
);

app.post("/materials/progress", async (req, res) => {

    const {
        user_id,
        blueprint_guid,
        resource_name,
        delta
    } = req.body;

    try {

        const existing = await pool.query(
            `
            SELECT quantity
            FROM user_blueprint_materials
            WHERE user_id = $1
            AND blueprint_guid = $2
            AND resource_name = $3
            `,
            [
                user_id,
                blueprint_guid,
                resource_name
            ]
        );

        if (existing.rows.length === 0) {

            await pool.query(
                `
                INSERT INTO user_blueprint_materials (
                    user_id,
                    blueprint_guid,
                    resource_name,
                    quantity
                )
                VALUES ($1, $2, $3, $4)
                `,
                [
                    user_id,
                    blueprint_guid,
                    resource_name,
                    Math.max(delta, 0)
                ]
            );

        } else {

            const current = Number(
                existing.rows[0].quantity
            );

            const next = Math.max(
                current + delta,
                0
            );

            await pool.query(
                `
                UPDATE user_blueprint_materials
                SET quantity = $1
                WHERE user_id = $2
                AND blueprint_guid = $3
                AND resource_name = $4
                `,
                [
                    next,
                    user_id,
                    blueprint_guid,
                    resource_name
                ]
            );
        }

        res.json({
            success: true
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "database error"
        });
    }
});

app.get(
    "/materials/:userId/:guid",
    async (req, res) => {

        try {

            const { userId, guid } =
                req.params;

            const result =
                await pool.query(

                    `
                    SELECT
                        resource_name,
                        current_amount
                    FROM
                        blueprint_material_progress
                    WHERE
                        user_id=$1
                    AND
                        blueprint_guid=$2
                    `,

                    [
                        userId,
                        guid
                    ]
                );

            res.json(
                result.rows
            );

        } catch(err) {

            console.log(err);

            res
                .status(500)
                .json({
                    error:
                        "load failed"
                });
        }
    }
);

app.post(
    "/materials/update",
    async (req, res) => {

        try {

            const {
                user_id,
                blueprint_guid,
                resource_name,
                current_amount
            } = req.body;
            
            if(
current_amount<=0
){

await pool.query(

`

DELETE FROM
blueprint_material_progress

WHERE

user_id=$1
AND blueprint_guid=$2
AND resource_name=$3

`,
[
user_id,
blueprint_guid,
resource_name
]

);

return res.json({
success:true
});

}

            await pool.query(

                `
                INSERT INTO
                blueprint_material_progress
                (
                    user_id,
                    blueprint_guid,
                    resource_name,
                    current_amount
                )
                VALUES
                (
                    $1,$2,$3,$4
                )

                ON CONFLICT
                (
                    user_id,
                    blueprint_guid,
                    resource_name
                )

                DO UPDATE SET

                current_amount=
                EXCLUDED.current_amount
                `,

                [
                    user_id,
                    blueprint_guid,
                    resource_name,
                    current_amount
                ]
            );

            res.json({
                success:true
            });

        } catch(err) {

            console.log(err);

            res
                .status(500)
                .json({
                    error:
                        "save failed"
                });
        }
    }
);

updateBlueprints();

cron.schedule(

"0 4 * * *",

()=>{

console.log(
"checking updates..."
);

updateBlueprints();

}

);

app.get(
"/craft-plan/:userId",

async(req,res)=>{

try{

const result=
await pool.query(

`
SELECT
blueprint_guid,
quantity
FROM craft_plan
WHERE user_id=$1
`,

[
req.params.userId
]

);

res.json(
result.rows
);

}
catch(err){

console.log(err);

res.status(500)
.json({
error:"server error"
});

}

}
);



app.get(
"/crafted/:userId",
async(req,res)=>{

try{

const result=
await pool.query(

`
SELECT blueprint_guid
FROM crafted_blueprints
WHERE user_id=$1
`,

[
req.params.userId
]

);

res.json(
result.rows
);

}catch(err){

console.error(err);

res.status(500).json({
error:"crafted load failed"
});

}

});

app.post(
"/craft-plan/quantity",

async(req,res)=>{

console.log(
"SAVE QUANTITY",
req.body
);

try{

const {
user_id,
blueprint_guid,
quantity
}=req.body;

if(quantity<=0){

await pool.query(
`
DELETE FROM craft_plan

WHERE
user_id=$1
AND blueprint_guid=$2
`,
[
user_id,
blueprint_guid
]
);

return res.json({
success:true
});

}

await pool.query(

`
INSERT INTO craft_plan
(
user_id,
blueprint_guid,
quantity
)

VALUES
(
$1,$2,$3
)

ON CONFLICT
(
user_id,
blueprint_guid
)

DO UPDATE SET

quantity=
EXCLUDED.quantity
`,

[
user_id,
blueprint_guid,
quantity
]

);

res.json({
success:true
});

}catch(err){

console.log(err);

res.status(500).json({
error:"save quantity failed"
});

}

}
);

app.post(
"/craft-plan",

async(req,res)=>{

try{

const {
user_id,
blueprint_guid
}=req.body;

await pool.query(

`
INSERT INTO
craft_plan
(
user_id,
blueprint_guid
)

VALUES
(
$1,$2
)

ON CONFLICT
(user_id,blueprint_guid)

DO NOTHING
`,

[
user_id,
blueprint_guid
]

);

res.json({
success:true
});

}
catch(err){

console.log(err);

res.status(500)
.json({
error:"server error"
});

}

}
);

app.post(
"/craft-blueprint",
async(req,res)=>{

try{

const {

user_id,
blueprint_guid

}=req.body;

const ingredients =
await pool.query(

`
SELECT
resource_name,
quantity

FROM blueprint_ingredients

WHERE blueprint_guid=$1
`,

[
blueprint_guid
]

);



const warehouse =
await pool.query(

`
SELECT
material_name,
quantity

FROM warehouse_materials

WHERE user_id=$1
`,

[
user_id
]

);



const warehouseMap={};

warehouse.rows.forEach(item=>{

warehouseMap[
item.material_name
]=
Number(item.quantity);

});



for(
const ingredient
of ingredients.rows
){

const owned=

warehouseMap[
ingredient.resource_name
] || 0;

const required=
Number(
ingredient.quantity
);

if(
owned<required
){

return res
.status(400)
.json({
error:
"not enough materials"
});

}

}


for(
const ingredient
of ingredients.rows
){

const owned=

warehouseMap[
ingredient.resource_name
] || 0;

const required=
Number(
ingredient.quantity
);

const next=
owned-required;

await pool.query(

`
UPDATE warehouse_materials

SET quantity=$1

WHERE user_id=$2
AND material_name=$3
`,

[
next,
user_id,
ingredient.resource_name
]

);

}

await pool.query(

`
INSERT INTO crafted_blueprints
(
user_id,
blueprint_guid
)

VALUES
($1,$2)

ON CONFLICT DO NOTHING
`,

[
user_id,
blueprint_guid
]

);


res.json({
success:true
});

}catch(err){

console.error(err);

res.status(500).json({
error:"craft failed"
});

}

});

app.delete(
"/craft-plan",

async(req,res)=>{

try{

const {
user_id,
blueprint_guid
}=req.body;

await pool.query(

`
DELETE FROM
craft_plan
WHERE
user_id=$1
AND
blueprint_guid=$2
`,

[
user_id,
blueprint_guid
]

);

res.json({
success:true
});

}
catch(err){

console.log(err);

res.status(500)
.json({
error:"server error"
});

}

}
);

app.get(
"/warehouse/:userId",

async(req,res)=>{

try{

const result=
await pool.query(

`
SELECT
material_name,
quantity

FROM warehouse_materials

WHERE user_id=$1

ORDER BY material_name
`,
[
req.params.userId
]

);

res.json(
result.rows
);

}catch(err){

console.log(err);

res.status(500)
.json({
error:"warehouse load failed"
});

}

}
);


app.post(
"/warehouse/update",

async(req,res)=>{

try{

const{

user_id,
material_name,
quantity

}=req.body;

await pool.query(

`
INSERT INTO
warehouse_materials
(
user_id,
material_name,
quantity
)

VALUES(
$1,$2,$3
)

ON CONFLICT
(
user_id,
material_name
)

DO UPDATE SET

quantity=
EXCLUDED.quantity
`,

[
user_id,
material_name,
quantity
]

);

res.json({
success:true
});

}catch(err){

console.log(err);

res.status(500)
.json({
error:"warehouse save failed"
});

}

}
);

app.get(
"/materials/all",

async(req,res)=>{

try{

const result=
await pool.query(

`
SELECT DISTINCT

resource_name

FROM
blueprint_ingredients

WHERE
resource_name IS NOT NULL

ORDER BY
resource_name
`

);

res.json(
result.rows
);

}catch(err){

console.log(err);

res.status(500)
.json({
error:
"materials load failed"
});

}

}
);

app.listen(3000, () => {
    console.log("API RUNNING ON PORT 3000");
});