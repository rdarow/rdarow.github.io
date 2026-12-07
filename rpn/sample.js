/* Invented example data, so the app has something to show on first open. */
var SAMPLE = [
  { name: "Workbench frame", rows: [
    ["Saw tube to length","Tube cut short","Frame out of square",6,"Stop block slipped",5,"First-piece check",6,"Pin the stop block in place","Tooling",6,2,4],
    ["Saw tube to length","Burr left on edge","Cut hazard for the operator",7,"Worn saw blade",5,"Visual check",5,"Replace blade on a cut count","Maintenance",7,2,4],
    ["Drill leg holes","Hole off location","Caster plate will not bolt up",7,"Tube not seated in fixture",6,"Gauge 1 in 20",6,"Add a seat-check sensor","Controls",7,3,3],
    ["Drill leg holes","Hole undersize","Bolt will not start",4,"Wrong drill loaded",3,"Go/no-go pin",3,"","",0,0,0],
    ["Weld frame corners","Porosity in weld","Joint loses strength",8,"Shielding gas flow low",5,"Visual check",7,"Flow alarm on the gas line","Welding",8,2,4],
    ["Weld frame corners","Incomplete fusion","Frame fails under load",9,"Travel speed too high",4,"Visual check, section cut weekly",7,"Lock the weld program","Welding",0,0,0],
    ["Weld frame corners","Weld missing","Frame fails under load",9,"Operator skips a joint",3,"Visual check",6,"Weld counter at the station","Controls",9,2,2],
    ["Weld frame corners","Heat distortion","Top does not sit flat",5,"Weld sequence not followed",6,"Straightedge check",4,"Post the sequence at the fixture","Process",5,3,4],
    ["Weld frame corners","Spatter on mounting face","Caster sits at an angle",4,"Anti-spatter not applied",7,"Visual check",4,"","",0,0,0],
    ["Straighten frame","Over-corrected","Frame rocks on a flat floor",5,"No target on the gauge",5,"Surface plate check",4,"Add a target band to the gauge","Quality",5,2,4],
    ["Powder coat","Thin coating","Early corrosion",5,"Gun voltage drift",4,"Thickness gauge 1 in 10",4,"","",0,0,0],
    ["Powder coat","Poor adhesion","Coating flakes off",6,"Parts not fully degreased",5,"Cross-hatch test daily",6,"Monitor the wash tank strength","Finishing",6,3,4],
    ["Install casters","Bolt under-torqued","Caster comes loose in use",8,"Tool not calibrated",4,"Torque audit 1 in 25",7,"Use a torque tool that counts bolts","Assembly",8,2,3],
    ["Install casters","Locking caster in wrong corner","Bench rolls when locked",6,"Two casters look alike",5,"Visual check",5,"Color-code the casters","Assembly",0,0,0],
    ["Install casters","Washer missing","Bolt loosens over time",5,"Washers picked by hand",5,"None",8,"Kit the hardware by unit","Materials",5,2,3],
    ["Attach top","Screw stripped","Top lifts at the corner",4,"Driver clutch set too high",5,"Visual check",5,"","",0,0,0],
    ["Final inspection","Label missing","Load rating not shown",6,"Label station skipped",3,"Final checklist",4,"","",0,0,0],
    ["Pack out","Corner damaged","Customer return",4,"Foam corner left out",4,"Visual check",3,"","",0,0,0]] },
  { name: "Drawer unit", rows: [
    ["Bend drawer shell","Bend angle off","Drawer binds in the slide",6,"Material springback varies",6,"Angle gauge, first piece",5,"Check each coil before the run","Process",6,3,4],
    ["Bend drawer shell","Crack at bend","Shell fails in use",7,"Grain runs the wrong way",3,"Visual check",6,"","",0,0,0],
    ["Install slides","Slide not latched","Drawer falls out when pulled",9,"No click felt by operator",4,"Pull test by hand",6,"Powered pull test","Assembly",9,2,2],
    ["Install slides","Slide screws loose","Drawer sags",6,"Screws driven at an angle",5,"Visual check",5,"Guide bushing on the driver","Tooling",0,0,0],
    ["Install lock","Lock does not engage","Contents not secured",5,"Cam installed backwards",4,"Function check",2,"","",0,0,0],
    ["Install lock","Wrong key packed","Customer cannot open drawer",6,"Keys stored loose",4,"None",8,"Match key and lock by scan","Materials",6,2,3],
    ["Fit drawer front","Uneven gap","Looks poorly made",3,"No spacer used",6,"Visual check",4,"","",0,0,0],
    ["Final inspection","Sharp edge missed","Cut hazard for the user",8,"Edge check rushed",3,"Glove wipe test",5,"","",0,0,0]] }
];
