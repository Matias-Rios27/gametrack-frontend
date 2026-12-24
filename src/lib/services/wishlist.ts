import { db } from "../firebase";
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where 
} from "firebase/firestore";
import { titleKey } from "@/lib/text";
import { Juego, addGame, addUserGame, getGameSummary, getUserGames, withSummaries } from "./games";

const WISHLIST_COLLECTION = "wishlist";

export type Prioridad = 'alta' | 'media' | 'baja';

export interface WishlistItem {
  id?: string;
  id_usuario: string; // Firebase Auth UID
  id_juego: string;
  prioridad: Prioridad;
  juego?: Juego; // populated locally
  createdAt?: string;
}

export const addWishlistItem = async (item: Omit<WishlistItem, 'id'>) => {
  const juego = await getGameSummary(item.id_juego);
  const dataToSave = {
    ...item,
    ...(juego && { juego }),
    createdAt: new Date().toISOString()
  };
  const docRef = await addDoc(collection(db, WISHLIST_COLLECTION), dataToSave);
  return docRef.id;
};

export const getUserWishlist = async (userId: string): Promise<WishlistItem[]> => {
  const q = query(collection(db, WISHLIST_COLLECTION), where("id_usuario", "==", userId));
  const querySnapshot = await getDocs(q);
  return withSummaries<WishlistItem>(querySnapshot.docs);
};

// Añade un juego que aún no está en el catálogo, sin repetirlo en la lista
export const addGameToWishlist = async (
  userId: string,
  game: { titulo: string; portada_url?: string | null; steam_appid?: number | null }
) => {
  const list = await getUserWishlist(userId);
  if (list.some((item) => titleKey(item.juego?.titulo || "") === titleKey(game.titulo))) return;

  const gameId = await addGame({
    titulo: game.titulo,
    ...(game.portada_url && { portada_url: game.portada_url }),
    steam_appid: game.steam_appid ?? null,
  });
  await addWishlistItem({ id_usuario: userId, id_juego: gameId, prioridad: "media" });
};

export const updateWishlistPriority = async (wishlistId: string, priority: Prioridad) => {
  const docRef = doc(db, WISHLIST_COLLECTION, wishlistId);
  await updateDoc(docRef, { prioridad: priority });
};

// Un juego comprado pasa a la colección como pausado y sale de la wishlist
export const moveToLibrary = async (userId: string, item: WishlistItem) => {
  const owned = await getUserGames(userId);
  if (!owned.some((game) => game.id_juego === item.id_juego)) {
    await addUserGame({
      id_usuario: userId,
      id_juego: item.id_juego,
      estado: "pausado",
      horas_jugadas: 0,
      progreso: 0,
      steam_appid: item.juego?.steam_appid ?? null,
    });
  }
  if (item.id) await removeFromWishlist(item.id);
};

export const removeFromWishlist = async (wishlistId: string) => {
  const docRef = doc(db, WISHLIST_COLLECTION, wishlistId);
  await deleteDoc(docRef);
};
