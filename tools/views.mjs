// Contact sheets and the offline gallery must agree on the order of the tiles.
export const fileName=label=>label.toLowerCase().replaceAll(' ','-')+'.png'
export const views=line=>(line?[
  ['Cerro Alegre',2],['Galos',62],['Templeman',197],['Stair gap',205,'chase'],
  ['Pasaje Templeman',348],['Gallery',362],['Drop',388,'chase'],['Pasaje Gálvez',447],
  ['Hairpin',515,'chase'],['Fischer',547],['Urriola',597,'chase'],['Prat',711],
  ['Roof gap',733,'chase'],['Ramos',861],['Leap',915,'drone'],['Plaza Sotomayor',974]
]:[
  ['Cerro Cárcel',2],['Chute',28],['The gap',103],['Through the house',126],
  ['Drop',148,'chase'],['Bocaccio',225],['Manzano',359,'drone'],['Pérez',476],
  ['Bus',834,'chase'],['Cumming',933],['Bismarck',1095],['Aquiles Reed',1241,'chase'],
  ['Atahualpa',1323],['Container',1529,'chase'],['Whale tail',1616],['Aníbal Pinto',1695]
])
