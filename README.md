# Bibliofilia — Landing Page

Bienvenido a Bibliofilia: una landing page pensada para presentar una aplicación de lectura y capturar personas interesadas en el lanzamiento.

Este README está escrito para alguien que no tiene experiencia previa con React ni con las herramientas modernas de desarrollo web. Iré paso a paso, con analogías del día a día, para que todo quede claro.

---

## ¿Qué es este proyecto?

Imagina que quieres organizar una feria del libro y montas un puesto con un cartel, una lista para que la gente se anote y un par de folletos con preguntas frecuentes. Esta landing es ese puesto digital. Está hecha con pequeñas piezas (componentes) que juntas forman la página:

- Un encabezado con enlaces (como los carteles que indican dónde está cada sección).
- Un área principal (Hero) con la propuesta y el botón para apuntarse.
- Una sección "Cómo funciona" que explica características.
- Un formulario para apuntarse a la lista de espera.
- Una sección de preguntas frecuentes (FAQ).
- Un pie de página con enlaces legales y redes.

Cada una de esas partes está en su propio archivo dentro de `src/components/` para mantener todo ordenado y fácil de cambiar.

---

## Resumen técnico (qué hay dentro)

Estructura principal (simplificada):

```
src/
  App.jsx            # Punto de entrada de la app React
  main.jsx           # Monta la app en el navegador
  components/        # Componentes (Header, Hero, HowItWorks, Signup, FAQ, Footer, ...)
  utils/             # Utilidades (validación, helpers)
  data.json          # Contenido estático (FAQ, pasos de HowItWorks)
```

---

## Qué necesitas para trabajar con este proyecto

- Node.js (versión 18.x recomendada)
- npm (viene con Node.js)

Comandos básicos:

```bash
# instalar dependencias (una sola vez)
npm install

# levantar servidor de desarrollo (hot reload)
npm run dev

# compilar para producción
npm run build

# ejecutar tests (Vitest)
npm __test__
```

Si no conoces Node: piensa en Node como la cocina donde se "prepara" la página antes de servirla al navegador.

---

## Librerías y herramientas explicadas (para novatos)

A continuación explico, una por una, qué librerías usa el proyecto y para qué sirven. Lo haré con analogías cotidianas para que sea más fácil de entender.

### React
- ¿Qué es?: React es la librería principal usada para construir la interfaz de la página.
- Analogía: imagina que estás armando muebles con piezas modulares (como bloques de LEGO). Cada componente de React es una pieza: un cajón, una puerta, una estantería. Los componentes se ensamblan para formar la página completa.
- Rol en la app: permite dividir la página en piezas pequeñas (Header, Hero, Signup, etc.) que son más fáciles de desarrollar y mantener.

#### `useState` (gestión de estado en React)
- ¿Qué es?: `useState` es una de las herramientas básicas que React ofrece para que un componente pueda "recordar" información entre renders (actualizaciones de pantalla).
- Analogía: imagina que cada componente tiene una pequeña libreta donde apunta información temporal —por ejemplo si el interruptor está encendido, qué texto escribió un usuario en un formulario o si se debe mostrar un mensaje de éxito—. `useState` es esa libreta: te deja guardar, leer y actualizar valores.
- Rol en la app: usamos `useState` en varios lugares prácticos, por ejemplo:
  - En el formulario de `Signup` para guardar lo que el usuario escribe (nombre, email, teléfono) antes de enviarlo.
  - Para mostrar u ocultar mensajes de éxito o error después de intentar enviar el formulario.
  - Para manejar estados simples como mostrar un menú abierto/cerrado o marcar inputs como válidos/invalidos.

  Ejemplo muy simple (no es necesario entender la sintaxis aún, solo la idea):

  ```jsx
  // Declaras una "libreta" (estado) con su valor inicial
  const [texto, setTexto] = useState('')

  // Cuando el usuario escribe, actualizas la libreta
  setTexto('Nuevo valor')

  // Y al renderizar, lees esa libreta para mostrar el valor en pantalla
  <p>{texto}</p>
  ```

  En resumen: `useState` permite que los componentes sean interactivos y "recuerden" datos entre una acción y otra —es fundamental para formularios, feedback a usuario y cualquier interacción dinámica.

### React DOM
- ¿Qué es?: Es la parte que se encarga de 'pegar' lo que React crea dentro del navegador.
- Analogía: si React es quien diseña y arma las piezas, React DOM es la persona que las coloca en el puesto de la feria para que los visitantes las vean.

