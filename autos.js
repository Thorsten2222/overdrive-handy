// Gezeichnete Autos von oben, Front nach oben, 60 x 120. Die Farbe kommt aus --c. Angelehnt, keine Nachbildung.
(()=>{
const G='#0c1015',rad=(x,y,h=20)=>`<rect x="${x}" y="${y}" width="9" height="${h}" rx="3" fill="#08090b"/>`;
const vier=(v=18,h=80)=>rad(2,v)+rad(49,v)+rad(1,h,23)+rad(50,h,23);
const k=(d,x='')=>`<path d="${d}" fill="var(--c)" stroke="#0008" stroke-width="1.2" ${x}/>`;
const dunkel=(d,o=.28)=>`<path d="${d}" fill="#000" opacity="${o}"/>`,hell=(d,o=.32)=>`<path d="${d}" fill="#fff" opacity="${o}"/>`,glas=d=>`<path d="${d}" fill="${G}"/>`;
const licht=(l,r)=>`<path d="${l}" fill="#fff8dc"/><path d="${r}" fill="#ff2f2f"/>`;
const F={
8:vier()+k('M30 4C43 4 50 9 52 22L50 44C49 54 54 66 55 80L53 107Q50 115 40 116L20 116Q10 115 7 107L5 80C6 66 11 54 10 44L8 22C10 9 17 4 30 4Z')
 +hell('M27 6h6l2 34h-10z')+dunkel('M10 60Q16 76 14 104L7 106 5 80ZM50 60Q44 76 46 104L53 106 55 80Z')+glas('M17 50Q30 39 43 50L40 63Q30 58 20 63Z')+glas('M20 67h20l-2 19h-16z')+dunkel('M21 92h18v3h-18zM21 98h18v3h-18z',.5)
 +licht('M12 15l9-6-3 9-7 4zM48 15l-9-6 3 9 7 4z','M10 111h12v3h-11zM38 111h12l-1 3h-11z'),
9:vier(20,82)+k('M20 5L26 12 34 12 40 5 51 17 53 42 47 57 56 76 54 109 43 117 17 117 6 109 4 76 13 57 7 42 9 17Z')
 +dunkel('M20 5L26 12 24 44 13 57 7 42 9 17ZM40 5L34 12 36 44 47 57 53 42 51 17Z',.22)+glas('M18 53L30 44 42 53 39 68 30 63 21 68Z')+glas('M22 72h16l3 22-11 8-11-8z')+hell('M29 14h2v28h-2z')
 +dunkel('M4 104h52v7l-13 6h-26l-13-6z',.45)+licht('M11 19l9-9 2 6-10 9zM49 19l-9-9-2 6 10 9z','M8 107l12 5v3l-12-5zM52 107l-12 5v3l12-5z'),
10:vier(16,78)+k('M30 3Q38 3 41 9L52 14 53 34 45 46 48 62 55 74 54 100 47 106 13 106 6 100 5 74 12 62 15 46 7 34 8 14 19 9Q22 3 30 3Z')
 +hell('M24 6h4v96h-4zM32 6h4v96h-4z',.4)+glas('M20 48Q30 40 40 48L42 66Q30 74 18 66Z')+dunkel('M20 78h20l-3 22h-14z',.45)+hell('M23 82h14v2h-14zM23 88h14v2h-14zM24 94h12v2h-12z',.25)
 +k('M4 107h52v9h-52z')+dunkel('M4 112h52v4h-52z')+licht('M10 17l7-4v7l-7 5zM50 17l-7-4v7l7 5z','M8 103h9v3h-9zM43 103h9v3h-9z'),
12:vier(17,81)+k('M12 6L24 4 27 14 33 14 36 4 48 6 54 20 54 48 49 58 55 70 55 106 47 116 13 116 5 106 5 70 11 58 6 48 6 20Z')
 +dunkel('M14 24h32l-3 16h-26z',.3)+hell('M12 6L24 4 26 11 11 18ZM48 6L36 4 34 11 49 18Z',.25)+glas('M15 48L45 48 41 63 19 63Z')+glas('M18 67h24l2 18h-28z')+k('M20 68h20l1 13h-22z')+dunkel('M16 90h28v16h-28z',.45)+hell('M19 94h22v2h-22zM19 100h22v2h-22z',.3)
 +licht('M8 21l10-4v4l-10 5zM52 21l-10-4v4l10 5z','M7 107l11 4v3l-9-2zM53 107l-11 4v3l9-2z'),
15:rad(3,10,17)+rad(48,10,17)+rad(3,58,17)+rad(48,58,17)+rad(3,94,20)+rad(48,94,20)+k('M14 4Q30 0 46 4L50 12 50 36 10 36 10 12Z')
 +glas('M14 14Q30 8 46 14L43 22 17 22Z')+hell('M17 25h26v8h-26z',.25)+dunkel('M22 36h16v6h-16z',.7)+k('M8 41h44v74q0 3-3 3h-38q-3 0-3-3z')+dunkel('M8 41h7v77h-4q-3 0-3-3zM52 41h-7v77h4q3 0 3-3z',.25)
 +hell('M19 48h22v3h-22zM19 60h22v3h-22zM19 72h22v3h-22zM19 84h22v3h-22zM19 96h22v3h-22zM19 108h22v3h-22z',.28)+licht('M13 5l8-2v4l-8 2zM47 5l-8-2v4l8 2z','M10 114h9v3h-8zM41 114h9l-1 3h-8z'),
18:rad(1,16,24)+rad(50,16,24)+rad(1,82,24)+rad(50,82,24)+k('M10 8L16 4 44 4 50 8 53 36 53 112 48 117 12 117 7 112 7 36Z')+dunkel('M13 2h34v6h-34z',.6)+dunkel('M17 12h26v22h-26z',.16)+hell('M20 14h3v18h-3zM37 14h3v18h-3z',.3)
 +glas('M12 41Q30 35 48 41L45 52H15Z')+k('M15 52h30v18h-30z','stroke="none"')+glas('M11 46l3 7v17h-3zM49 46l-3 7v17h3zM16 71h28v5h-28z')+dunkel('M13 80h34v32h-34z',.62)+hell('M18 82h2v28h-2zM26 82h2v28h-2zM33 82h2v28h-2zM40 82h2v28h-2z',.13)
 +hell('M18 54h4v3h-4zM28 54h4v3h-4zM38 54h4v3h-4z',.75)+licht('M9 10l7-3v5l-7 3zM51 10l-7-3v5l7 3z','M8 111h5v5l-4-2zM52 111h-5v5l4-2z'),
0:vier(18,82)+k('M11 7Q30 2 49 7L53 16 52 60 54 78 53 110Q52 116 45 117L15 117Q8 116 7 110L6 78 8 60 7 16Z')
 +dunkel('M13 12h34l-2 30h-30z',.12)+dunkel('M23 20h14v16h-14z',.55)+hell('M21 8h4v36h-4zM35 8h4v36h-4zM21 98h4v18h-4zM35 98h4v18h-4z',.55)+glas('M12 48Q30 41 48 48L44 61H16Z')+k('M16 61h28v22h-28z','stroke="none"')+glas('M16 84h28l3 11H13Z')+glas('M11 53l3 10v18l-3 6zM49 53l-3 10v18l3 6z')
 +licht('M10 9l10-2v4l-10 2zM50 9l-10-2v4l10 2z','M9 112h16v3h-13zM35 112h16l-3 3h-13z')};
F[11]=F[14]=F[10];F[16]=F[17]=F[15];
window.autoBild=m=>`<svg viewBox="0 0 60 120" aria-hidden="true">${F[m]||F[0]}</svg>`;
})();
