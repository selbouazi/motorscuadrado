import web from '../../src/data/negocio.json'

/** El tablero de motos y clientes solo sale cuando la web manda ahí las citas (`citasEnPanel`). Para verlo en la demo: SANITY_STUDIO_TALLER=1. */
export const TALLER = web.citasEnPanel || !!process.env.SANITY_STUDIO_TALLER
