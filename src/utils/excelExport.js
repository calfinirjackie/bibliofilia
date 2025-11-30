import * as XLSX from 'xlsx'

/**
 * Traduce el estado de lectura de código a texto legible
 * @param {string} status - Estado de lectura (not_started, in_progress, completed)
 * @returns {string} Estado traducido
 */
const translateStatus = (status) => {
  const statusMap = {
    not_started: 'No iniciado',
    in_progress: 'En curso',
    completed: 'Terminado'
  }
  return statusMap[status] || status
}

/**
 * Traduce el formato del libro de código a texto legible
 * @param {string} format - Formato del libro (FISICO, DIGITAL)
 * @returns {string} Formato traducido
 */
const translateFormat = (format) => {
  const formatMap = {
    FISICO: 'Físico',
    DIGITAL: 'Digital'
  }
  return formatMap[format] || format
}

/**
 * Convierte segundos a formato legible (horas y minutos)
 * @param {number} seconds - Tiempo en segundos
 * @returns {string} Tiempo formateado
 */
const formatTime = (seconds) => {
  if (!seconds || seconds === 0) return '0 min'

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`
  }
  return `${minutes}min`
}

/**
 * Formatea una fecha a formato legible
 * @param {string|Date} date - Fecha a formatear
 * @returns {string} Fecha formateada
 */
const formatDate = (date) => {
  if (!date) return 'N/A'
  try {
    return new Date(date).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (error) {
    return 'N/A'
  }
}

/**
 * Exporta una lista de libros a un archivo Excel (solo información básica del libro)
 * @param {Array} books - Array de libros a exportar
 * @param {string} filename - Nombre del archivo (opcional)
 */
export const exportBooksToExcel = (books, filename) => {
  // Generar nombre del archivo con fecha
  const date = new Date()
  const dateStr = date.toISOString().split('T')[0] // YYYY-MM-DD
  const defaultFilename = `bibliofilia_libros_${dateStr}.xlsx`
  const finalFilename = filename || defaultFilename

  // Preparar los datos para el Excel (solo información básica de libros)
  const excelData = books.map(book => ({
    'Título': book.title || '',
    'Autor': book.author || '',
    'Páginas': book.totalPages || 0,
    'ISBN': book.isbn || 'N/A',
    'Formato': translateFormat(book.format)
  }))

  // Crear el libro de trabajo (workbook)
  const worksheet = XLSX.utils.json_to_sheet(excelData)
  const workbook = XLSX.utils.book_new()

  // Agregar la hoja al libro
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Libros')

  // Ajustar el ancho de las columnas
  const columnWidths = [
    { wch: 40 }, // Título
    { wch: 25 }, // Autor
    { wch: 12 }, // Páginas
    { wch: 18 }, // ISBN
    { wch: 12 }  // Formato
  ]
  worksheet['!cols'] = columnWidths

  // Generar y descargar el archivo
  XLSX.writeFile(workbook, finalFilename)
}

/**
 * Exporta las estadísticas de todas las sesiones de lectura a un archivo Excel
 * @param {Array} sessions - Array de sesiones a exportar
 * @param {string} filename - Nombre del archivo (opcional)
 */
export const exportSessionsToExcel = (sessions, filename) => {
  // Generar nombre del archivo con fecha
  const date = new Date()
  const dateStr = date.toISOString().split('T')[0] // YYYY-MM-DD
  const defaultFilename = `bibliofilia_sesiones_${dateStr}.xlsx`
  const finalFilename = filename || defaultFilename

  // Preparar los datos para el Excel
  const excelData = sessions.map(session => {
    const book = session.book || {}
    const progress = book.totalPages > 0
      ? Math.round((session.currentPage / book.totalPages) * 100)
      : 0

    return {
      'Libro': book.title || '',
      'Autor': book.author || '',
      'Estado': translateStatus(session.status),
      'Páginas Totales': book.totalPages || 0,
      'Página Actual': session.currentPage || 0,
      'Progreso (%)': progress,
      'Tiempo Total': formatTime(session.totalTime),
      'Última Actividad': formatDate(session.updatedAt),
      'Formato': translateFormat(book.format)
    }
  })

  // Crear el libro de trabajo (workbook)
  const worksheet = XLSX.utils.json_to_sheet(excelData)
  const workbook = XLSX.utils.book_new()

  // Agregar la hoja al libro
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sesiones de Lectura')

  // Ajustar el ancho de las columnas
  const columnWidths = [
    { wch: 40 }, // Libro
    { wch: 25 }, // Autor
    { wch: 15 }, // Estado
    { wch: 15 }, // Páginas Totales
    { wch: 15 }, // Página Actual
    { wch: 15 }, // Progreso (%)
    { wch: 18 }, // Tiempo Total
    { wch: 20 }, // Última Actividad
    { wch: 12 }  // Formato
  ]
  worksheet['!cols'] = columnWidths

  // Generar y descargar el archivo
  XLSX.writeFile(workbook, finalFilename)
}

