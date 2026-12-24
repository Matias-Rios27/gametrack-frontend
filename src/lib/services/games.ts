import { auth, db } from "../firebase";
import { findOwned } from "@/lib/library";
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  writeBatch,
  type QueryDocumentSnapshot
} from "firebase/firestore";

const JUEGOS_COLLECTION = "juegos";
const USUARIO_JUEGOS_COLLECTION = "usuario_juego";

export interface Juego {
  id?: string;
  titulo: string;
  descripcion?: string;
  portada_url?: string;
  plataforma?: string;
  genero?: string;
  steam_appid?: number | null;
}

export type Estado = 'jugando' | 'pausado' | 'completado' | 'abandonado' | 'pendiente';

export interface UsuarioJuego {
  id?: string;
  id_usuario: string; // Firebase Auth UID
  id_juego: string;
  estado: Estado;
  horas_jugadas?: number;
  progreso?: number;
  juego?: Juego; // populated locally
  fecha_inicio?: string;
  hora_inicio?: string;
  motivo_estado?: string | null;
  steam_appid?: number | null;
  updatedAt?: string;
  createdAt?: string;
  // Posición en la línea de juego
  orden_linea?: number;
  // saga_id sin definir: aún sin revisar; null: sin saga o escrita a mano
  saga_id?: string | null;
  saga_nombre?: string | null;
  saga_orden?: number | null;
  saga_total?: number | null;
  igdb_id?: number | null;
  psn_id?: string | null;
}

export type SagaFields = Pick<UsuarioJuego, "saga_id" | "saga_nombre" | "saga_orden" | "saga_total" | "igdb_id">;

// -- JUEGOS GLOBALES --
export const addGame = async (gameData: Omit<Juego, 'id'>) => {
  const docRef = await addDoc(collection(db, JUEGOS_COLLECTION), gameData);
  return docRef.id;
};

export const getGame = async (gameId: string): Promise<Juego | null> => {
  const docRef = doc(db, JUEGOS_COLLECTION, gameId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Juego;
  }
  return null;
};

export const getAllGames = async (): Promise<Juego[]> => {
  const q = collection(db, JUEGOS_COLLECTION);
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Juego));
};

// -- RESUMEN DEL JUEGO --
// Copia que guardan la colección y la wishlist para listar sin leer cada juego
const SUMMARY_FIELDS = ["titulo", "portada_url", "plataforma", "genero", "steam_appid"] as const;

// Firestore no admite undefined: solo se copian los campos presentes
const toSummary = (game: Juego) =>
  Object.fromEntries(
    SUMMARY_FIELDS.filter((field) => game[field] !== undefined).map((field) => [field, game[field]])
  ) as unknown as Juego;

export const getGameSummary = async (gameId: string) => {
  const game = await getGame(gameId);
  return game ? toSummary(game) : null;
};

// Los documentos antiguos no tienen resumen: se completa la primera vez que se leen
export const withSummaries = <T extends { id?: string; id_juego: string; juego?: Juego }>(
  docs: QueryDocumentSnapshot[]
): Promise<T[]> =>
  Promise.all(
    docs.map(async (docSnap) => {
      const data = { ...(docSnap.data() as T), id: docSnap.id };
      if (data.juego) return data;

      const juego = await getGameSummary(data.id_juego);
      if (!juego) return data;

      // Si no se puede guardar, la lista se muestra igual
      updateDoc(docSnap.ref, { juego }).catch((error) => console.error("No se pudo guardar el resumen del juego", error));
      return { ...data, juego };
    })
  );

// Tras editar un juego se actualizan las copias del usuario
const refreshSummaries = async (gameId: string) => {
  const userId = auth.currentUser?.uid;
  const juego = await getGameSummary(gameId);
  if (!userId || !juego) return;

  const copies = await Promise.all(
    [USUARIO_JUEGOS_COLLECTION, "wishlist"].map((name) =>
      getDocs(query(collection(db, name), where("id_usuario", "==", userId), where("id_juego", "==", gameId)))
    )
  );
  await Promise.all(copies.flatMap((snapshot) => snapshot.docs.map((copy) => updateDoc(copy.ref, { juego }))));
};

// -- RELACION JUEGO - USUARIO --
export const addUserGame = async (userGameData: Omit<UsuarioJuego, 'id'>) => {
  const now = new Date().toISOString();
  const juego = await getGameSummary(userGameData.id_juego);
  const dataToSave = {
    ...userGameData,
    ...(juego && { juego }),
    createdAt: now,
    updatedAt: now
  };
  const docRef = await addDoc(collection(db, USUARIO_JUEGOS_COLLECTION), dataToSave);
  return docRef.id;
};

export const getUserGame = async (userGameId: string): Promise<UsuarioJuego | null> => {
  const docRef = doc(db, USUARIO_JUEGOS_COLLECTION, userGameId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as UsuarioJuego;
    const game = await getGame(data.id_juego);
    return { id: docSnap.id, ...data, juego: game || undefined };
  }
  return null;
};

