/**
 * pm2: como arranca Monkeds en el servidor.
 *
 *   cd ~/monkeds-web-next
 *   pm2 start despliegue/ecosystem.config.cjs
 *   pm2 save        # para que vuelva sola cuando reinicies la maquina
 *
 * Despues de cada despliegue:  pm2 reload monkeds-web
 *
 * Es .cjs y no .js a proposito: el package.json del proyecto declara
 * "type": "module" y pm2 lee este archivo con require().
 */
module.exports = {
  apps: [
    {
      // monkeds-web y no monkeds: en el servidor ya hay una app de pm2
      // llamada "monkeds". Dos apps con el mismo nombre se pisan.
      name: 'monkeds-web',

      // CAMBIAR si el proyecto no esta en /home/ubuntu/monkeds-web-next.
      cwd: '/home/ubuntu/monkeds-web-next',

      // Se llama al binario de Next directo y no a "npm run start": npm se
      // queda en medio como proceso padre y se traga las senales, asi que
      // pm2 no puede pararlo ni reiniciarlo limpio.
      script: 'node_modules/next/dist/bin/next',

      // --hostname 127.0.0.1: la aplicacion solo escucha dentro de la
      // maquina. A internet se sale por nginx, nunca directo.
      // El 3100 y no el 3000: en este servidor el 3000 ya lo tiene otra
      // de tus apps de pm2. Si cambias este numero, cambialo tambien en
      // el proxy_pass de despliegue/nginx-monkeds.conf.
      args: 'start --port 3100 --hostname 127.0.0.1',

      // Ruta absoluta a proposito. En este servidor conviven dos versiones
      // de Node: la 20, con la que corren las otras apps de pm2, y la 22,
      // que es la que necesita Monkeds. Poner 'node' a secas lo dejaria a
      // merced de la version que tenga activa nvm en ese momento.
      interpreter: '/home/ubuntu/.nvm/versions/node/v22.23.5/bin/node',
      node_args: '--no-deprecation',

      // Next lee el .env del proyecto al arrancar, asi que aqui solo hace
      // falta decirle que esto es produccion.
      env: { NODE_ENV: 'production' },

      instances: 1,
      exec_mode: 'fork',
      autorestart: true,

      // La maquina es compartida con tomcat y tus otras apps: si Monkeds se
      // desmadra, pm2 la reinicia antes de que el kernel mate algo al azar.
      max_memory_restart: '1200M',

      // Un solo sitio donde mirar cuando algo falla:  pm2 logs monkeds-web
      merge_logs: true,
      time: true,
    },
  ],
}