### Vite
- ¿Qué es?: Herramienta que prepara y sirve la página en modo desarrollo, y la empaqueta para producción.
- Analogía: Vite es el asistente en la feria que te trae los folletos actualizados inmediatamente cuando cambias algo; hace que el desarrollo sea rápido.
- Rol en la app: asegura que los cambios se muestren inmediatamente cuando desarrollas (hot reload) y genera archivos optimizados cuando construyes para producción.

### Bootstrap 5
- ¿Qué es?: Biblioteca de estilos (CSS) y componentes preconstruidos (botones, rejillas, menús) que ayudan a diseñar la página sin escribir todo desde 0.
- Analogía: es como una caja de herramientas con plantillas de carteles, mesas y colores listos para usar en la feria.
- Rol en la app: facilita el diseño responsive (que se vea bien en móvil, tablet y escritorio) y acelera la maquetación.

### Bootstrap Icons
- ¿Qué es?: Conjunto de iconos listos para usar.
- Analogy: pequeñas pegatinas que pones en los folletos para indicar redes sociales, flechas, etc.

### @testing-library/react (Testing Library)
- ¿Qué es?: Conjunto de utilidades para probar componentes de React simulando la interacción de un usuario (clics, escritura en inputs, etc.).
- Analogía: como un visitante imaginario que prueba tu puesto: hace clics, rellena formularios y comprueba que todo funciona.
- Rol en la app: se usa en los tests para verificar que los componentes se renderizan y reaccionan correctamente.

### Vitest
- ¿Qué es?: Un corredor de pruebas (test runner) moderno y rápido que se integra bien con Vite.
- Analogía: Vitest es el juez que organiza la competición: ejecuta los tests y te dice si todo pasó o falló.
- Rol en la app: correr los tests escritos con Testing Library.

### @testing-library/jest-dom
- ¿Qué es?: Extiende las aserciones para que puedas escribir comprobaciones más legibles como `expect(element).toBeInTheDocument()`.
- Analogy: es como hablar con el juez (Vitest) en un idioma más claro y natural.

### jsdom
- ¿Qué es?: Simula un navegador en la terminal para que los tests puedan ejecutar y manipular el DOM (document object model).
- Analogía: es un escenario de pruebas virtual: no abre un navegador real, pero finge que hay una página cargada donde los tests pueden interactuar.

### Otras utilidades internas
- `src/utils/formValidation.js`: contiene las reglas para validar el formulario (nombre, email, teléfono, checkboxes). Piensa en esto como el manual que usa el moderador para verificar que las personas que se anotan cumplen requisitos mínimos.
- `src/data.json`: lugar donde están los textos repetibles (FAQ y pasos de "Cómo funciona"). Mantenerlo separado facilita cambiar el contenido sin tocar el código.

---

## Cómo están organizados los tests

Los tests están en `src/components/test/` y usan Vitest + Testing Library. Para cada componente hay un archivo `.test.jsx` que comprueba:

- Que el componente se renderice correctamente con datos (renderizado correcto).
- Que los elementos condicionales sólo aparezcan cuando corresponde (renderizado condicional).
- Que el componente reciba y use correctamente las `props` (propiedades).
- Que el `state` interno cambie como se espera (por ejemplo, inputs del formulario).
- Que los eventos (clics, envíos) hagan lo que deben.

Ejecutar tests:

```bash
npm __test__
```

---

## Consejos para principiantes que quieren editar la página

1. Cambiar textos: edita `src/data.json` (FAQ, pasos) o los títulos dentro de `src/components/*.jsx`.
2. Cambiar estilos: `src/styles.css` contiene las variables de color y estilos globales.
3. Cambiar comportamiento del formulario: `src/components/Signup.jsx` y `src/utils/formValidation.js`.
4. Si agregas librerías, instala con `npm install nombre-paquete` y registra su uso en el README.

---

## Ejecución rápida (receta paso a paso)

1. Asegúrate de tener Node.js 18.x instalado.
2. En la carpeta del proyecto ejecuta:

```bash
npm install
npm run dev
```

3. Abre `http://localhost:5173` (la consola te dirá la URL exacta) y verás la landing.

4. Para pruebas unitarias:

```bash
npm __test__
```

5. Para compilar para producción:

```bash
npm run build
# el contenido optimizado quedará en la carpeta dist/
```

---

## Preguntas frecuentes (rápido)

- ¿Necesito saber React para hacer cambios simples? No siempre. Si sólo vas a editar textos o imágenes, con HTML/CSS básico y editar `data.json` suele ser suficiente.
- ¿Dónde agrego nuevas preguntas al FAQ? En `src/data.json` -> `faq`.
- ¿Cómo pruebo un cambio en el formulario? Levanta `npm run dev` y abre la página en tu navegador.
