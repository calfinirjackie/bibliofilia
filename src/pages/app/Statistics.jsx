import React, { useState, useEffect } from 'react'
import { booksService } from '../../services/booksService'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

function Statistics() {
  const [stats, setStats] = useState(null)
  const [sessions, setSessions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Obtener el usuario del localStorage
      const user = JSON.parse(localStorage.getItem('bibliofilia_user'))
      if (!user || !user.id) {
        setError('Usuario no encontrado en sesión')
        setIsLoading(false)
        return
      }

      // Cargar libros del usuario usando el endpoint correcto: /libro/usuarios/{idUsuario}
      const booksResult = await booksService.getUserBooksByUserId(user.id)

      // Cargar sesiones para los gráficos usando: /sesion-lectura/usuario/{idUsuario}
      const sessionsResult = await booksService.getUserSessions()

      if (sessionsResult.success) {
        setSessions(sessionsResult.data)
      }

      // Calcular estadísticas localmente
      if (booksResult.success && sessionsResult.success) {
        const books = booksResult.data
        const sessionsList = sessionsResult.data

        // Crear un mapa de bookId -> sesión para determinar el estado de lectura
        const bookSessionMap = {}
        sessionsList.forEach(session => {
          bookSessionMap[session.book.id] = session
        })

        // Enriquecer libros con el estado de lectura real basado en sesiones
        const enrichedBooks = books.map(book => {
          const session = bookSessionMap[book.id]
          if (session) {
            // Si hay sesión, usar el estado de la sesión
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

        // Contar libros por estado usando los libros enriquecidos
        const booksNotStarted = enrichedBooks.filter(b => b.readingStatus === 'not_started').length
        const booksInProgress = enrichedBooks.filter(b => b.readingStatus === 'in_progress').length
        const booksCompleted = enrichedBooks.filter(b => b.readingStatus === 'completed').length

        // Contar libros por formato
        const physicalBooks = enrichedBooks.filter(b => b.format && b.format.toLowerCase() === 'fisico').length
        const digitalBooks = enrichedBooks.filter(b => b.format && b.format.toLowerCase() === 'digital').length

        // Calcular tiempo total de lectura
        const totalReadingTime = sessionsList.reduce((total, session) => {
          return total + (session.totalTime || 0)
        }, 0)

        // Calcular libros más leídos (agrupando sesiones por libro)
        const bookReadingTimes = {}
        sessionsList.forEach(session => {
          const bookId = session.book.id
          if (!bookReadingTimes[bookId]) {
            bookReadingTimes[bookId] = {
              id: bookId,
              title: session.book.title,
              author: session.book.author,
              totalReadingTime: 0
            }
          }
          bookReadingTimes[bookId].totalReadingTime += (session.totalTime || 0)
        })

        const mostReadBooks = Object.values(bookReadingTimes)
          .sort((a, b) => b.totalReadingTime - a.totalReadingTime)
          .slice(0, 5)

        // Calcular actividad reciente (últimas 10 sesiones ordenadas por fecha)
        const recentActivity = sessionsList
          .map(session => ({
            bookTitle: session.book.title,
            sessionTime: session.totalTime || 0,
            date: session.updatedAt || session.startDate
          }))
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 10)

        // Construir objeto de estadísticas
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

        setStats(calculatedStats)
      } else {
        setError('Error al cargar los datos')
      }

    } catch (error) {
      console.error('Load statistics error:', error)
      setError('Error al cargar las estadísticas')
    } finally {
      setIsLoading(false)
    }
  }

  // Formato de tiempo: si es menor a 60s = 1 min, si es 0 = 0 min
  const formatTimeForDisplay = (seconds) => {
    if (!seconds || seconds === 0) return '0 min'

    // Si es menor a 60 segundos, mostramos 1 min
    if (seconds < 60) return '1 min'

    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes}min`
    }
    return `${minutes}min`
  }

  // Calcular tiempo total de todas las sesiones
  const calculateTotalReadingTime = () => {
    if (!sessions || sessions.length === 0) return 0

    return sessions.reduce((total, session) => {
      return total + (session.totalTime || 0)
    }, 0)
  }

  // Procesar datos para el gráfico de tiempo por libro
  const processTimeByBook = () => {
    if (!sessions || sessions.length === 0) return []

    // Agrupar sesiones por libro y sumar tiempos
    const bookTimes = {}

    sessions.forEach(session => {
      const bookId = session.book.id
      const bookTitle = session.book.title
      const time = session.totalTime || 0

      if (!bookTimes[bookId]) {
        bookTimes[bookId] = {
          title: bookTitle,
          tiempo: 0
        }
      }

      bookTimes[bookId].tiempo += time
    })

    // Convertir a array y ordenar por tiempo descendente
    const data = Object.values(bookTimes)
      .map(book => ({
        ...book,
        // Convertir segundos a minutos para el gráfico
        tiempoMinutos: book.tiempo < 60 ? 1 : Math.floor(book.tiempo / 60),
        tiempoDisplay: formatTimeForDisplay(book.tiempo)
      }))
      .sort((a, b) => b.tiempo - a.tiempo)
      .slice(0, 10) // Top 10 libros

    return data
  }

  const getFormatPercentage = (format) => {
    if (!stats || !stats.formatDistribution) return 0
    const total = stats.formatDistribution.physical + stats.formatDistribution.digital
    if (total === 0) return 0
    return Math.round((stats.formatDistribution[format] / total) * 100)
  }

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    )
  }

  const totalReadingTime = calculateTotalReadingTime()
  const timeByBookData = processTimeByBook()
  const COLORS = ['#0d6efd', '#6610f2', '#6f42c1', '#d63384', '#dc3545', '#fd7e14', '#ffc107', '#198754', '#20c997', '#0dcaf0']

  return (
    <div className="statistics py-4">
      <div className="container-fluid">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
            <h1 className="h2 mb-1">Estadísticas de lectura</h1>
            <p className="text-muted mb-0">
              Resumen de tu actividad y progreso
            </p>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}

        {stats ? (
          <React.Fragment>
            {/* Main stats */}
            <div className="row mb-5">
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-primary mb-2">
                      <i className="bi-clock-history display-4"></i>
                    </div>
                    <h3 className="h2 mb-1 text-primary">{formatTimeForDisplay(stats.totalReadingTime)}</h3>
                    <p className="text-muted mb-0">Tiempo total de lectura</p>
                  </div>
                </div>
              </div>
              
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
              
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-warning mb-2">
                      <i className="bi-book-half display-4"></i>
                    </div>
                    <h3 className="h2 mb-1 text-warning">{stats.booksInProgress || 0}</h3>
                    <p className="text-muted mb-0">Libros en curso</p>
                  </div>
                </div>
              </div>
              
              <div className="col-md-3 mb-3">
                <div className="card h-100 border-0 shadow-sm text-center">
                  <div className="card-body">
                    <div className="text-success mb-2">
                      <i className="bi-check-circle display-4"></i>
                    </div>
                    <h3 className="h2 mb-1 text-success">{stats.booksCompleted || 0}</h3>
                    <p className="text-muted mb-0">Libros terminados</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Gráficos de Sesiones de Lectura */}
            <div className="row mb-5">
              {/* Gráfico 1: Tiempo Total de Lectura */}
              <div className="col-12 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Tiempo Total de Lectura</h2>
                    <small className="text-muted">Suma de todas tus sesiones de lectura</small>
                  </div>
                  <div className="card-body">
                    {totalReadingTime > 0 ? (
                      <div className="text-center py-4">
                        <div className="mb-3">
                          <i className="bi-stopwatch display-1 text-primary"></i>
                        </div>
                        <h3 className="display-3 fw-bold text-primary mb-2">
                          {formatTimeForDisplay(totalReadingTime)}
                        </h3>
                        <p className="text-muted">
                          {sessions.length} {sessions.length === 1 ? 'sesión registrada' : 'sesiones registradas'}
                        </p>
                      </div>
                    ) : (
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

              {/* Gráfico 2: Tiempo por Libro */}
              <div className="col-12 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Tiempo de Lectura por Libro</h2>
                    <small className="text-muted">Distribución de tu tiempo entre diferentes libros</small>
                  </div>
                  <div className="card-body">
                    {timeByBookData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={400}>
                        <BarChart
                          data={timeByBookData}
                          margin={{ top: 20, right: 30, left: 20, bottom: 100 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="title"
                            angle={-45}
                            textAnchor="end"
                            height={150}
                            interval={0}
                            tick={{ fontSize: 12 }}
                          />
                          <YAxis
                            label={{ value: 'Minutos', angle: -90, position: 'insideLeft' }}
                          />
                          <Tooltip
                            formatter={(value, name, props) => [props.payload.tiempoDisplay, 'Tiempo']}
                            labelFormatter={(label) => `Libro: ${label}`}
                          />
                          <Legend />
                          <Bar
                            dataKey="tiempoMinutos"
                            name="Tiempo de lectura"
                            fill="#0d6efd"
                          >
                            {timeByBookData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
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

            <div className="row">
              {/* Format distribution */}
              <div className="col-lg-6 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Distribución por formato</h2>
                  </div>
                  <div className="card-body">
                    {stats.formatDistribution && (stats.formatDistribution.physical > 0 || stats.formatDistribution.digital > 0) ? (
                      <React.Fragment>
                        <div className="mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="d-flex align-items-center">
                              <i className="bi-book me-2 text-primary"></i>
                              Físicos
                            </span>
                            <span className="fw-bold">{stats.formatDistribution.physical} ({getFormatPercentage('physical')}%)</span>
                          </div>
                          <div className="progress" style={{ height: '8px' }}>
                            <div 
                              className="progress-bar bg-primary" 
                              role="progressbar" 
                              style={{ width: `${getFormatPercentage('physical')}%` }}
                            ></div>
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="d-flex align-items-center">
                              <i className="bi-tablet me-2 text-info"></i>
                              Digitales
                            </span>
                            <span className="fw-bold">{stats.formatDistribution.digital} ({getFormatPercentage('digital')}%)</span>
                          </div>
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

              {/* Most read books */}
              <div className="col-lg-6 mb-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-transparent border-0">
                    <h2 className="h5 mb-0">Libros más leídos</h2>
                  </div>
                  <div className="card-body">
                    {stats.mostReadBooks && stats.mostReadBooks.length > 0 ? (
                      <div className="list-group list-group-flush">
                        {stats.mostReadBooks.slice(0, 5).map((book, index) => (
                          <div key={book.id} className="list-group-item border-0 px-0">
                            <div className="d-flex justify-content-between align-items-center">
                              <div className="flex-grow-1">
                                <h6 className="mb-1">{book.title}</h6>
                                <small className="text-muted">por {book.author}</small>
                              </div>
                              <div className="text-end">
                                <div className="fw-bold text-primary">
                                  {formatTimeForDisplay(book.totalReadingTime)}
                                </div>
                                <small className="text-muted">#{index + 1}</small>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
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

            {/* Reading activity */}
            {stats.recentActivity && stats.recentActivity.length > 0 && (
              <div className="row">
                <div className="col-12">
                  <div className="card border-0 shadow-sm">
                    <div className="card-header bg-transparent border-0">
                      <h2 className="h5 mb-0">Actividad reciente</h2>
                    </div>
                    <div className="card-body">
                      <div className="timeline">
                        {stats.recentActivity.slice(0, 10).map((activity, index) => (
                          <div key={index} className="timeline-item mb-3">
                            <div className="d-flex">
                              <div className="flex-shrink-0 me-3">
                                <div className="timeline-marker bg-primary rounded-circle d-flex align-items-center justify-content-center">
                                  <i className="bi-book text-white small"></i>
                                </div>
                              </div>
                              <div className="flex-grow-1">
                                <div className="d-flex justify-content-between align-items-start">
                                  <div>
                                    <h6 className="mb-1">{activity.bookTitle}</h6>
                                    <p className="mb-1 text-muted">
                                      Sesión de {formatTimeForDisplay(activity.sessionTime)}
                                    </p>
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
          <div className="text-center py-5">
            <div className="text-muted mb-4">
              <i className="bi-graph-up display-1 opacity-25"></i>
            </div>
            <h3 className="h4 mb-3">Aún no hay estadísticas disponibles</h3>
            <p className="text-muted mb-4">
              Comienza a registrar sesiones de lectura para ver tus estadísticas
            </p>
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
