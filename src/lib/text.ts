// Texto sin mayúsculas ni tildes, para buscar
export const normalizeText = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

// Clave para reconocer el mismo título entre Steam, PlayStation e IGDB
export const titleKey = (title: string) => normalizeText(title.replace(/[™®©]/g, "")).replace(/[^a-z0-9]/g, "")
