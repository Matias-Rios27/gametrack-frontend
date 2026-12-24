// Tipos de sagas que comparten el servidor y la app

export interface SagaGame {
  igdbId: number
  name: string
  releaseDate: string | null
  cover: string | null
  steamAppid: number | null
}

export interface Saga {
  id: string
  name: string
  games: SagaGame[]
}

export interface DetectInput {
  id: string
  title: string
  steamAppid: number | null
}

export interface SagaDetection {
  igdbId: number | null
  saga: { id: string; name: string; position: number | null; total: number } | null
}

// "c" es una serie de IGDB y "f" una franquicia
export const SAGA_ID = /^[cf]\d{1,10}$/

// Juegos que se revisan por petición
export const DETECT_LIMIT = 20
