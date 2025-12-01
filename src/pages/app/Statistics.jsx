import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

/**
 * COMPONENTE Statistics
 *
 * Este componente muestra las estadísticas de lectura del usuario.
 * Incluye:
 * - Tiempo total de lectura
 * - Cantidad de libros por estado (no iniciados, en progreso, completados)
 * - Distribución de libros por formato (físico vs digital)
 * - Gráficos de tiempo de lectura por libro
 * - Listado de libros más leídos
 * - Actividad reciente
 */
function Statistics() {
  // ============================================================
  // ESTADOS DEL COMPONENTE
  // ============================================================

  // stats: Objeto que contiene todas las estadísticas calculadas
  // Ejemplo: { totalReadingTime: 3600, booksCompleted: 5, booksInProgress: 2, ... }
  const [stats, setStats] = useState(null)

  // sessions: Array con todas las sesiones de lectura del usuario
  // Cada sesión representa un período de tiempo que el usuario dedicó a leer un libro
  const [sessions, setSessions] = useState([])

  // isLoading: Indica si estamos cargando los datos
  // Mientras sea true, mostramos un spinner de carga
  const [isLoading, setIsLoading] = useState(true)

  // error: Mensaje de error para mostrar al usuario si algo falla
  const [error, setError] = useState('')

  // ============================================================
  // EFECTOS (HOOKS)
  // ============================================================

  /**
   * useEffect se ejecuta cuando el componente se monta (carga por primera vez)
   * El array vacío [] significa que solo se ejecuta una vez al inicio
   * Aquí llamamos a loadData() para cargar todas las estadísticas
   */
  useEffect(() => {
    loadData()
  }, [])

  // ============================================================
  // FUNCIÓN PRINCIPAL DE CARGA DE DATOS
  // ============================================================

  /**
   * loadData - Función principal que carga todos los datos necesarios para las estadísticas
   *
   * Esta función hace lo siguiente:
   * 1. Obtiene el usuario actual del localStorage
   * 2. Carga los libros del usuario desde la API
   * 3. Carga las sesiones de lectura desde la API
   * 4. Combina ambos datos para calcular las estadísticas
   * 5. Actualiza los estados con los resultados
   *
   * Se ejecuta automáticamente cuando el componente se monta
   */
  const loadData = async () => {
    // Activar el indicador de carga
    setIsLoading(true)
    setError('')

    try {
      // ============================================================
      // PASO 1: Validar que el usuario esté autenticado
      // ============================================================

      // Obtener el usuario del localStorage
      // El localStorage es como una "caja" en el navegador donde guardamos datos
      // En este caso, guardamos la info del usuario cuando inició sesión
      const user = JSON.parse(localStorage.getItem('bibliofilia_user'))

      // Si no hay usuario o no tiene ID, no podemos continuar
      if (!user || !user.id) {
        setError('Usuario no encontrado en sesión')
        setIsLoading(false)
        return
      }

      // ============================================================
      // PASO 2: Cargar libros y sesiones en paralelo
      // ============================================================

      // Llamamos a la API para obtener los libros del usuario
      // getUserBooksByUserId hace una petición GET a: /libro/usuarios/{idUsuario}
      const booksResult = await booksService.getUserBooksByUserId(user.id)

      // Llamamos a la API para obtener las sesiones de lectura
      // getUserSessions hace una petición GET a: /sesion-lectura/usuario/{idUsuario}
      const sessionsResult = await booksService.getUserSessions()

      // ============================================================
      // PASO 3: Guardar las sesiones en el estado
      // ============================================================

      // Si las sesiones se cargaron correctamente, las guardamos
      // Esto lo usamos luego para los gráficos de tiempo de lectura
      if (sessionsResult.success) {
        setSessions(sessionsResult.data)
      }

      // ============================================================
      // PASO 4: Calcular estadísticas combinando libros y sesiones
      // ============================================================

      // Solo calculamos estadísticas si ambas peticiones fueron exitosas
      if (booksResult.success && sessionsResult.success) {
        const books = booksResult.data
        const sessionsList = sessionsResult.data

        // -----------------------------------------------------------
        // 4.1: Enriquecer libros con información de sesiones
        // -----------------------------------------------------------

        // Crear un mapa (diccionario) que relaciona cada libro con su sesión
        // Formato: { idLibro: sesion }
        // Ejemplo: { 1: { status: 'in_progress', currentPage: 50 }, 2: { status: 'completed' } }
        const bookSessionMap = {}
        sessionsList.forEach(session => {
          bookSessionMap[session.book.id] = session
        })

        // Combinar la información de libros con la de sesiones
        // Si un libro tiene sesión, tomamos su estado de ahí
        // Si no tiene sesión, significa que no lo ha empezado a leer
        const enrichedBooks = books.map(book => {
          const session = bookSessionMap[book.id]

          if (session) {
            // Si hay sesión, usamos su estado y página actual
            return {
              ...book,
              readingStatus: session.status,
              currentPage: session.currentPage
            }
          }

          // Si no hay sesión, el libro no ha sido iniciado
          return {
            ...book,
            readingStatus: 'not_started',
            currentPage: 0
          }
        })

        // -----------------------------------------------------------
        // 4.2: Contar libros por estado de lectura
        // -----------------------------------------------------------

        // Usar filter() para contar cuántos libros hay en cada estado
        // not_started: El usuario no ha empezado a leerlo
        const booksNotStarted = enrichedBooks.filter(b => b.readingStatus === 'not_started').length

        // in_progress: El usuario está leyendo el libro actualmente
        const booksInProgress = enrichedBooks.filter(b => b.readingStatus === 'in_progress').length

        // completed: El usuario terminó de leer el libro
        const booksCompleted = enrichedBooks.filter(b => b.readingStatus === 'completed').length

        // -----------------------------------------------------------
        // 4.3: Contar libros por formato
        // -----------------------------------------------------------

        // Separar entre libros físicos (papel) y digitales (ebook, PDF, etc.)
        const physicalBooks = enrichedBooks.filter(b => b.format && b.format.toLowerCase() === 'fisico').length
        const digitalBooks = enrichedBooks.filter(b => b.format && b.format.toLowerCase() === 'digital').length

        // -----------------------------------------------------------
        // 4.4: Calcular tiempo total de lectura
        // -----------------------------------------------------------

        // Sumar el tiempo de todas las sesiones
        // reduce() es como un "acumulador" que va sumando valores
        // totalTime viene en segundos desde la API
        const totalReadingTime = sessionsList.reduce((total, session) => {
          return total + (session.totalTime || 0)
        }, 0)

        // -----------------------------------------------------------
        // 4.5: Calcular libros más leídos
        // -----------------------------------------------------------

        // Agrupar sesiones por libro y sumar sus tiempos
        // Un libro puede tener múltiples sesiones (leerlo en varios días)
        const bookReadingTimes = {}

        sessionsList.forEach(session => {
          const bookId = session.book.id

          // Si es la primera vez que vemos este libro, crear entrada
          if (!bookReadingTimes[bookId]) {
            bookReadingTimes[bookId] = {
              id: bookId,
              title: session.book.title,
              author: session.book.author,
              totalReadingTime: 0
            }
          }

          // Sumar el tiempo de esta sesión al tiempo total del libro
          bookReadingTimes[bookId].totalReadingTime += (session.totalTime || 0)
        })

        // Convertir el objeto a array, ordenar por tiempo y tomar los top 5
        const mostReadBooks = Object.values(bookReadingTimes)
          .sort((a, b) => b.totalReadingTime - a.totalReadingTime)
          .slice(0, 5)

        // -----------------------------------------------------------
        // 4.6: Calcular actividad reciente
        // -----------------------------------------------------------

        // Tomar las últimas sesiones y ordenarlas por fecha
        const recentActivity = sessionsList
          .map(session => ({
            bookTitle: session.book.title,
            sessionTime: session.totalTime || 0,
            date: session.updatedAt || session.startDate
          }))
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 10)

        // -----------------------------------------------------------
        // 4.7: Construir objeto final de estadísticas
        // -----------------------------------------------------------

        // Guardar todas las estadísticas calculadas en un solo objeto
        const calculatedStats = {
          totalReadingTime,
          booksNotStarted,
          booksInProgress,
          booksCompleted,
          formatDistribution: {
            physical: physicalBooks,
            digital: digitalBooks
          },
          mostReadBooks,
          recentActivity
        }

        // Actualizar el estado con las estadísticas calculadas
        setStats(calculatedStats)
      } else {
        // Si alguna petición falló, mostrar error
        setError('Error al cargar los datos')
      }

    } catch (error) {
      // Si hay cualquier error de conexión o en el proceso, mostrarlo
      console.error('Load statistics error:', error)
      setError('Error al cargar las estadísticas')
    } finally {
      // Siempre desactivar el indicador de carga, haya error o no
      setIsLoading(false)
    }
  }

  // ============================================================
  // FUNCIONES AUXILIARES DE FORMATO Y CÁLCULO
  // ============================================================

  /**
   * formatTimeForDisplay - Convierte segundos a un formato legible
   *
   * Transforma el tiempo de lectura de segundos a un formato más amigable:
   * - 0 segundos -> "0 min"
   * - Menos de 60 segundos -> "1 min" (redondeamos hacia arriba)
   * - 60-3599 segundos -> "X min"
   * - 3600+ segundos -> "Xh Ymin"
   *
   * @param {number} seconds - Tiempo en segundos
   * @returns {string} Tiempo formateado como texto
   *
   * Ejemplos:
   * - formatTimeForDisplay(0) -> "0 min"
   * - formatTimeForDisplay(45) -> "1 min"
   * - formatTimeForDisplay(150) -> "2 min"
   * - formatTimeForDisplay(3720) -> "1h 2min"
   */
  const formatTimeForDisplay = (seconds) => {
    // Si no hay segundos o es 0, mostrar 0 minutos
    if (!seconds || seconds === 0) return '0 min'

    // Si es menos de 60 segundos, mostramos al menos 1 minuto
    // (para que el usuario vea que sí leyó algo)
    if (seconds < 60) return '1 min'

    // Calcular horas y minutos
    const hours = Math.floor(seconds / 3600)        // 3600 segundos = 1 hora
    const minutes = Math.floor((seconds % 3600) / 60) // El resto convertido a minutos

    // Si hay horas, mostrar formato "Xh Ymin"
    if (hours > 0) {
      return `${hours}h ${minutes}min`
    }

    // Si no hay horas, solo mostrar minutos
    return `${minutes}min`
  }

  /**
   * calculateTotalReadingTime - Suma el tiempo total de todas las sesiones
   *
   * Esta función recorre todas las sesiones del usuario y suma
   * el campo totalTime de cada una (que viene en segundos)
   *
   * @returns {number} Tiempo total en segundos
   *
   * Caso de uso: Se usa para mostrar el tiempo total de lectura
   * en el gráfico grande y en la tarjeta principal de estadísticas
   */
  const calculateTotalReadingTime = () => {
    // Si no hay sesiones, retornar 0
    if (!sessions || sessions.length === 0) return 0

    // Usar reduce para sumar todos los tiempos
    // reduce es como un "acumulador" que va sumando valores uno por uno
    return sessions.reduce((total, session) => {
      return total + (session.totalTime || 0)
    }, 0) // El 0 es el valor inicial del acumulador
  }

  /**
   * processTimeByBook - Procesa las sesiones para crear datos para el gráfico de barras
   *
   * Esta función:
   * 1. Agrupa todas las sesiones por libro
   * 2. Suma el tiempo total de cada libro
   * 3. Convierte los segundos a minutos para el gráfico
   * 4. Ordena los libros de mayor a menor tiempo
   * 5. Toma solo los top 10
   *
   * @returns {Array} Array de objetos con formato:
   *   [{ title: "Libro", tiempoMinutos: 120, tiempoDisplay: "2h 0min" }]
   *
   * Este array es el que usa el componente BarChart de recharts
   */
  const processTimeByBook = () => {
    // Si no hay sesiones, retornar array vacío
    if (!sessions || sessions.length === 0) return []

    // Crear un objeto para agrupar tiempos por libro
    // Formato: { idLibro: { title: "...", tiempo: segundos } }
    const bookTimes = {}

    // Recorrer todas las sesiones y agruparlas por libro
    sessions.forEach(session => {
      const bookId = session.book.id
      const bookTitle = session.book.title
      const time = session.totalTime || 0

      // Si es la primera vez que vemos este libro, crear la entrada
      if (!bookTimes[bookId]) {
        bookTimes[bookId] = {
          title: bookTitle,
          tiempo: 0
        }
      }

      // Sumar el tiempo de esta sesión al tiempo total del libro
      bookTimes[bookId].tiempo += time
    })

    // Convertir el objeto a array y procesarlo para el gráfico
    const data = Object.values(bookTimes)
      .map(book => ({
        ...book,
        // Convertir segundos a minutos para el eje Y del gráfico
        // Si es menos de 60 segundos, mostramos 1 minuto mínimo
        tiempoMinutos: book.tiempo < 60 ? 1 : Math.floor(book.tiempo / 60),
        // Guardar también el formato legible para el tooltip
        tiempoDisplay: formatTimeForDisplay(book.tiempo)
      }))
      // Ordenar de mayor a menor tiempo
      .sort((a, b) => b.tiempo - a.tiempo)
      // Tomar solo los primeros 10 libros
      .slice(0, 10)

    return data
  }

  /**
   * getFormatPercentage - Calcula el porcentaje de libros por formato
   *
   * @param {string} format - 'physical' o 'digital'
   * @returns {number} Porcentaje redondeado (0-100)
   *
   * Ejemplo: Si tengo 7 libros físicos y 3 digitales:
   * - getFormatPercentage('physical') -> 70
   * - getFormatPercentage('digital') -> 30
   */
  const getFormatPercentage = (format) => {
    // Si no hay estadísticas, retornar 0
    if (!stats || !stats.formatDistribution) return 0

    // Calcular el total de libros sumando físicos y digitales
    const total = stats.formatDistribution.physical + stats.formatDistribution.digital

    // Si no hay libros, evitar división por cero
    if (total === 0) return 0

    // Calcular y redondear el porcentaje
    return Math.round((stats.formatDistribution[format] / total) * 100)
  }

  // ============================================================
  // PREPARAR DATOS PARA EL RENDERIZADO
  // ============================================================

  // Calcular el tiempo total (se usa en varios lugares de la UI)
  const totalReadingTime = calculateTotalReadingTime()

  // Procesar datos para el gráfico de barras
  const timeByBookData = processTimeByBook()

  // Colores para las barras del gráfico (uno por cada libro)
  const COLORS = ['#0d6efd', '#6610f2', '#6f42c1', '#d63384', '#dc3545', '#fd7e14', '#ffc107', '#198754', '#20c997', '#0dcaf0']

  // ============================================================
  // RENDERIZADO CONDICIONAL - ESTADO DE CARGA
  // ============================================================

  /**
   * Si isLoading es true, mostramos un spinner de carga
   * Esto se muestra mientras se están cargando los datos de la API
   */
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }


  // ============================================================
  // RENDERIZADO PRINCIPAL
  // ============================================================

  /**
   * La página de estadísticas se divide en varias secciones:
   *
   * 1. Header con título y descripción
   * 2. Alerta de error (si hubo algún problema)
   * 3. Tarjetas principales con las 4 estadísticas más importantes
   * 4. Gráficos de sesiones de lectura
   * 5. Distribución por formato y libros más leídos
   * 6. Actividad reciente (timeline)
   * 7. Estado vacío (si no hay datos)
   */
  return (
    <div className="statistics py-4">
      <div className="container-fluid">
        {/* ========================================== */}
        {/* HEADER - Título y descripción */}
        {/* ========================================== */}
        <div className="row mb-4">
          <div className="col-12">
            <h1 className="h2 mb-1">Estadísticas de lectura</h1>
            <p className="text-muted mb-0">
              Resumen de tu actividad y progreso
            </p>
          </div>
        </div>

        {/* ========================================== */}
        {/* ALERTA DE ERROR */}
        {/* Solo se muestra si la variable 'error' tiene algún mensaje */}
        {/* ========================================== */}
        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {/* ========================================== */}
        {/* CONTENIDO PRINCIPAL */}
        {/* Solo se muestra si stats tiene datos */}
        {/* ========================================== */}
        {stats ? (
          <React.Fragment>
            {/* ========================================== */}
            {/* TARJETAS PRINCIPALES DE ESTADÍSTICAS */}
            {/* Son 4 tarjetas en una fila que muestran los números más importantes */}
            {/* ========================================== */}
            <div className="row mb-5">
              {/* Tarjeta 1: Tiempo total de lectura */}
              {/* Muestra cuánto tiempo en total ha dedicado el usuario a leer */}
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-primary mb-2">
                      <i className="bi-clock-history display-4"></i>
                    </div>
                    {/* Usar formatTimeForDisplay para mostrar tiempo en formato legible */}
                    <h3 className="h2 mb-1 text-primary">{formatTimeForDisplay(stats.totalReadingTime)}</h3>
                    <p className="text-muted mb-0">Tiempo total de lectura</p>
                  </div>
                </div>
              </div>
              
              {/* Tarjeta 2: Libros no iniciados */}
              {/* Muestra cuántos libros tiene el usuario pero no ha empezado a leer */}
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-secondary mb-2">
                      <i className="bi-book display-4"></i>
                    </div>
                    <h3 className="h2 mb-1 text-secondary">{stats.booksNotStarted || 0}</h3>
                    <p className="text-muted mb-0">Libros no iniciados</p>
                  </div>
                </div>
              </div>
              
              {/* Tarjeta 3: Libros en curso */}
              {/* Muestra cuántos libros está leyendo actualmente el usuario */}
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-primary mb-2">
                      <i className="bi-book-half display-4"></i>
                    </div>
                    <h3 className="h2 mb-1 text-primary">{stats.booksInProgress || 0}</h3>
                    <p className="text-muted mb-0">Libros en curso</p>
                  </div>
                </div>
              </div>
              
              {/* Tarjeta 4: Libros terminados */}
              {/* Muestra cuántos libros ha completado el usuario */}
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-secondary mb-2">
                      <i className="bi-check-circle display-4"></i>
                    </div>
                    <h3 className="h2 mb-1 text-secondary">{stats.booksCompleted || 0}</h3>
                    <p className="text-muted mb-0">Libros terminados</p>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================== */}
            {/* SECCIÓN DE GRÁFICOS DE SESIONES DE LECTURA */}
            {/* ========================================== */}
            <div className="row mb-5">
              {/* ========================================== */}
              {/* GRÁFICO 1: Tiempo Total de Lectura */}
              {/* Muestra el tiempo acumulado de todas las sesiones en un display grande */}
              {/* ========================================== */}
              <div className="col-12 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Tiempo Total de Lectura</h2>
                    <small className="text-muted">Suma de todas tus sesiones de lectura</small>
                  </div>
                  <div className="card-body">
                    {/* Si hay sesiones, mostrar el tiempo total */}
                    {totalReadingTime > 0 ? (
                      <div className="text-center py-4">
                        <div className="mb-3">
                          <i className="bi-stopwatch display-1 text-primary"></i>
                        </div>
                        {/* Número grande con el tiempo total */}
                        <h3 className="display-3 fw-bold text-primary mb-2">
                          {formatTimeForDisplay(totalReadingTime)}
                        </h3>
                        {/* Texto debajo indicando cuántas sesiones hay */}
                        <p className="text-muted">
                          {sessions.length} {sessions.length === 1 ? 'sesión registrada' : 'sesiones registradas'}
                        </p>
                      </div>
                    ) : (
                      /* Si no hay sesiones, mostrar estado vacío */
                      <div className="text-center py-5">
                        <div className="text-muted mb-3">
                          <i className="bi-stopwatch fs-1 opacity-25"></i>
                        </div>
                        <p className="text-muted">No hay sesiones de lectura registradas aún</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ========================================== */}
              {/* GRÁFICO 2: Tiempo por Libro */}
              {/* Gráfico de barras que muestra cuánto tiempo le ha dedicado a cada libro */}
              {/* ========================================== */}
              <div className="col-12 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Tiempo de Lectura por Libro</h2>
                    <small className="text-muted">Distribución de tu tiempo entre diferentes libros</small>
                  </div>
                  <div className="card-body">
                    {/* Solo mostrar gráfico si hay datos */}
                    {timeByBookData.length > 0 ? (
                      /* ResponsiveContainer hace que el gráfico se adapte al tamaño de la pantalla */
                      <ResponsiveContainer width="100%" height={400}>
                        {/* BarChart es el componente de gráfico de barras de recharts */}
                        <BarChart
                          data={timeByBookData}
                          margin={{ top: 20, right: 30, left: 20, bottom: 100 }}
                        >
                          {/* CartesianGrid agrega la cuadrícula de fondo */}
                          <CartesianGrid strokeDasharray="3 3" />

                          {/* XAxis: Eje horizontal con los nombres de los libros */}
                          {/* Los rotamos 45 grados para que quepan mejor */}
                          <XAxis
                            dataKey="title"
                            angle={-45}
                            textAnchor="end"
                            height={150}
                            interval={0}
                            tick={{ fontSize: 12 }}
                          />

                          {/* YAxis: Eje vertical con los minutos */}
                          <YAxis
                            label={{ value: 'Minutos', angle: -90, position: 'insideLeft' }}
                          />

                          {/* Tooltip: Cuadro que aparece al hacer hover sobre una barra */}
                          {/* Personalizado para mostrar el tiempo en formato legible */}
                          <Tooltip
                            formatter={(value, name, props) => [props.payload.tiempoDisplay, 'Tiempo']}
                            labelFormatter={(label) => `Libro: ${label}`}
                          />

                          <Legend />

                          {/* Bar: Las barras del gráfico */}
                          <Bar
                            dataKey="tiempoMinutos"
                            name="Tiempo de lectura"
                            fill="#0d6efd"
                          >
                            {/* Cada barra tiene un color diferente del array COLORS */}
                            {timeByBookData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      /* Estado vacío si no hay datos para el gráfico */
                      <div className="text-center py-5">
                        <div className="text-muted mb-3">
                          <i className="bi-bar-chart fs-1 opacity-25"></i>
                        </div>
                        <p className="text-muted">No hay datos de tiempo por libro disponibles</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================== */}
            {/* FILA CON DOS TARJETAS: Distribución por formato y Libros más leídos */}
            {/* ========================================== */}
            <div className="row">
              {/* ========================================== */}
              {/* TARJETA 1: Distribución por formato */}
              {/* Muestra cuántos libros físicos vs digitales tiene el usuario */}
              {/* ========================================== */}
              <div className="col-lg-6 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Distribución por formato</h2>
                  </div>
                  <div className="card-body">
                    {/* Solo mostrar si hay al menos un libro en algún formato */}
                    {stats.formatDistribution && (stats.formatDistribution.physical > 0 || stats.formatDistribution.digital > 0) ? (
                      <React.Fragment>
                        {/* Barra de progreso para libros físicos */}
                        <div className="mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="d-flex align-items-center">
                              <i className="bi-book me-2 text-primary"></i>
                              Físicos
                            </span>
                            {/* Mostrar cantidad y porcentaje */}
                            <span className="fw-bold">{stats.formatDistribution.physical} ({getFormatPercentage('physical')}%)</span>
                          </div>
                          {/* Barra de progreso visual */}
                          <div className="progress" style={{ height: '8px' }}>
                            <div 
                              className="progress-bar bg-primary" 
                              role="progressbar" 
                              style={{ width: `${getFormatPercentage('physical')}%` }}
                            ></div>
                          </div>
                        </div>
                        
                        {/* Barra de progreso para libros digitales */}
                        <div className="mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="d-flex align-items-center">
                              <i className="bi-tablet me-2 text-info"></i>
                              Digitales
                            </span>
                            {/* Mostrar cantidad y porcentaje */}
                            <span className="fw-bold">{stats.formatDistribution.digital} ({getFormatPercentage('digital')}%)</span>
                          </div>
                          {/* Barra de progreso visual */}
                          <div className="progress" style={{ height: '8px' }}>
                            <div 
                              className="progress-bar bg-info" 
                              role="progressbar" 
                              style={{ width: `${getFormatPercentage('digital')}%` }}
                            ></div>
                          </div>
                        </div>
                      </React.Fragment>
                    ) : (
                      /* Estado vacío si no hay datos de formato */
                      <div className="text-center py-4">
                        <div className="text-muted mb-2">
                          <i className="bi-pie-chart fs-1 opacity-25"></i>
                        </div>
                        <p className="text-muted">Sin datos de formato disponibles</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ========================================== */}
              {/* TARJETA 2: Libros más leídos */}
              {/* Lista ordenada de los libros a los que más tiempo les ha dedicado */}
              {/* ========================================== */}
              <div className="col-lg-6 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Libros más leídos</h2>
                  </div>
                  <div className="card-body">
                    {/* Solo mostrar si hay libros más leídos */}
                    {stats.mostReadBooks && stats.mostReadBooks.length > 0 ? (
                      <div className="list-group list-group-flush">
                        {/* Mostrar solo los primeros 5 libros */}
                        {stats.mostReadBooks.slice(0, 5).map((book, index) => (
                          <div key={book.id} className="list-group-item border-0 px-0">
                            <div className="d-flex justify-content-between align-items-center">
                              {/* Información del libro: título y autor */}
                              <div className="flex-grow-1">
                                <h6 className="mb-1">{book.title}</h6>
                                <small className="text-muted">por {book.author}</small>
                              </div>
                              {/* Tiempo de lectura y posición en el ranking */}
                              <div className="text-end">
                                <div className="fw-bold text-primary">
                                  {formatTimeForDisplay(book.totalReadingTime)}
                                </div>
                                {/* Mostrar posición: #1, #2, etc. */}
                                <small className="text-muted">#{index + 1}</small>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* Estado vacío si no hay suficientes datos */
                      <div className="text-center py-4">
                        <div className="text-muted mb-2">
                          <i className="bi-bar-chart fs-1 opacity-25"></i>
                        </div>
                        <p className="text-muted">Aún no hay suficientes datos de lectura</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================== */}
            {/* ACTIVIDAD RECIENTE */}
            {/* Timeline con las últimas sesiones de lectura */}
            {/* Solo se muestra si hay actividad reciente */}
            {/* ========================================== */}
            {stats.recentActivity && stats.recentActivity.length > 0 && (
              <div className="row">
                <div className="col-12">
                  <div className="card border-0 shadow-sm">
                    <div className="card-header bg-transparent border-0">
                      <h2 className="h5 mb-0">Actividad reciente</h2>
                    </div>
                    <div className="card-body">
                      {/* Timeline: Lista vertical de actividades */}
                      <div className="timeline">
                        {/* Mostrar solo las últimas 10 actividades */}
                        {stats.recentActivity.slice(0, 10).map((activity, index) => (
                          <div key={index} className="timeline-item mb-3">
                            <div className="d-flex">
                              {/* Círculo con icono a la izquierda */}
                              <div className="flex-shrink-0 me-3">
                                <div className="timeline-marker bg-primary rounded-circle d-flex align-items-center justify-content-center">
                                  <i className="bi-book text-white small"></i>
                                </div>
                              </div>
                              {/* Contenido de la actividad */}
                              <div className="flex-grow-1">
                                <div className="d-flex justify-content-between align-items-start">
                                  <div>
                                    {/* Título del libro */}
                                    <h6 className="mb-1">{activity.bookTitle}</h6>
                                    {/* Tiempo de la sesión */}
                                    <p className="mb-1 text-muted">
                                      Sesión de {formatTimeForDisplay(activity.sessionTime)}
                                    </p>
                                    {/* Fecha formateada */}
                                    <small className="text-muted">
                                      {new Date(activity.date).toLocaleDateString('es-ES', {
                                        day: 'numeric',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </small>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </React.Fragment>
        ) : (
          /* ========================================== */
          /* ESTADO VACÍO */
          /* Se muestra cuando NO hay estadísticas (stats es null) */
          /* ========================================== */
          <div className="text-center py-5">
            <div className="text-muted mb-4">
              <i className="bi-graph-up display-1 opacity-25"></i>
            </div>
            <h3 className="h4 mb-3">Aún no hay estadísticas disponibles</h3>
            <p className="text-muted mb-4">
              Comienza a registrar sesiones de lectura para ver tus estadísticas
            </p>
            {/* Botón para ir a la biblioteca */}
            <a href="/app/library" className="btn btn-primary">
              <i className="bi-book me-2"></i>
              Ir a mi biblioteca
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

export default Statistics
