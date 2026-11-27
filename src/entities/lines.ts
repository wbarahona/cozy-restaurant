// What customers say, in Honduran Spanish, at each moment of their visit.

export const LINES = {
  enter: ['¡Buenas!', '¿Qué hay de rico?', '¡Púchica, qué hambre!', 'Va pues, aquí comemos.', '¡Ideay, qué bonito!'],
  decide: ['Mmm… ¿qué pido, vos?', 'Déjeme ver…', '¿Qué me recomienda?', 'Ay, todo se ve rico…'],
  order: ['¡Una baleada, porfa!', 'Deme una baleada, maje.', '¡Lo de siempre!', 'Una baleada y un fresco.'],
  waiting: ['¿Ya mero?', 'Aquí esperando…', 'Cheque, sin prisa…'],
  impatient: ['¡Ideay! ¿Y mi comida?', '¡Apúrese, maje!', '¿Se le olvidó lo mío?', 'Estarán matando la gallina apenas, de seguro…'],
  eating: ['¡Qué rico, vos!', '¡Macizo!', '¡De rechupete!', 'Mmm… ¡está buenísimo!'],
  happy: ['¡Va pues, aquí vuelvo!', '¡Gracias, macizo!', '¡Bien rico, gracias!'],
  angry: ['¡Me voy, ya me encachimbé!', '¡Qué clase de servicio!'],
  gaveUp: ['Mejor me voy a Baleadas Rápidas…', 'Me voy a Pollo Poder, ahí sí atienden.'],
  knockoff: ['Mmm… no es igualito al original.', 'Se parece… pero no es lo mismo.', 'Ni modo, está pasable.'],
} as const;

export type Moment = keyof typeof LINES;

export const line = (m: Moment): string => {
  const list = LINES[m];
  return list[Math.floor(Math.random() * list.length)];
};
