/* Static nursery and field patterns supply the practice queries. */
const FarmTaskRules=typeof module!=='undefined'?require('./farm'):Farm;
const FarmTasks = (() => {
  const data = `
CREATE TABLE farm_records (bed INTEGER PRIMARY KEY, crop TEXT, site TEXT, care TEXT, units INTEGER, minutes INTEGER);
INSERT INTO farm_records VALUES
(1,'Oats','Meadow','Water',3,0),(2,'Oats','Meadow','Weed',2,6),
(3,'Dusk clover','East pool','Water',1,0),(4,'Dusk clover','West pool','Weed',2,9),
(5,'Hill carrot','Slope','Water',3,0),(6,'Hill carrot','Slope','Weed',1,9),
(7,'Glassbell','Ledge','Water',1,36),(8,'Frost barley','Clearing','Weed',2,12),
(9,'Silverthorn','Cave edge','Water',1,27),(10,'Ember pear','Terrace','Water',1,18);
CREATE TABLE feeding_signs (sign INTEGER PRIMARY KEY, animal TEXT, food TEXT, site TEXT, visits INTEGER);
INSERT INTO feeding_signs VALUES
(1,'Marsh hart','Dusk clover','East pool',3),(2,'Marsh hart','Dusk clover','West pool',2),
(3,'Marsh hart','Oats','East pool',1),(4,'Pack pony','Oats','Meadow',4),
(5,'Hill ram','Hill carrot','Slope',2),(6,'Cinder courser','Ember pear','Terrace',5),
(7,'Snow elk','Frost barley','Clearing',2),(8,'Glasshorn','Glassbell','Ledge',1);
`;
  const rows = [
    [
      ['List the bed, crop and care columns for every bed in farm_records.','bed, crop, care','SELECT bed,crop,care FROM farm_records'],
      ['Show crop and units for the three lowest-numbered beds in farm_records, in bed order.','crop, units','SELECT crop,units FROM farm_records ORDER BY bed LIMIT 3',[0,1]],
      ['List every distinct care action in farm_records alphabetically.','care','SELECT DISTINCT care FROM farm_records ORDER BY care',[0]],
    ], [
      ['Show bed and care for Dusk clover records in farm_records.','bed, care',"SELECT bed,care FROM farm_records WHERE crop='Dusk clover'"],
      ['Show bed and crop for Water work due from minute 12 through minute 30 in farm_records.','bed, crop',"SELECT bed,crop FROM farm_records WHERE care='Water' AND minutes BETWEEN 12 AND 30"],
      ['Show animal and visits for feeding_signs from either pool with at least two visits.','animal, visits',"SELECT animal,visits FROM feeding_signs WHERE site IN ('East pool','West pool') AND visits>=2"],
    ], [
      ['Use feeding_signs to find food a Marsh hart tried at more than one distinct site. Return food and the site count as sites.','food, sites',"SELECT food,COUNT(DISTINCT site) AS sites FROM feeding_signs WHERE animal='Marsh hart' GROUP BY food HAVING COUNT(DISTINCT site)>1"],
      ['For each site in feeding_signs, return the site and sum of visits as total_visits. Show only sites with a total of three or more.','site, total_visits','SELECT site,SUM(visits) AS total_visits FROM feeding_signs GROUP BY site HAVING SUM(visits)>=3'],
      ['Group farm_records by crop. Return crop and its total units as total_units, only for crops with two or more beds.','crop, total_units','SELECT crop,SUM(units) AS total_units FROM farm_records GROUP BY crop HAVING COUNT(*)>=2'],
    ], [
      ['Pair each feeding sign with the farm beds at its site. Return sign, bed and food.','sign, bed, food','SELECT s.sign,b.bed,s.food FROM feeding_signs s JOIN farm_records b ON s.site=b.site'],
      ['Find farm beds at sites with no feeding sign. Return bed and site.','bed, site','SELECT b.bed,b.site FROM farm_records b LEFT JOIN feeding_signs s ON b.site=s.site WHERE s.sign IS NULL'],
      ['Find pairs of beds for the same crop. Return smaller bed as first_bed and larger bed as second_bed.','first_bed, second_bed','SELECT a.bed AS first_bed,b.bed AS second_bed FROM farm_records a JOIN farm_records b ON a.crop=b.crop AND a.bed<b.bed'],
    ], [
      ['Show bed and classify each record as early when minutes is below 9, or later otherwise. Name the classification shift.','bed, shift',"SELECT bed,CASE WHEN minutes<9 THEN 'early' ELSE 'later' END AS shift FROM farm_records"],
      ['For each feeding sign show sign and a label made from animal, a colon and space, then food. Call it label.','sign, label',"SELECT sign,animal || ': ' || food AS label FROM feeding_signs"],
      ['Show bed and uppercase site as site_label for beds that have Weed care.','bed, site_label',"SELECT bed,UPPER(site) AS site_label FROM farm_records WHERE care='Weed'"],
    ], [
      ['Show bed and crop for beds with units above the average of all beds.','bed, crop','SELECT bed,crop FROM farm_records WHERE units>(SELECT AVG(units) FROM farm_records)'],
      ['Use EXISTS to show the sign and animal for signs whose food is grown in a bed at their site.','sign, animal','SELECT s.sign,s.animal FROM feeding_signs s WHERE EXISTS(SELECT 1 FROM farm_records b WHERE b.crop=s.food AND b.site=s.site)',null,['exists']],
      ['Use a CTE named harvests to total units per crop. Return crop and total_units where the total exceeds 2.','crop, total_units','WITH harvests AS (SELECT crop,SUM(units) AS total_units FROM farm_records GROUP BY crop) SELECT crop,total_units FROM harvests WHERE total_units>2',null,['cte']],
    ], [
      ['Show bed and running_units, the cumulative units ordered by bed within each crop.','bed, running_units','SELECT bed,SUM(units) OVER(PARTITION BY crop ORDER BY bed) AS running_units FROM farm_records',null,['window']],
      ['Return sign and visit_rank, ranking feeding signs from most to least visits within each animal, with ties sharing a rank.','sign, visit_rank','SELECT sign,RANK() OVER(PARTITION BY animal ORDER BY visits DESC) AS visit_rank FROM feeding_signs',null,['window']],
      ['For every bed, show bed and previous_units from the previous bed in bed order within the same crop.','bed, previous_units','SELECT bed,LAG(units) OVER(PARTITION BY crop ORDER BY bed) AS previous_units FROM farm_records',null,['window']],
    ], [
      ['Use UNION to combine all distinct site values from farm_records and feeding_signs. Return site.','site','SELECT site FROM farm_records UNION SELECT site FROM feeding_signs'],
      ['Use INTERSECT to list crops from farm_records that occur as food in feeding_signs. Return the column as crop.','crop','SELECT crop FROM farm_records INTERSECT SELECT food FROM feeding_signs'],
      ['Use EXCEPT to list farm_records sites that have no feeding_signs site. Return site.','site','SELECT site FROM farm_records EXCEPT SELECT site FROM feeding_signs'],
    ],
  ];
  const literal=value=>"'"+String(value).replaceAll("'","''")+"'";
  const signsFor=(a,species)=>Array.from({length:8},(_,i)=>{
    const site=['near bank','shelter','feeding ground','outer trail'][i%4];
    const activity=['feeding','resting','calling','tracking'][(i+species)%4];
    const visits=(i*3+species)%7+1;
    return `(${species*8+i+1},${literal(a.name)},${literal(site)},${literal(activity)},${visits},${i+1})`;
  });
  const residents=Object.values(FarmTaskRules.animals);
  const signs=residents.flatMap(signsFor);
  const fieldData='CREATE TABLE wildlife_signs (sign INTEGER PRIMARY KEY, animal TEXT, site TEXT, activity TEXT, visits INTEGER, watch INTEGER);\n'+
    'INSERT INTO wildlife_signs VALUES\n'+signs.join(',\n')+';';

  function taming(species,circle,variant){
    const animal=FarmTaskRules.animals[species], wanted=literal(animal.name), kind=variant%3, watch=1+Math.floor(variant/3)%4;
    const filter='animal = '+wanted, range=filter+' AND watch >= '+watch, table='wildlife_signs';
    const constraints='For '+animal.name+' at watch '+watch+' or later in wildlife_signs, ';
    const pair=['sign, site','site, visits','activity, watch'][kind];
    const grouping=['site','activity','watch'][kind];
    const operation=['SUM','MAX','MIN'][kind];
    const counts=kind===2?'COUNT(*)':operation+'(visits)';
    const threshold=kind===2?1:2;
    const comparison=['at least equal to the average','more than the minimum','at most equal to the maximum'][kind];
    const operator=['>=','>','<='][kind], aggregate=['AVG','MIN','MAX'][kind];
    const windowGroup=['','site','activity'][kind];
    const tasks=[
      [`For ${animal.name}, use the filter WHERE ${range}. Return ${pair} from ${table}.`,
        pair,`SELECT ${pair} FROM ${table} WHERE ${range}`],
      [constraints+`return ${pair} for rows with at least ${threshold} visits.`,
        pair,`SELECT ${pair} FROM ${table} WHERE ${range} AND visits >= ${threshold}`],
      [constraints+`group by ${grouping} and return ${grouping} and ${counts} as counted.`,
        grouping+', counted',`SELECT ${grouping},${counts} AS counted FROM ${table} WHERE ${range} GROUP BY ${grouping}`],
      [constraints+`join each sign to the sign ${kind+1} watches later for the same animal. Return sign and next_sign.`,
        'sign, next_sign',`SELECT a.sign,b.sign AS next_sign FROM ${table} a JOIN ${table} b ON b.animal=a.animal AND b.watch=a.watch+${kind+1} WHERE a.animal=${wanted} AND a.watch>=${watch}`],
      [constraints+`return sign and a label called description that combines ${grouping}, a colon and space, and activity.`,
        'sign, description',`SELECT sign,${grouping} || ': ' || activity AS description FROM ${table} WHERE ${range}`],
      [constraints+`return sign and visits where the number of visits is ${comparison} for that animal. Calculate the aggregate in a subquery.`,
        'sign, visits',`SELECT sign,visits FROM ${table} WHERE ${range} AND visits${operator}(SELECT ${aggregate}(visits) FROM ${table} WHERE ${filter})`],
      [constraints+`return sign and total_visits. Use a window function to show a running sum of visits by watch${windowGroup?' within each '+windowGroup:''}.`,
        'sign, total_visits',`SELECT sign,SUM(visits) OVER(${windowGroup?'PARTITION BY '+windowGroup+' ':''}ORDER BY watch) AS total_visits FROM ${table} WHERE ${range}`,null,['window']],
      [constraints+`use INTERSECT to return ${grouping} values that occur both in this watch range and at signs with two or more visits for the same animal.`,
        grouping,`SELECT ${grouping} FROM ${table} WHERE ${range} INTERSECT SELECT ${grouping} FROM ${table} WHERE ${filter} AND visits>=2`],
    ];
    const [ask,ret,sql,order,must]=tasks[circle-1];
    // An outdoor species is deliberately absent from the farm's resident
    // pool. Append just its eight signs to this isolated exercise.
    const practiceSetup=residents.includes(animal)?fieldData:
      fieldData+'\nINSERT INTO wildlife_signs VALUES\n'+signsFor(animal,residents.length).join(',\n')+';';
    return {id:`tame-${species}-${circle}-${kind}-${watch}`,r:circle,kind:'read',ask,ret,sql,order,must,tables:[table],schemaOnly:true,practiceSetup};
  }
  function at(circle,variant){
    const tasks=rows[circle-1],index=variant%tasks.length;
    const [ask,ret,sql,order,must]=tasks[index];
    const tables=['farm_records','feeding_signs'].filter(table=>sql.includes(table));
    return {id:'profession-'+circle+'-'+index,r:circle,kind:'read',ask,ret,sql,order,must,tables,schemaOnly:true,practiceSetup:data};
  }
  return {data:data+fieldData,at,taming};
})();
if (typeof module!=='undefined') module.exports=FarmTasks;
