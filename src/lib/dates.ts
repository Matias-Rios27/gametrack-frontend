// Una fecha "AAAA-MM-DD" se lee como hora local: en UTC mostraría el día anterior
export function parseDate(value: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value)
}

export function formatDate(value: string) {
  const date = parseDate(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" })
}
