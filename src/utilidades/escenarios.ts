export interface EscenarioEstudio {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  imageUrl: string;
  isDark: boolean;
}

export const ESCENARIOS_ESTUDIO: readonly EscenarioEstudio[] = [
  {
    id: 'studio-dark',
    name: 'Estudio Pizarra',
    shortName: 'Pizarra',
    subtitle: 'Contraste oscuro para tonos claros',
    imageUrl: '/bg-studio-dark.jpg',
    isDark: true,
  },
  {
    id: 'interior-warm',
    name: 'Sala Travertino',
    shortName: 'Sala',
    subtitle: 'Interior cálido luminoso',
    imageUrl: '/bg-interior-warm.jpg',
    isDark: false,
  },
  {
    id: 'terrace-garden',
    name: 'Terraza Jardín',
    shortName: 'Terraza',
    subtitle: 'Exterior madera y concreto',
    imageUrl: '/bg-terrace-garden.jpg',
    isDark: true,
  },
  {
    id: 'loft-brick',
    name: 'Loft Industrial',
    shortName: 'Loft',
    subtitle: 'Ladrillo, acero y microcemento',
    imageUrl: '/bg-loft-brick.jpg',
    isDark: true,
  },
];

export const FONDOS_MODAL_3D = [
  { id: 'grid-dark', name: 'Estudio', imageUrl: '' },
  ...ESCENARIOS_ESTUDIO.map((e) => ({ id: e.id, name: e.shortName, imageUrl: e.imageUrl })),
] as const;
