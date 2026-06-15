import { useState,useEffect } from "react";

function App() {

const [query,setQuery]=useState("");

const [results,setResults]=useState([]);
const [
allBlueprints,
setAllBlueprints
]
=
useState([]);

const [datasetVersion,setDatasetVersion] =
useState("");


const [
showCraftDialog,
setShowCraftDialog
] = useState(false);

const [
selectedCraftItems,
setSelectedCraftItems
] = useState({});

const [
hoveredFilter,
setHoveredFilter
] = useState(null);

const [
warehouseSearch,
setWarehouseSearch
]
=
useState("");

const [
warehouseFilter,
setWarehouseFilter
]
=
useState("all");

const [
craftPlanMaterialFilter,
setCraftPlanMaterialFilter
]
=
useState("all");

const [
craftPlanMaterialSort,
setCraftPlanMaterialSort
]
=
useState("alphabetical");

const [
ingredientSearch,
setIngredientSearch
]
=
useState("");


const API="/api";

const tg = window.Telegram?.WebApp;

tg?.ready();

const userId =
tg?.initDataUnsafe?.user?.id || 1;

const username =
tg?.initDataUnsafe?.user?.username || "no-user";

const firstName =
tg?.initDataUnsafe?.user?.first_name || "unknown";

useEffect(()=>{


fetch(
`${API}/user/sync`,
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
id:userId,
username,
first_name:firstName
})
}
);

},[]);

useEffect(()=>{

fetch(
`${API}/dataset/version`
)
.then(r=>r.json())
.then(data=>
setDatasetVersion(
data.version
)
);

},[]);




const [selectedBlueprint,setSelectedBlueprint]=useState(null);
const [variants,setVariants]=useState([]);


const [showAllOwners,setShowAllOwners]=
useState(false);

const [showAllWishlist,setShowAllWishlist]=
useState(false);

const [materialProgress,setMaterialProgress]=
useState({});

const [blueprintStatus,setBlueprintStatus]=
useState({});


const [selectedSubfilter,setSelectedSubfilter]=useState("");
const [selectedModuleType,setSelectedModuleType]=useState("");
const [selectedModuleSize,setSelectedModuleSize]=useState("");

const [
craftPlanMode,
setCraftPlanMode
]=useState(false);

const [
warehouseMode,
setWarehouseMode
]
=
useState(false);

const [
detailsMode,
setDetailsMode
]
=
useState(true);

const [
warehouseBlueprints,
setWarehouseBlueprints
]
=
useState({});

const [
warehouse,
setWarehouse
]
=
useState([]);

const [
productionPlan,
setProductionPlan
]
=
useState({});

const [
allMaterials,
setAllMaterials
]
=
useState([]);

const [
showSelectedOnly,
setShowSelectedOnly
]
=
useState(false);

const [
craftPlanData,
setCraftPlanData
]
=
useState([]);

const [selectedFilter,setSelectedFilter]=useState(
localStorage.getItem("selectedFilter") || "All"
);

useEffect(()=>{

fetch(
`${API}/materials/all`
)

.then(
r=>r.json()
)

.then(data=>{

setAllMaterials(
data
);

});

},[]);

useEffect(()=>{

fetch(`${API}/craft-plan/${userId}`)

.then(r=>r.json())

.then(data=>{



const plan = {};

data.forEach(x=>{

  plan[
    x.blueprint_guid
  ] = x.quantity;

});

setProductionPlan(plan);

console.log(
  "LOADED PRODUCTION PLAN",
  plan
);

});

},[]);


useEffect(()=>{

fetch(
`${API}/warehouse/${userId}`
)

.then(
r=>r.json()
)

.then(data=>{

setWarehouse(

Array.isArray(data)
? data
: []

);

});

},[]);


useEffect(()=>{

async function loadPlanData(){

const planGuids =
Object.keys(productionPlan);

if(planGuids.length===0)
{

setCraftPlanData([]);


return;

}

const fullData=

await Promise.all(

planGuids.map(

guid=>

fetch(`${API}/blueprints/${guid}`)

.then(
r=>r.json()
)

)

);

setCraftPlanData(
fullData
);

const bpMap = {};

fullData.forEach(bp=>{

bpMap[
bp.blueprint.guid
] = bp;

});

setWarehouseBlueprints(
prev=>({
...prev,
...bpMap
})
);

console.log(
"CRAFTPAN LOADED",
fullData.length
);

}

loadPlanData();

},[productionPlan]);

useEffect(()=>{
localStorage.setItem(
"selectedFilter",
selectedFilter
);
},[selectedFilter]);

useEffect(()=>{

searchBlueprints(
"",
selectedFilter
);

},[]);


useEffect(()=>{

async function loadStatuses(){

const res=
await fetch(`${API}/materials/status/${userId}`);

const data=
await res.json();

const map={};

data.forEach(
x=>{

map[
x.guid
]=
x.state;

}
);

setBlueprintStatus(
map
);

console.log(
"statuses:",
map
);

}

loadStatuses();

},[]);

useEffect(()=>{

if(selectedFilter==="ShipModules"){

fetch(
`${API}/blueprints/search?q=${query}&types=${selectedModuleType}&subtype=${selectedModuleSize}&userId=${userId}`
)

.then(r=>r.json())

.then(data=>{

setAllBlueprints(data);

setResults(data);


});

}

},[
selectedModuleType,
selectedModuleSize
]);

