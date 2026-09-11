export const COURSES = [
  { id: 'coctel', label: 'Cóctel', hint: 'Bocados de recepción' },
  { id: 'entrada', label: 'Entrada', hint: 'El primer tiempo en la mesa' },
  { id: 'fondo', label: 'Fondo', hint: 'El plato principal' },
  { id: 'postre', label: 'Postre', hint: 'El cierre' }
]

export const DISH_CATEGORIES = ['meat', 'produce', 'dry', 'dairy']

export const EVENT_TYPES = ['Boda', 'Graduación', 'Gala corporativa', 'Cumpleaños']

export const dishes = [
  {
    id: 'cocktail-clasico',
    name: 'Cóctel clásico',
    kind: 'dish',
    course: 'coctel',
    lines: [
      { itemId: 'salmon', perGuest: 0.06 },
      { itemId: 'cheese', perGuest: 0.05 },
      { itemId: 'lemon', perGuest: 0.02 },
      { itemId: 'butter', perGuest: 0.01 }
    ]
  },
  {
    id: 'cocktail-simple',
    name: 'Cóctel simple',
    kind: 'dish',
    course: 'coctel',
    lines: [
      { itemId: 'cheese', perGuest: 0.04 },
      { itemId: 'flour', perGuest: 0.03 }
    ]
  },
  {
    id: 'cocktail-premium',
    name: 'Cóctel premium',
    kind: 'dish',
    course: 'coctel',
    lines: [
      { itemId: 'salmon', perGuest: 0.09 },
      { itemId: 'beef', perGuest: 0.07 },
      { itemId: 'cheese', perGuest: 0.06 },
      { itemId: 'lemon', perGuest: 0.03 },
      { itemId: 'cream', perGuest: 0.02 }
    ]
  },
  {
    id: 'entrada-ensalada',
    name: 'Ensalada de la casa',
    kind: 'dish',
    course: 'entrada',
    lines: [
      { itemId: 'salad-mix', perGuest: 0.08 },
      { itemId: 'lemon', perGuest: 0.01 },
      { itemId: 'oil', perGuest: 0.01 }
    ]
  },
  {
    id: 'menu-wedding',
    name: 'Lomo vetado con papas',
    kind: 'dish',
    course: 'fondo',
    lines: [
      { itemId: 'beef', perGuest: 0.25 },
      { itemId: 'potato', perGuest: 0.2 },
      { itemId: 'butter', perGuest: 0.03 },
      { itemId: 'cream', perGuest: 0.05 }
    ]
  },
  {
    id: 'menu-graduation',
    name: 'Pollo con arroz',
    kind: 'dish',
    course: 'fondo',
    lines: [
      { itemId: 'chicken', perGuest: 0.22 },
      { itemId: 'rice', perGuest: 0.15 }
    ]
  },
  {
    id: 'menu-gala',
    name: 'Salmón con papas',
    kind: 'dish',
    course: 'fondo',
    lines: [
      { itemId: 'salmon', perGuest: 0.2 },
      { itemId: 'potato', perGuest: 0.18 },
      { itemId: 'lemon', perGuest: 0.05 },
      { itemId: 'cream', perGuest: 0.04 }
    ]
  },
  {
    id: 'menu-birthday',
    name: 'Pollo con papas',
    kind: 'dish',
    course: 'fondo',
    lines: [
      { itemId: 'chicken', perGuest: 0.25 },
      { itemId: 'potato', perGuest: 0.2 },
      { itemId: 'cheese', perGuest: 0.08 }
    ]
  },
  {
    id: 'postre-panqueque',
    name: 'Panqueque con crema',
    kind: 'dish',
    course: 'postre',
    lines: [
      { itemId: 'flour', perGuest: 0.03 },
      { itemId: 'cream', perGuest: 0.05 },
      { itemId: 'butter', perGuest: 0.01 }
    ]
  }
]