export const getUserGames = async (userId: string): Promise<UsuarioJuego[]> => {
  const q = query(collection(db, USUARIO_JUEGOS_COLLECTION), where("id_usuario", "==", userId));
  const querySnapshot = await getDocs(q);
  return withSummaries<UsuarioJuego>(querySnapshot.docs);
};

// Quita el juego de la colección del usuario junto con sus entradas de diario
export const deleteUserGame = async (userGameId: string) => {
  const entries = await getDocs(query(collection(db, "diario"), where("id_usuario_juego", "==", userGameId)));
  // El diario se borra primero: las reglas comprueban al dueño a través del juego
  await Promise.all(entries.docs.map((entry) => deleteDoc(entry.ref)));
  await deleteDoc(doc(db, USUARIO_JUEGOS_COLLECTION, userGameId));
};

export const updateUserGameStatus = async (userGameId: string, status: Estado, progress?: number, hours?: number) => {
  const docRef = doc(db, USUARIO_JUEGOS_COLLECTION, userGameId);
  const updateData: any = { 
    estado: status,
    updatedAt: new Date().toISOString()
  };
  if (progress !== undefined) updateData.progreso = progress;
  if (hours !== undefined) updateData.horas_jugadas = hours;
  
  await updateDoc(docRef, updateData);
};

// Guarda el orden de la línea; no toca updatedAt porque reordenar no es actividad
export const saveTimelineOrder = async (userGameIds: string[]) => {
  const batch = writeBatch(db);
  userGameIds.forEach((id, index) => batch.update(doc(db, USUARIO_JUEGOS_COLLECTION, id), { orden_linea: index }));
  await batch.commit();
};

// Pone un juego de la colección en la cola de la línea
export const queueUserGame = async (userGameId: string, position: number) => {
  await updateDoc(doc(db, USUARIO_JUEGOS_COLLECTION, userGameId), {
    estado: "pendiente",
    orden_linea: position,
    updatedAt: new Date().toISOString()
  });
};

// Guarda la saga detectada; no cuenta como actividad
export const saveSagaFields = async (userGameId: string, fields: SagaFields) => {
  await updateDoc(doc(db, USUARIO_JUEGOS_COLLECTION, userGameId), { ...fields });
};

export interface ImportedGame {
  titulo: string;
  portada_url?: string | null;
  plataforma?: string;
  steam_appid?: number | null;
  psn_id?: string | null;
  igdb_id?: number | null;
  horas?: number;
}

// Lleva a la línea un juego de una biblioteca o de una saga, sin duplicarlo
export const importGame = async (userId: string, game: ImportedGame, saga: SagaFields = {}) => {
  const games = await getUserGames(userId);
  const position = games.filter((item) => item.estado === "jugando" || item.estado === "pendiente").length;
  const owned = findOwned(games, { name: game.titulo, steamAppid: game.steam_appid, psnId: game.psn_id, igdbId: game.igdb_id });

  if (owned) {
    if (owned.estado !== "jugando" && owned.estado !== "pendiente") await queueUserGame(owned.id!, position);
    return owned.id!;
  }

  const gameId = await addGame({
    titulo: game.titulo,
    ...(game.portada_url && { portada_url: game.portada_url }),
    ...(game.plataforma && { plataforma: game.plataforma }),
    steam_appid: game.steam_appid ?? null,
  });
  return addUserGame({
    id_usuario: userId,
    id_juego: gameId,
    estado: "pendiente",
    orden_linea: position,
    horas_jugadas: game.horas ?? 0,
    progreso: 0,
    steam_appid: game.steam_appid ?? null,
    ...(game.psn_id && { psn_id: game.psn_id }),
    ...(game.igdb_id && { igdb_id: game.igdb_id }),
    ...saga,
  });
};

// Guarda las horas y el progreso sincronizados desde Steam
export const updateUserGameStats = async (
  userGameId: string,
  stats: { horas_jugadas: number; progreso?: number }
) => {
  const docRef = doc(db, USUARIO_JUEGOS_COLLECTION, userGameId);
  await updateDoc(docRef, { ...stats, updatedAt: new Date().toISOString() });
};

export const updateGameAndUserGame = async (
  userGameId: string, 
  gameId: string, 
  userData: Partial<UsuarioJuego> & any, 
  gameData: Partial<Juego>
) => {
  if (userGameId && Object.keys(userData).length > 0) {
    const userDocRef = doc(db, USUARIO_JUEGOS_COLLECTION, userGameId);
    userData.updatedAt = new Date().toISOString();
    await updateDoc(userDocRef, userData);
  }
  if (gameId && Object.keys(gameData).length > 0) {
    const gameDocRef = doc(db, JUEGOS_COLLECTION, gameId);
    await updateDoc(gameDocRef, gameData);
    await refreshSummaries(gameId);
  }
};