const FILTER_STRUCTURE={

    All:null,

    Armor:[
        "combat",
        "undersuit",
        "medic",
        "engineer"
    ],

    Weapons:null,

    Attachments:null,

    Ammo:null,

    ShipModules:{

        modules:[
            "cooler",
            "powerplant",
            "quantumdrive",
            "radar",
            "shield"
        ],

        sizes:[
            "size0",
            "size1",
            "size2",
            "size3",
            "size4"
        ]

    }

};



async function searchBlueprints(
value,
filter=selectedFilter,
subfilter=selectedSubfilter
){

setQuery(value);

let types=[];

if(filter==="Armor"){
types=["armour"];
}

else if(filter==="Weapons"){
types=["weapons"];
}

else if(filter==="Attachments"){
types=[
"mininglaser",
"salvage",
"refuelling",
"tractorbeam"
];
}

else if(filter==="Ammo"){
types=["ammo"];
}

else if(filter==="ShipModules"){

if(selectedModuleType){

types=[
selectedModuleType
];

}

}

const response=
await fetch(

`${API}/blueprints/search?q=${value}&types=${
types.join(",")
}&subtype=${
subfilter ||
selectedModuleSize
}&userId=${userId}`

);

const data=
await response.json();

setResults(data);

setAllBlueprints(data);

}

async function loadBlueprint(guid){

const res=
await fetch(`${API}/blueprints/${guid}`);

const data=
await res.json();

setSelectedBlueprint(
data
);

const variantsRes=
await fetch(
`${API}/blueprints/${guid}/variants`
);

setVariants(
await variantsRes.json()
);

const progressRes=
await fetch(`${API}/materials/${userId}/${guid}`);

const progress=
await progressRes.json();

console.log(
"progress:",
guid,
progress
);

const map={};

progress.forEach(
m=>{

map[
m.resource_name
]=
parseFloat(
m.current_amount
);

}
);

setMaterialProgress(
map
);

const ready=

data.ingredients?.every(
i=>{

const current=
parseFloat(
map[
i.resource_name
] || 0
);

return current>=
parseFloat(
i.quantity
);

}
);

const partial=

!ready &&

data.ingredients?.some(
i=>
parseFloat(
map[
i.resource_name
] || 0
)>0
);

setBlueprintStatus({

...blueprintStatus,

[guid]:

ready
?
"ready"
:
partial
?
"partial"
:
"empty"

});

}

async function loadWarehouseBlueprints(){

try{

console.log(
"ALL BLUEPRINTS",
allBlueprints.length
);

console.log(
"RESULTS",
results.length
);

const loaded =
await Promise.all(

(
allBlueprints?.length > 0
? allBlueprints
: results
).map(
async bp => {

const res =
await fetch(
`${API}/blueprints/${bp.guid}`
);

const data =
await res.json();

return [
bp.guid,
data
];

}
)

);

const map = {};

loaded.forEach(
([guid,data])=>{

map[guid]=data;

}
);

setWarehouseBlueprints(map);

}catch(err){

console.error(err);

}

}

const mergedIngredients =

selectedBlueprint?.ingredients

?

Object.values(

selectedBlueprint
.ingredients
.reduce(

(acc,i)=>{

const key=
i.resource_name;

if(
!acc[key]
){

acc[key]={
...i,
quantity:
parseFloat(
i.quantity
)
};

}
else{

acc[key]
.quantity +=
parseFloat(
i.quantity
);

}

return acc;

},

{}

)

)

:

[];

const craftMaterials={};

console.log(
"productionPlan",
productionPlan
);

const warehouseMap={};

(
Array.isArray(warehouse)
? warehouse
: []
)

.forEach(item=>{

warehouseMap[
item.material_name
]=
Number(item.quantity || 0);

});

craftPlanData
.forEach(bp=>{

console.log(
"BLUEPRINT",
bp
);

const plannedQty =
Number(
productionPlan[
bp.blueprint.guid
] || 1
);

console.log(
"BLUEPRINT",
JSON.stringify(bp,null,2)
);

(bp.ingredients||[])
.forEach(i=>{

const name =
i.resource_name;

craftMaterials[name] =

(
craftMaterials[name]
||
0
)

+

(
parseFloat(
i.quantity || 0
)

*

plannedQty

);

});

});

const visibleResults=

warehouseMode
?

results

:

showSelectedOnly
?
craftPlanData.map(
bp=>bp.blueprint
)

:

craftPlanMode
?
(
allBlueprints?.length>0
?
allBlueprints
:
results
)

:
results;

async function toggleOwnership(guid){


await fetch(
`${API}/ownership/toggle`,
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
user_id:userId,
blueprint_guid:guid
})
}
);

await loadBlueprint(guid);
await searchBlueprints(
query,
selectedFilter
);

}

async function toggleWishlist(guid){

await fetch(
`${API}/wishlist/toggle`,
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
user_id:userId,
blueprint_guid:guid
})
}
);

await loadBlueprint(guid);
await searchBlueprints(
query,
selectedFilter
);

}

function getBlueprintCraftable(
guid
){

const virtual =
getSelectedVirtualWarehouse();

return !Object.values(
virtual
).some(
qty => qty < 0
);

}

function openCraftDialog(){

const selected = {};

craftPlanData.forEach(bp=>{

const qty =
productionPlan[
bp.blueprint.guid
] || 0;

if(qty <= 0){
return;
}

selected[
bp.blueprint.guid
] = true;

});

setSelectedCraftItems(
selected
);

setShowCraftDialog(true);

}

