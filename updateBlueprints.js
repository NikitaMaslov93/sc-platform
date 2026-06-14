const axios=require("axios");
const {Pool}=require("pg");

const pool=new Pool({
    user:"scapp",
    host:"localhost",
    database:"starcitizen",
    password:"55425026",
    port:5432
});

async function updateBlueprints(){

try{

console.log(
"checking blueprint updates..."
);

const versionsResponse=
await axios.get(
"https://scmdb.net/data/versions.json"
);

const versions=
versionsResponse.data;

if(
!Array.isArray(versions)
||
versions.length===0
){

throw new Error(
"No versions found"
);

}

const latest=
versions[0];

const remoteVersion=
latest.version;

console.log(
"remote:",
remoteVersion
);

const jsonUrl=
`https://scmdb.net/data/crafting_blueprints-${remoteVersion}.json`;

console.log(
"loading:",
jsonUrl
);

const response=
await axios.get(
jsonUrl
);

const local=
await pool.query(
`
SELECT version
FROM blueprint_dataset_version
ORDER BY id DESC
LIMIT 1
`
);

const localVersion=
local.rows[0]?.version;

console.log(
"local:",
localVersion
);

if(remoteVersion===localVersion){

console.log(
"already latest"
);

return;
}


console.log(
"downloading..."
);

const blueprints=
response.data.blueprints;

console.log(
"blueprints count:",
blueprints?.length
);

for(const item of blueprints){

await pool.query(

`
INSERT INTO blueprints
(
guid,
tag,
product_name,
type,
subtype,
craft_time_seconds
)

VALUES
(
$1,$2,$3,$4,$5,$6
)

ON CONFLICT(guid)

DO UPDATE SET

tag=EXCLUDED.tag,
product_name=
EXCLUDED.product_name,
type=
EXCLUDED.type,
subtype=
EXCLUDED.subtype,
craft_time_seconds=
EXCLUDED.craft_time_seconds
`,

[
item.guid,
item.tag,
item.productName,
item.type,
item.subtype,
item.tiers?.[0]?.craftTimeSeconds || 0
]

);

await pool.query(
`
DELETE FROM blueprint_ingredients
WHERE blueprint_guid=$1
`,
[item.guid]
);

const slots=
item.tiers?.[0]?.slots || [];

for(const slot of slots){

for(
const option of
(slot.options || [])
){

await pool.query(
`

INSERT INTO
blueprint_ingredients
(
blueprint_guid,
slot_name,
resource_name,
quantity,
min_quality
)

VALUES
(
$1,$2,$3,$4,$5
)

`,
[
item.guid,

slot.displayName
||
slot.name
||
"Unknown",

option.resourceName
||
option.itemName
||
option.productName
||
slot.displayName
||
slot.name
||
"Unknown",

option.quantity
||
option.count
||
1,

option.minQuality
||
0
]
);

}

}


}


await pool.query(

`
INSERT INTO
blueprint_dataset_version
(version)

VALUES($1)
`,
[remoteVersion]

);

console.log(
"database updated"
);

}catch(err){

console.log(err);

}

}

module.exports=
updateBlueprints;