import { EnemyConfig, EnemyId } from '../types/game';

export const ENEMIES_DATA: Record<EnemyId, EnemyConfig> = {
  dark_speaker_zombie: {
    id: 'dark_speaker_zombie',
    name: 'Dark Speaker Zombie',
    title: 'Jefe Sónico Infectado',
    speed: 295,
    jumpForce: 680,
    doubleJumpCooldown: 6,
    color: '#e11d48',
    accentColor: '#fb7185',
    quote: 'Nadie escapará del eco de la oscuridad.',
    skills: [
      {
        key: 'Q',
        name: 'Sierra Cortante',
        description: 'Carga 0.5s y corre a gran velocidad durante 10s. El próximo golpe cuerpo a cuerpo inflige 15 de daño.',
        cooldown: 18,
        actionType: 'chainsaw',
        color: '#f97316',
      },
      {
        key: 'E',
        name: 'Onda Sónica',
        description: 'Pulso radial: de cerca paraliza 2s, empuja y hace 5 de daño; de lejos ralentiza 20% por 4s.',
        cooldown: 14,
        actionType: 'soundwave',
        color: '#ef4444',
      },
      {
        key: 'R',
        name: 'Láser Rojo y Negro',
        description: 'Carga 2s inmóvil y dispara un rayo láser durante 5s que inflige 4 de daño por segundo.',
        cooldown: 24,
        actionType: 'laser',
        color: '#dc2626',
      },
      {
        key: 'F',
        name: 'Agarre Mortal',
        description: 'Atrapa a un sobreviviente cercano por 8s infligiendo 3 de daño por segundo. Se cancela si te paralizan.',
        cooldown: 20,
        actionType: 'grab',
        color: '#be123c',
      },
      {
        key: 'G',
        name: 'Ataque Base',
        description: 'Golpe cuerpo a cuerpo (9 de daño, o 15 con Sierra activa). También con Click Izq / Der. En IA es automático.',
        cooldown: 3,
        actionType: 'basic_attack',
        color: '#f97316',
      },
      {
        key: 'T',
        name: 'Correr',
        description: 'Activa o cancela carrera (+50% vel.). Estamina 10s (recarga 10s). Si se agota: 2s quieto y 3s lento (-80%).',
        cooldown: 10,
        actionType: 'sprint_toggle',
        color: '#10b981',
      },
    ],
  },
  hunter: {
    id: 'hunter',
    name: 'HUNTER',
    title: 'Astro Toilet Híbrido',
    speed: 315,
    jumpForce: 690,
    doubleJumpCooldown: 6,
    color: '#f59e0b',
    accentColor: '#fb923c',
    quote: 'Nadie corre más rápido que el anillo del cosmos.',
    skills: [
      {
        key: 'Q',
        name: 'Aro Astro',
        description:
          'Se agacha y grita lanzando una onda expansiva: de cerca paraliza 3s, empuja y hace 9 de daño; de lejos ralentiza 20% por 4s. Luego acelera por 6s y chocar hace 35 de daño.',
        cooldown: 35,
        actionType: 'astro_ring',
        color: '#f59e0b',
      },
      {
        key: 'E',
        name: 'Garras',
        description:
          'Cerca de un sobreviviente lanza 10 golpes en 3s (5 derecha y 5 izquierda) de 5 de daño cada uno. Se cancela si es aturdido.',
        cooldown: 35,
        actionType: 'hunter_claws',
        color: '#ef4444',
      },
      {
        key: 'R',
        name: 'Vuelo',
        description:
          'Levita hasta el cielo por 15s. Presiona [X] para caer con fuerza y crear una onda que paraliza 2s, hace 10 de daño y empuja (la IA cae sobre un sobreviviente).',
        cooldown: 35,
        actionType: 'hunter_flight',
        color: '#38bdf8',
      },
      {
        key: 'F',
        name: 'Giro',
        description:
          'Carga quieto 3s y hace un gran dash atravesando hasta 3 sobrevivientes (15 de daño). Al 4º lo frena y agarra (10 de daño), lanzándolo hacia otro cercano (15 de daño).',
        cooldown: 40,
        actionType: 'hunter_spin',
        color: '#ea580c',
      },
      {
        key: 'G',
        name: 'Ataque Base',
        description: 'Combo manual de 3 golpes (8 → 12 → 16 + lento 80% 1s). También con Click Izq / Der. En IA es automático.',
        cooldown: 1,
        actionType: 'basic_attack',
        color: '#f59e0b',
      },
      {
        key: 'T',
        name: 'Correr',
        description: 'Activa o cancela carrera (+50% vel.). Estamina 10s (recarga 10s). Si se agota: 2s quieto y 3s lento (-80%).',
        cooldown: 10,
        actionType: 'sprint_toggle',
        color: '#10b981',
      },
    ],
  },
};

export const ALL_ENEMY_IDS: EnemyId[] = ['dark_speaker_zombie', 'hunter'];
