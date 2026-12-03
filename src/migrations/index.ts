import * as migration_20261202_205448_inicial from './20261202_205448_inicial';

export const migrations = [
  {
    up: migration_20261202_205448_inicial.up,
    down: migration_20261202_205448_inicial.down,
    name: '20261202_205448_inicial'
  },
];