function toggleCraftSelection(guid){

setSelectedCraftItems(
prev=>({

...prev,

[guid]:
!prev[guid]

})
);

}

function increaseProduction(
guid,
max
){

setProductionPlan(prev=>{

const current =
prev[guid] || 0;

if(current >= max){
return prev;
}
const newQty =
current + 1;

console.log(
"PLUS CLICK",
{
guid,
current,
newQty,
plan: productionPlan
}
);

fetch(
`${API}/craft-plan/quantity`,
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
user_id:userId,
blueprint_guid:guid,
quantity:newQty
})
}
);

return {
...prev,
[guid]:newQty
};

});

}


function decreaseProduction(guid){

setProductionPlan(prev=>{

const current =
prev[guid] || 0;

if(current <= 0){
return prev;
}

if(current === 1){

fetch(
`${API}/craft-plan/quantity`,
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
user_id:userId,
blueprint_guid:guid,
quantity:0
})
}
);

const next = {
...prev
};

delete next[guid];

return next;

}

const newQty =
current - 1;

fetch(
`${API}/craft-plan/quantity`,
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
user_id:userId,
blueprint_guid:guid,
quantity:newQty
})
}
);

return {

...prev,

[guid]:
newQty

};

});

}

function getMaxCraftable(bp){

const virtualWarehouse =
getVirtualWarehouse();

const fullBlueprint =
warehouseBlueprints[
bp.guid
];

if(!fullBlueprint){

console.log(
"MISSING",
bp.product_name
);


return 0;

}

if(
!fullBlueprint
){
return 0;
}

const ingredients =
fullBlueprint.ingredients || [];

if(
ingredients.length === 0
){
return 0;
}

let max = Infinity;

for(
const ingredient
of ingredients
){

const available =
virtualWarehouse[
ingredient.resource_name
] || 0;

const required =
Number(
ingredient.quantity
|| 0
);

if(required <= 0){
continue;
}

const craftable =
Math.floor(
available / required
);

max =
Math.min(
max,
craftable
);

}

return (
max === Infinity
?
0
:
max
);
}

function getCraftableCount(bp){

const max =
getMaxCraftable(bp);

const planned =
productionPlan[
bp.guid
] || 0;

return Math.min(
planned,
max
);

}

function getVirtualWarehouse(){

const virtual = {

...warehouseMap

};

Object.entries(
productionPlan
).forEach(

([guid,count])=>{

if(count <= 0){
return;
}

const fullBlueprint =
warehouseBlueprints[
guid
];

if(
!fullBlueprint
){
return;
}

(
fullBlueprint.ingredients
|| []
).forEach(

ingredient=>{

const name =
ingredient.resource_name;

const qty =
Number(
ingredient.quantity
|| 0
);

virtual[name] =
(
virtual[name]
|| 0
)
-
(
qty
*
count
);

});

});

return virtual;

}

function getSelectedVirtualWarehouse(){

const virtual = {

...warehouseMap

};

Object.entries(
productionPlan
).forEach(

([guid,count])=>{

if(
!selectedCraftItems[guid]
){
return;
}

if(count <= 0){
return;
}

const fullBlueprint =
warehouseBlueprints[
guid
];

if(!fullBlueprint){
return;
}

(
fullBlueprint.ingredients
|| []
).forEach(

ingredient=>{

const name =
ingredient.resource_name;

const qty =
Number(
ingredient.quantity
|| 0
);

virtual[name] =
(
virtual[name]
|| 0
)
-
(
qty
*
count
);

});

});

return virtual;

}

function canCraftBlueprint(guid){

const count =
productionPlan[guid] || 0;

const fullBlueprint =
warehouseBlueprints[guid];

if(!fullBlueprint){
return false;
}

return (
fullBlueprint.ingredients || []
).every(ingredient=>{

const name =
ingredient.resource_name;

const required =
Number(
ingredient.quantity || 0
) * count;

const available =
warehouseMap[name] || 0;

return available >= required;

});

}

