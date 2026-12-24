import { auth, db } from "../firebase";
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

export type Estado = 'jugando' | 'pausado' | 'completado' | 'abandonado';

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
}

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
