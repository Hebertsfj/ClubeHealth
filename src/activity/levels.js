export const levels = [
  {name:'Iniciante',color:'#b9c5c1',goals:[]},
  {name:'Bronze',color:'#d28b5b',goals:[['5 km',420],['10 km',480]]},
  {name:'Prata',color:'#c7dceb',goals:[['21,0975 km',420]]},
  {name:'Ouro',color:'#f8d45c',goals:[['42,195 km',420]]},
  {name:'Diamante',color:'#4af0dc',goals:[['5 km',210],['10 km',220],['21,0975 km',235],['42,195 km',250]]},
];

export function runnerLevel(progress) {
  return levels[progress?.level] || levels[0];
}

export function formatPace(seconds) {
  if (seconds == null) return '—';
  const value = Math.round(seconds);
  return Math.floor(value / 60) + ':' + String(value % 60).padStart(2,'0') + '/km';
}
