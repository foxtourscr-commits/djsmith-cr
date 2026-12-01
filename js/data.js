/* =====================================================================
   Configuracion, reels y datos de respaldo.
   Si Supabase no responde, el sitio funciona igual con SEED.
   ===================================================================== */

window.SMITH_CONFIG = {
  supabaseUrl: "https://hdikgthuxtyplhhnexlm.supabase.co",
  supabaseKey: "sb_publishable_49gXpTJKcXx-tEETRIY0iA_N4TJU05A",
  whatsapp: "50686603177",
  // Video de fondo del hero. El archivo propio tiene prioridad; YouTube
  // queda de respaldo y se descarta solo si el titular bloquea la
  // reproduccion incrustada (es el caso de ib4DD5vpxYU, error 150).
  heroVideoArchivo: "",        // p. ej. "video/hero.mp4"
  heroVideo: "ib4DD5vpxYU",

  /* Mix que suena al entrar. El navegador no deja arrancar audio solo:
     el boton del preloader es el gesto que lo habilita. */
  mixEntrada: {
    titulo: "Turn Up · Dancehall",
    url: "https://soundcloud.com/djsmith_cr/dj-smith-turn-up-dancehall-20082012-mixtape"
  }
};

/* Reels reales de su Instagram. El codigo arma tanto la portada como el
   embed que se reproduce al tocar play. */
window.SMITH_REELS = [
  { code: "Dd7V15JJt9Q", titulo: "Así va a sonar Costa Rica" },
  { code: "Db4QbQxx7Af", titulo: "Tun Up Riddim" },
  { code: "DeN3Vwlx12s", titulo: "A todo pulmón" },
  { code: "Df8HQVjTNQV", titulo: "Lit Reggae Night" },
  { code: "DeyA9nDRP0a", titulo: "En cabina" },
  { code: "DfVpQE1SLf6", titulo: "Fin de la travesía" },
  { code: "DdAZ83NhcrK", titulo: "Entre tanda y tanda" },
  { code: "DehQwgwvFRI", titulo: "De camino al show" }
];

window.SMITH_SEED = {

  /* Mixtapes publicadas en SoundCloud */
  mixes: [
    { titulo: "Turn Up",        descripcion: "Dancehall 2008 / 2012", plays: 204000,
      url: "https://soundcloud.com/djsmith_cr/dj-smith-turn-up-dancehall-20082012-mixtape" },
    { titulo: "Kill The Pitch", descripcion: "90's Dancehall", plays: null,
      url: "https://soundcloud.com/djsmith_cr/kill-the-pitch-90s-dancehall" },
    { titulo: "4nicate",        descripcion: "Dancehall · Slow Wine", plays: 10600,
      url: "https://soundcloud.com/djsmith_cr" }
  ],

  /* Vacio a proposito: la agenda real se carga desde Supabase.
     Mejor un estado vacio honesto que fechas inventadas. */
  shows: []
};