return(

<>

<div style={{
background:"#060b14",
color:"#f1f5f9",
minHeight:"100vh",
padding:"20px",
fontFamily:"Arial"
}}>

<div
style={{
position:"absolute",
top:"8px",
right:"12px",
fontSize:"11px",
color:"white"
}}
>
{datasetVersion} | {userId} | {username} | {firstName}
</div>

<h1
style={{
fontFamily:"Orbitron, sans-serif",
fontWeight:"700",
letterSpacing:"1px",
color:"#f1f5f9",
marginBottom:"20px"
}}
>
Star Citizen Blueprints
</h1>


<input
value={query}

onChange={(e)=>
searchBlueprints(
e.target.value
)
}

placeholder="Search Blueprint"

style={{
width:"100%",
boxSizing:"border-box",
padding:"16px",
marginBottom:"20px",

background:"#111827",
border:"1px solid rgba(30,41,59,.8)",
borderRadius:"14px",

color:"white",

fontSize:"15px"
}}
/>

<div
style={{
display:"flex",
flexWrap:"wrap",
alignItems:"center",
marginBottom:"20px",
gap:"16px"
}}
>

<div
style={{
display:"flex",
gap:"16px",
flexWrap:"wrap",
flex:"0"
}}
>

<select

value={selectedFilter}

onMouseEnter={()=>
setHoveredFilter("filter")
}

onMouseLeave={()=>
setHoveredFilter(null)
}

onChange={(e)=>{

const value=
e.target.value;

setSelectedFilter(value);

setSelectedSubfilter("");

setSelectedModuleType("");

setSelectedModuleSize("");

searchBlueprints(
query,
value
);

}}

style={{

padding:"16px",

minWidth:"120px",

background:"#111827",

border:
hoveredFilter==="filter"
? "1px solid #06b6d4"
: "1px solid rgba(6,182,212,.35)",

boxShadow:
hoveredFilter==="filter"
? "0 0 12px rgba(6,182,212,.35)"
: "none",

borderRadius:"12px",

color:"white",

outline:"none",

appearance:"none",

WebkitAppearance:"none",

MozAppearance:"none",

cursor:"pointer",

transition:"all .2s ease"

}}

>

{

Object.keys(
FILTER_STRUCTURE
)

.map(item=>(

<option
key={item}
value={item}
>

{item}

</option>

))

}

</select>

</div>



{

Array.isArray(
FILTER_STRUCTURE[
selectedFilter
]
)

&&

<select

value={
selectedSubfilter
}

onMouseEnter={()=>
setHoveredFilter("subfilter")
}

onMouseLeave={()=>
setHoveredFilter(null)
}

onChange={(e)=>{

const value=
e.target.value;

setSelectedSubfilter(
value
);

searchBlueprints(
query,
selectedFilter,
value
);

}}

style={{

padding:"16px",

minWidth:"120px",

background:"#111827",

border:
hoveredFilter==="subfilter"
? "1px solid #06b6d4"
: "1px solid rgba(6,182,212,.35)",

boxShadow:
hoveredFilter==="subfilter"
? "0 0 12px rgba(6,182,212,.35)"
: "none",

borderRadius:"12px",

color:"white",

outline:"none",

appearance:"none",

WebkitAppearance:"none",

MozAppearance:"none",

cursor:"pointer",

transition:"all .2s ease"

}}

>

<option value="">

Type

</option>

{

FILTER_STRUCTURE[
selectedFilter
]

.map(item=>(

<option
key={item}
value={item}
>

{item}

</option>

))

}

</select>

}



{

FILTER_STRUCTURE[
selectedFilter
]
?.modules

&&

<>

<select

value={
selectedModuleType
}

onMouseEnter={()=>
setHoveredFilter("module")
}

onMouseLeave={()=>
setHoveredFilter(null)
}

onChange={(e)=>
setSelectedModuleType(
e.target.value
)
}

style={{

padding:"16px",

minWidth:"120px",

background:"#111827",

border:
hoveredFilter==="module"
? "1px solid #06b6d4"
: "1px solid rgba(6,182,212,.35)",

boxShadow:
hoveredFilter==="module"
? "0 0 12px rgba(6,182,212,.35)"
: "none",

borderRadius:"12px",

color:"white",

outline:"none",

appearance:"none",

WebkitAppearance:"none",

MozAppearance:"none",

cursor:"pointer",

transition:"all .2s ease"

}}

>

<option value="">

Module

</option>

{

FILTER_STRUCTURE[
selectedFilter
]
.modules

.map(item=>(

<option
key={item}
value={item}
>

{item}

</option>

))

}

</select>



<select

value={
selectedModuleSize
}

onMouseEnter={()=>
setHoveredFilter("size")
}

onMouseLeave={()=>
setHoveredFilter(null)
}

onChange={(e)=>
setSelectedModuleSize(
e.target.value
)
}

style={{

width:"80px",

padding:"16px",

background:"#111827",

border:
hoveredFilter==="size"
? "1px solid #06b6d4"
: "1px solid rgba(6,182,212,.35)",

boxShadow:
hoveredFilter==="size"
? "0 0 12px rgba(6,182,212,.35)"
: "none",

borderRadius:"12px",

color:"white",

outline:"none",

appearance:"none",

WebkitAppearance:"none",

MozAppearance:"none",

cursor:"pointer",

transition:"all .2s ease"

}}

>

<option value="">

Size

</option>

{

FILTER_STRUCTURE[
selectedFilter
]
.sizes

.map(item=>(

<option
key={item}
value={item}
>

{item}

</option>

))

}

</select>

</>

}

<div
style={{
marginLeft:"auto",
display:"flex",
justifyContent:"flex-end"
}}
>

<div
style={{
display:"flex",
background:"#111827",
border:"1px solid #374151",
borderRadius:"16px",
padding:"4px",
width:"420px",
boxShadow:"0 4px 20px rgba(0,0,0,0.25)"
}}
>

<button
onClick={()=>{
setDetailsMode(true);
setCraftPlanMode(false);
setWarehouseMode(false);
}}
style={{
flex:1,
padding:"14px",
border:"none",
borderRadius:"12px",
cursor:"pointer",
background:detailsMode ? "#06b6d4" : "transparent",
color:detailsMode ? "white" : "#9ca3af",
fontWeight:"700",
boxShadow:detailsMode
? "0 0 20px rgba(37,99,235,0.35)"
: "none",
transition:"all 0.2s ease"
}}
>
Details
</button>

<button
onClick={()=>{
setCraftPlanMode(true);
setDetailsMode(false);
setWarehouseMode(false);
}}
style={{
flex:1,
padding:"14px",
border:"none",
borderRadius:"12px",
cursor:"pointer",
background:craftPlanMode ? "#06b6d4" : "transparent",
color:craftPlanMode ? "white" : "#9ca3af",
fontWeight:"700",
boxShadow:craftPlanMode
? "0 0 20px rgba(37,99,235,0.35)"
: "none",
transition:"all 0.2s ease"
}}
>
Craft Plan
</button>

<button
onClick={async()=>{

if(
Object.keys(
warehouseBlueprints
).length===0
){
await loadWarehouseBlueprints();
}

setWarehouseMode(true);
setDetailsMode(false);
setCraftPlanMode(false);

}}
style={{
flex:1,
padding:"14px",
border:"none",
borderRadius:"12px",
cursor:"pointer",
background:warehouseMode ? "#06b6d4" : "transparent",
color:warehouseMode ? "white" : "#9ca3af",
fontWeight:"700",
boxShadow:warehouseMode
? "0 0 20px rgba(37,99,235,0.35)"
: "none",
transition:"all 0.2s ease"
}}
>
Warehouse
</button>

</div>

</div>

</div>



<div style={{
display:"grid",
gridTemplateColumns:"59% 41%",
gap:"20px",
height:"80vh"
}}>

<div style={{
height:"100%",
overflowY:"auto"
}}>

<div
style={{
display:"flex",
alignItems:"center",
gap:"10px",
marginBottom:"10px"
}}
>

<div
style={{
padding:"10px",
background:"#222",
flex:"0 0 35%"
}}
>
Results:
{visibleResults.length}
</div>

{
craftPlanMode && (

<button

onClick={()=>
setShowSelectedOnly(
v=>!v
)
}

style={{
width:"130px",
marginLeft:"auto",
padding:"10px",
background:"#222",
border:"1px solid #374151",
borderRadius:"8px",
color:"white",
cursor:"pointer",
flexShrink:0
}}
>

{
showSelectedOnly
?
"Show All"
:
"Show Selected"
}

</button>

)
}

</div>

{visibleResults.map(bp=>(
<div
key={bp.guid}

onClick={()=>{

loadBlueprint(
bp.guid
);

}}

style={{
padding:"16px",
marginBottom:"10px",
background:"#111827",
borderRadius:"10px",
cursor:"pointer",
display:"flex",
flexDirection:"column"
}}

>

<div
style={{
display:"flex",
justifyContent:"space-between",
alignItems:"center"
}}
>

<div
style={{
display:"flex",
alignItems:"center"
}}
>


<span
style={{
fontWeight:"600",
fontSize:"16px"
}}
>

{bp.product_name}

</span>

</div>

<div
style={{
display:"flex",
gap:"12px",
alignItems:"center",
justifyContent:"flex-end"
}}
>

<button

onClick={(e)=>{
e.stopPropagation();
toggleOwnership(bp.guid);
}}

style={{

width:"64px",
height:"64px",

border:"none",
borderRadius:"8px",

cursor:"pointer",

fontWeight:"700",

background:

bp.is_owned

?

"#14532d"

:

"#374151",

color:"white"

}}

>

<img
src="/icons/share.svg"
alt="Own Blueprint"
style={{
width:"36px",
height:"36px",
pointerEvents:"none"
}}
/>

</button>

<button

onClick={(e)=>{
e.stopPropagation();
toggleWishlist(bp.guid);
}}

style={{

width:"64px",
height:"64px",

border:"none",
borderRadius:"8px",

cursor:"pointer",

fontWeight:"700",

background:

bp.is_wishlist

?

"#1d4ed8"

:

"#374151",

color:"white"

}}

>

<img
src="/icons/heart.svg"
alt="Wishlist"
style={{
width:"36px",
height:"36px",
pointerEvents:"none"
}}
/>

</button>


</div>


</div>

<div
style={{
display:"flex",
justifyContent:"space-between",
alignItems:"center",
marginTop:"6px"
}}
>

{
(
warehouseMode
||
craftPlanMode
)
&& (

<div
style={{
display:"flex",
justifyContent:"center",
alignItems:"center",
gap:"12px",
marginTop:"8px"
}}
>

<button
onClick={(e)=>{
e.stopPropagation();
decreaseProduction(bp.guid);
}}
style={{
width:"32px",
height:"32px",
background:"#111827",
color:"#06b6d4",
border:"1px solid #06b6d4",
borderRadius:"8px",
cursor:"pointer",
fontWeight:"700",
fontSize:"18px"
}}
>
-
</button>

<span
style={{
minWidth:"30px",
textAlign:"center",
fontWeight:"700"
}}
>
{productionPlan[bp.guid] || 0}
</span>

<button
onClick={(e)=>{
e.stopPropagation();
increaseProduction(

bp.guid,

craftPlanMode

? 99

: getMaxCraftable(bp)

+

(

productionPlan[
bp.guid
]

|| 0

)

);
}}
style={{
width:"32px",
height:"32px",
background:"#111827",
color:"#06b6d4",
border:"1px solid #06b6d4",
borderRadius:"8px",
cursor:"pointer",
fontWeight:"700",
fontSize:"18px"
}}
>
+
</button>

{
warehouseMode && (

<span
style={{
marginLeft:"12px",
fontSize:"12px",
opacity:0.7
}}
>
{
productionPlan[
bp.guid
] || 0
}
/
{
(
productionPlan[
bp.guid
] || 0
)
+
getMaxCraftable(bp)
}
</span>

)
}

</div>

)
}

<div
style={{
opacity:0.6,
fontSize:"12px"
}}
>
{bp.type} / {bp.subtype}
</div>

<div
style={{
display:"flex",
gap:"12px",
alignItems:"center",
justifyContent:"flex-end"
}}
>


{
bp.has_other_owner &&

<span
style={{
padding:"3px 8px",
borderRadius:"999px",
fontSize:"11px",
fontWeight:"700",
background:"#1d4ed8",
color:"white"
}}
>
TEAM
</span>
}


</div>

</div>

</div>

))}



</div>



<div
style={{
paddingRight:"20px"
}}
>

{

warehouseMode
?

(
<div
style={{
background:"#111827",
border:"1px solid rgba(30,41,59,.8)",
padding:"20px",
borderRadius:"12px",
height:"78vh",
display:"flex",
flexDirection:"column"
}}
>

<h2>
Warehouse
</h2>

<div
style={{
display:"flex",
gap:"12px",
flexWrap:"wrap",
alignItems:"center",
marginBottom:"16px"
}}
>

<input

value={warehouseSearch}

onChange={e=>
setWarehouseSearch(
e.target.value
)
}

placeholder="Search Material"

style={{
flex:"2",
height:"42px",
padding:"0 12px",
background:"#111827",
border:"1px solid #374151",
borderRadius:"8px",
color:"white",
boxSizing:"border-box"
}}

/>

<select

value={warehouseFilter}

onChange={e=>
setWarehouseFilter(
e.target.value
)
}

style={{
flex:"1",
padding:"10px",
background:"#111827",
border:"1px solid #374151",
borderRadius:"8px",
color:"white"
}}
>

<option value="all">
All Materials
</option>

<option value="available">
Available
</option>

<option value="missing">
Missing
</option>

</select>
</div>

<div
style={{
marginBottom:"20px",
fontSize:"14px",
opacity:0.7
}}
>

Total materials:
(
{
Array.isArray(warehouse)
? warehouse.length
: 0
}
)

</div>

{
(!allMaterials ||
allMaterials.length===0)

&&

<div
style={{
padding:"10px",
opacity:0.7
}}
>

Loading materials...

</div>
}

<div
style={{
height:"600px",
overflowY:"auto",
paddingRight:"8px"
}}
>

{
(Array.isArray(allMaterials)
? allMaterials
: []
)

.filter(material=>{

const name =
material?.resource_name
|| "";

const quantity =
Number(
warehouseMap[
name
] || 0
);

const searchMatch =

name

.toLowerCase()

.includes(

warehouseSearch
.toLowerCase()

);

if(!searchMatch){
return false;
}

if(
warehouseFilter
=== "available"
){
return quantity > 0;
}

if(
warehouseFilter
=== "missing"
){
return quantity <= 0;
}

return true;

})

.map(material=>{

const name=
material?.resource_name || "";

const current =

(
Array.isArray(warehouse)
? warehouse
: []
)

.find(
m=>
m.material_name===name
);

return(

<div

key={name}

style={{
display:"flex",
justifyContent:"space-between",
alignItems:"center",
padding:"8px",
borderBottom:"1px solid #333"
}}

>

<div>
{name}
</div>

<input

type="number"

value={
current
?
current.quantity
:
0
}

onChange={async(e)=>{

const qty=
Number(
e.target.value
);

await fetch(

`${API}/warehouse/update`,

{
method:"POST",

headers:{
"Content-Type":
"application/json"
},

body:JSON.stringify({

user_id:userId,

material_name:name,

quantity:qty

})

}

);

setWarehouse(
prev=>{

const copy=
Array.isArray(prev)
? [...prev]
: [];

const index=

copy.findIndex(
x=>
x.material_name===name
);

if(index>=0){

copy[index]={

...copy[index],

quantity:qty

};

}else{

copy.push({

material_name:name,
quantity:qty

});

}

return copy;

});

}}

style={{

width:"90px",

padding:"6px",

background:"#111827",

border:"1px solid #444",

borderRadius:"8px",

color:"white"

}}

/>

</div>

);

})
}
</div>

</div>
)

:

craftPlanMode
?

(

<div
style={{
background:"#111827",
border:"1px solid rgba(30,41,59,.8)",
padding:"20px",
borderRadius:"12px",
height:"78vh",
display:"flex",
flexDirection:"column"
}}
>

<h2>

Craft Plan

</h2>

<button

onClick={async()=>{

if(
Object.keys(
warehouseBlueprints
).length===0
){
await loadWarehouseBlueprints();
}

openCraftDialog();

}}

style={{
width:"100%",
padding:"12px",
marginBottom:"16px",
background:"#22c55e",
border:"none",
borderRadius:"8px",
color:"#ffffff",
boxShadow:"0 4px 16px rgba(34,197,94,.35)",
cursor:"pointer"
}}

>

Craft Selected

</button>

<div
style={{
marginBottom:"20px",
fontSize:"14px",
opacity:0.7
}}
>

Total Blueprints
(
{Object.keys(productionPlan).length}
)

</div>

<div
style={{
display:"flex",
gap:"12px",
marginBottom:"16px"
}}
>

<select

value={craftPlanMaterialFilter}

onChange={e=>
setCraftPlanMaterialFilter(
e.target.value
)
}

style={{
width:"50%",
padding:"10px",
background:"#111827",
border:"1px solid #374151",
borderRadius:"8px",
color:"white"
}}
>

<option value="all">
All Materials
</option>

<option value="available">
Available
</option>

<option value="missing">
Missing
</option>

</select>

<select

value={craftPlanMaterialSort}

onChange={e=>
setCraftPlanMaterialSort(
e.target.value
)
}

style={{
width:"50%",
padding:"10px",
background:"#111827",
border:"1px solid #374151",
borderRadius:"8px",
color:"white"
}}
>

<option value="alphabetical">
Alphabetical
</option>

<option value="highest">
Highest Required
</option>

<option value="lowest">
Lowest Required
</option>

<option value="deficit">
Biggest Deficit
</option>

<option value="surplus">
Smallest Deficit
</option>

</select>

</div>

<div
style={{
height:"600px",
overflowY:"auto"
}}
>

{

Object.entries(
craftMaterials
)

.length===0

?

<div>
No materials loaded
</div>

:

Object.entries(
craftMaterials
)

.filter(

([name,qty])=>{

const owned =
warehouseMap[name] || 0;

const required =
Number(qty || 0);

if(
craftPlanMaterialFilter
=== "available"
){
return owned >= required;
}

if(
craftPlanMaterialFilter
=== "missing"
){
return owned < required;
}

return true;

}

)

.sort(

(a,b)=>{

const [nameA,qtyA] = a;
const [nameB,qtyB] = b;

const ownedA =
warehouseMap[nameA] || 0;

const ownedB =
warehouseMap[nameB] || 0;

switch(
craftPlanMaterialSort
){

case "highest":
return qtyB - qtyA;

case "lowest":
return qtyA - qtyB;

case "deficit":
return (
(qtyB-ownedB)
-
(qtyA-ownedA)
);

case "surplus":
return (
(qtyA-ownedA)
-
(qtyB-ownedB)
);

default:
return nameA.localeCompare(nameB);

}

}

)

.map(

([name,qty])=>{

const owned =
warehouseMap[name] || 0;

const required =
Number(qty || 0);

const missing =
Math.max(
required - owned,
0
);

const enough =
owned >= required;

return(

<div

key={name}

style={{
display:"flex",
justifyContent:"space-between",
padding:"8px",
borderBottom:
"1px solid #333"
}}

>

<div>
{name}
</div>

<div
style={{
display:"flex",
flexDirection:"column",
alignItems:"flex-end"
}}
>

<div
style={{
color:
enough
?
"#22c55e"
:
"#ef4444",

fontWeight:"700"
}}
>

{
owned
}
/
{
parseFloat(
required.toFixed(2)
)
}

</div>

{
missing>0 && (

<div
style={{
fontSize:"11px",
opacity:0.7
}}
>

Missing:
{
parseFloat(
missing.toFixed(2)
)
}

</div>

)

}

</div>

</div>

);

})

}

</div>
</div>

)

:

(

selectedBlueprint && (
<div
style={{
paddingRight:"20px"
}}
>


<h2>
{selectedBlueprint.blueprint.product_name}
</h2>

<div
style={{
display:"flex",
gap:"10px",
marginBottom:"20px"
}}
>


</div>

{[
variants.find(
v=>!v.product_name.includes('"')
),

...variants.filter(
v=>v.product_name.includes('"')
)

]

.filter(Boolean)

.map(v=>(

<button
key={v.guid}

onClick={()=>
loadBlueprint(
v.guid
)
}

style={{
marginRight:"8px",
marginBottom:"8px",
padding:"8px 14px",

background:
selectedBlueprint.blueprint.guid === v.guid
? "#06b6d4"
: "#111827",

color:"#f1f5f9",
border:"1px solid #06b6d4",
borderRadius:"10px",
cursor:"pointer",
fontWeight:"600"
}}

>

{
v.product_name.match(/"(.*?)"/)
?
v.product_name.match(/"(.*?)"/)[1]
:
"Standard"
}

</button>



))}


<div
style={{
display:"flex",
flexDirection:"column",
gap:"25px"
}}
>

<div
style={{
flex:2
}}
>


<h3>
Ingredients
</h3>



{
mergedIngredients.map(
(i,idx)=>(

<div
key={idx}
style={{
padding:"12px",
marginBottom:"12px",
borderRadius:"8px",
background:"#1f2937",
display:"flex",
justifyContent:"space-between"
}}
>

<div>
{i.resource_name}
</div>

<div>
{
parseFloat(
i.quantity
).toFixed(2)
}
</div>

</div>

)
)
}

</div>


<div
style={{
display:"flex",
gap:"20px",
width:"100%",
alignItems:"stretch"
}}
>

<div
style={{
flex:1
}}
>

<div
style={{
padding:"16px",
borderRadius:"12px",
background:"#111827"
}}
>

<h3>
OWNERS
(
{selectedBlueprint.owners.length}
)
</h3>

<div
style={{
height:"140px",
overflowY:
showAllOwners
?
"auto"
:
"hidden"
}}
>


{

(
showAllOwners
?
selectedBlueprint.owners
:
selectedBlueprint.owners.slice(0,5)
)
.map(
u=>(

<div
key={u.id}
style={{
padding:"6px 0"
}}
>

- {u.username}

</div>

)
)

}

</div>

{
selectedBlueprint.owners.length>5
&&

<button
onClick={()=>
setShowAllOwners(
prev=>!prev
)
}

style={{
marginTop:"10px",
width:"100%",
background:"transparent",
border:"none",
color:"#3b82f6",
cursor:"pointer"
}}
>

{
showAllOwners
?
"Collapse"
:
"View all owners"
}

</button>

}

</div>
</div>
<div
style={{
flex:1
}}
>

<div
style={{
padding:"16px",
borderRadius:"12px",
background:"#111827"
}}
>

<h3>
WISHLIST

(
{selectedBlueprint.wishlist.length}
)
</h3>

<div
style={{
height:"140px",
overflowY:
showAllWishlist
?
"auto"
:
"hidden"
}}
>

{

(
showAllWishlist
?
selectedBlueprint.wishlist
:
selectedBlueprint.wishlist.slice(0,5)
)
.map(
u=>(

<div
key={u.id}
style={{
padding:"6px 0"
}}
>

- {u.username}

</div>

)
)

}

</div>
</div>

{
selectedBlueprint.wishlist.length>5
&&

<button
onClick={()=>
setShowAllWishlist(
prev=>!prev
)
}

style={{
marginTop:"10px",
width:"100%",
background:"transparent",
border:"none",
color:"#3b82f6",
cursor:"pointer"
}}
>

{
showAllWishlist
?
"Collapse"
:
"View all wishlist"
}

</button>

}

</div>

</div>

</div>

</div>


)

)

}

</div>
</div>

{showCraftDialog && (
<div
style={{
position:"fixed",
inset:0,
background:"rgba(0,0,0,0.8)",
zIndex:9999,
display:"flex",
justifyContent:"center",
alignItems:"center"
}}
>
<div
style={{
background:"#111827",
padding:"20px",
width:"90%",
maxWidth:"500px",
borderRadius:"12px"
}}
>

<h3>Craft Plan</h3>

{
craftPlanData.map(bp=>{

const guid =
bp.blueprint.guid;

const qty =
productionPlan[guid] || 0;


const selected =
selectedCraftItems[guid];

const canCraft =
canCraftBlueprint(
guid
);

return(

<div

key={guid}

onClick={()=>{
toggleCraftSelection(
guid
);
}}

style={{

padding:"12px",
marginBottom:"8px",
borderRadius:"8px",
cursor:"pointer",

background:

!selected
? "#374151"

: canCraft
? "#166534"
: "#991b1b"
}}

>

{bp.blueprint.product_name}

{" "}

{" x"}
{qty}

</div>

);

})
}


{
Object.entries(
getSelectedVirtualWarehouse()
)

.filter(
([,qty])=>
qty < 0
)

.length > 0

&&

<>

<div
style={{
color:"#ef4444",
fontWeight:"bold",
marginBottom:"10px"
}}
>
Missing Materials
</div>

<h4
style={{
marginTop:"10px"
}}
>
Material Deficit
</h4>

{
Object.entries(
getSelectedVirtualWarehouse()
)

.filter(
([,qty])=>
qty < 0
)

.map(
([name,qty])=>(

<div
key={name}
style={{
color:"#ef4444",
marginBottom:"4px"
}}
>

{name}

{" "}

{Math.abs(qty).toFixed(2)}

</div>

)
)
}

</>

}


<div
style={{
display:"flex",
gap:"10px",
marginTop:"20px"
}}
>

<button

style={{
flex:1,
padding:"10px",
background:"#22c55e",
color:"#ffffff",
border:"none",
borderRadius:"10px",
fontWeight:"700",
cursor:"pointer",
boxShadow:"0 4px 16px rgba(34,197,94,.35)"
}}

onClick={()=>{

const selectedItems =
craftPlanData.filter(
bp =>
selectedCraftItems[
bp.blueprint.guid
]
);

if(selectedItems.length===0){

alert(
"No blueprints selected."
);

return;

}

const deficits =
Object.entries(
getSelectedVirtualWarehouse()
)
.filter(
([,qty]) => qty < 0
);

if(deficits.length>0){

const craftableItems =
selectedItems.filter(
bp =>
canCraftBlueprint(
bp.blueprint.guid
)
);

alert(
`Only ${
craftableItems.length
} blueprint(s) can be crafted.\nUse Craft Available Only.`
);

return;

}

alert(
`Craft ${selectedItems.length} selected blueprint(s)?`
);
}}
>

Craft Selected

</button>

{
Object.entries(
getSelectedVirtualWarehouse()
)
.some(
([,qty]) => qty < 0
)
&&

<button

style={{
flex:1,
padding:"10px",
background:"#f59e0b",
color:"#ffffff",
border:"none",
borderRadius:"10px",
fontWeight:"700",
cursor:"pointer"
}}

onClick={()=>{

const craftableItems =
craftPlanData.filter(
bp =>
selectedCraftItems[
bp.blueprint.guid
]
&&
canCraftBlueprint(
bp.blueprint.guid
)
);

alert(
`Crafting ${
craftableItems.length
} available blueprint(s)`
);

}}

>

Craft Available Only

</button>

}

<button

style={{
flex:1,
padding:"10px",
background:"#1e293b",
color:"#f1f5f9",
border:"1px solid #334155",
borderRadius:"10px",
fontWeight:"600",
cursor:"pointer"
}}

onClick={()=>
setShowCraftDialog(false)
}

>

Close

</button>



</div>

</div>

</div>
)}

</div>

</>

);

}

export default App;