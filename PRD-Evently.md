# PRD – EVENTLY

**Versión:** 1.0  
**Tipo de proyecto:** IUP (Interfaz de Usuario Prototipo)  
**Producto:** Plataforma digital para organizar eventos  
**Eslogan:** Planifica. Organiza. Celebra.

---

## 1. Descripción del producto

Evently es una plataforma digital diseñada para facilitar la organización de eventos sociales, como cumpleaños, graduaciones, reuniones, aniversarios y celebraciones.

Su objetivo es centralizar las principales actividades de planificación en un solo lugar, permitiendo a los usuarios administrar presupuestos, calcular costos y organizar pendientes de manera sencilla e intuitiva.

## 2. Problema identificado

Organizar un evento puede resultar complicado debido a que las personas necesitan coordinar diferentes elementos, como proveedores, decoración, alimentos, invitados y presupuestos.

Además, la información suele encontrarse dispersa en diferentes aplicaciones, documentos o conversaciones, lo que dificulta el seguimiento de los gastos y las actividades pendientes.

## 3. Público objetivo

- Personas de 18 a 40 años.
- Personas que organizan eventos sociales.
- Emprendedores y pequeños organizadores de eventos.
- Personas que buscan optimizar su tiempo y presupuesto.

## 4. Objetivo principal

Desarrollar una plataforma intuitiva que permita organizar eventos desde un solo lugar, facilitando la administración del presupuesto, el cálculo de costos y el seguimiento de actividades.

## 5. Propuesta de valor

Evently simplifica la organización de eventos al reunir herramientas de planificación, administración financiera y seguimiento de tareas en una sola plataforma digital.

## 6. Funcionalidades principales

| Módulo | Funcionalidad |
|---|---|
| Budget Planner | Administrar y calcular el presupuesto del evento. |
| Event Calculator | Calcular los costos estimados del evento. |
| Task Manager | Organizar y dar seguimiento a los pendientes. |

## 7. Estructura de la landing page

### Sección 1. Hero
- Logotipo de Evently.
- Eslogan: "Organiza momentos, no complicaciones".
- Imagen principal relacionada con eventos.
- Botón de acción: "Comenzar a organizar".

### Sección 2. El problema

Presentar las principales dificultades al organizar eventos:
- Gastos descontrolados.
- Pendientes olvidados.
- Falta de organización.
- Dificultad para calcular costos.

### Sección 3. Nuestra solución

Presentar los tres módulos de Evently:
- **Budget Planner:** administra tu presupuesto.
- **Event Calculator:** calcula los costos de tu evento.
- **Task Manager:** organiza tus actividades.

### Sección 4. Cómo funciona
1. Crea tu evento.
2. Organiza tu presupuesto.
3. Calcula tus costos.
4. Administra tus pendientes.

### Sección 5. Call to Action
- Mensaje: "Tu próximo evento comienza aquí".
- Botón: "Crear mi evento".

## 8. Descripción de los tres snippets

### Snippet 1. Budget Planner

**Responsable:** Integrante 1.

**Objetivo:** Administrar el presupuesto disponible para un evento.

**Entradas:**
- Presupuesto total.
- Categoría del gasto.
- Cantidad gastada.

**Proceso:**
1. Registrar los gastos.
2. Sumar las cantidades.
3. Restar los gastos al presupuesto inicial.
4. Calcular el porcentaje utilizado.

**Resultado esperado:** Mostrar cuánto dinero se ha gastado, cuánto queda disponible y qué porcentaje del presupuesto se ha utilizado.

**Ejemplo de código:**

```javascript
function calcularPresupuesto(total, gastos) {
  const gastado = gastos.reduce(
    (suma, gasto) => suma + gasto,
    0
  );

  return {
    gastado,
    disponible: total - gastado,
    porcentaje: total > 0
      ? (gastado / total) * 100
      : 0
  };
}
```

**Prueba:** Presupuesto de $10,000 y gastos de $6,000.  
**Resultado esperado:** $4,000 disponibles y 60% del presupuesto utilizado.

### Snippet 2. Event Calculator

**Responsable:** Integrante 2.

**Objetivo:** Calcular el costo aproximado de organizar un evento.

**Entradas:**
- Número de invitados.
- Costo de comida por persona.
- Costo de decoración.
- Costo del lugar.

**Proceso:**
1. Multiplicar el número de invitados por el costo de comida individual.
2. Sumar los costos de decoración y lugar.
3. Obtener el costo total estimado.

**Resultado esperado:** Mostrar el costo total aproximado del evento.

**Ejemplo de código:**

```javascript
function calcularEvento(
  invitados,
  comida,
  decoracion,
  lugar
) {
  const total = invitados * comida
    + decoracion
    + lugar;

  return total;
}
```

**Prueba:** 50 invitados, $200 de comida por persona, $3,000 de decoración y $2,000 de lugar.  
**Resultado esperado:** $15,000 de costo total estimado.

### Snippet 3. Task Manager

**Responsable:** Integrante 3.

**Objetivo:** Organizar y dar seguimiento a las actividades necesarias para realizar un evento.

**Entradas:**
- Nombre de la actividad.
- Fecha límite.
- Estado de la actividad.

**Proceso:**
1. Registrar las tareas.
2. Marcar las tareas como completadas.
3. Contabilizar las tareas finalizadas.
4. Calcular el porcentaje de avance.

**Resultado esperado:** Mostrar el porcentaje de tareas completadas y pendientes.

**Ejemplo de código:**

```javascript
function calcularProgreso(tareas) {
  const completadas = tareas.filter(
    tarea => tarea.completada
  ).length;

  return tareas.length > 0
    ? (completadas / tareas.length) * 100
    : 0;
}
```

**Prueba:** 10 tareas registradas y 7 completadas.  
**Resultado esperado:** 70% de avance.

## 9. Requisitos funcionales

- La landing page debe permitir navegar entre sus secciones.
- El usuario debe poder introducir información en los tres módulos.
- Los cálculos deben actualizarse automáticamente.
- Las tareas deben poder agregarse y marcarse como completadas.
- Los resultados deben mostrarse de manera clara.
- Cada módulo debe funcionar de manera independiente.
- Los datos deben conservarse durante las pruebas mediante almacenamiento local.

## 10. Requisitos no funcionales

- Diseño intuitivo y visualmente atractivo.
- Navegación sencilla.
- Tiempo de respuesta rápido.
- Compatibilidad con dispositivos móviles.
- Código organizado y modular.
- Validación de datos ingresados.
- Mensajes de error comprensibles.

## 11. Diseño visual

**Estilo:** Moderno, elegante, minimalista y editorial.

**Paleta de colores sugerida:**
- Marfil: `#F8F5F0`
- Beige: `#E8DFD3`
- Terracota: `#B87962`
- Gris oscuro: `#292929`

**Elementos visuales:**
- Fotografías de eventos.
- Tipografía elegante.
- Espacios amplios.
- Botones sencillos.
- Animaciones sutiles.
- Diseño responsive.

## 12. Tecnologías sugeridas

| Herramienta | Función |
|---|---|
| Stitch | Diseño de la interfaz. |
| Antigravity | Desarrollo del prototipo. |
| HTML | Estructura de la página. |
| CSS | Diseño y estilos. |
| JavaScript | Funcionalidades y snippets. |
| Vercel | Publicación de la landing page. |

## 13. Plan de pruebas

Cada integrante deberá probar su snippet de manera independiente con diferentes datos de entrada.

| Snippet | Prueba 1 | Prueba 2 | Prueba 3 |
|---|---|---|---|
| Budget Planner | Presupuesto suficiente | Presupuesto agotado | Gastos superiores al presupuesto |
| Event Calculator | 20 invitados | 50 invitados | 100 invitados |
| Task Manager | 0 tareas | Todas pendientes | Todas completadas |

También se deberán probar entradas inválidas, campos vacíos y valores negativos.

## 14. Criterios de éxito

El prototipo se considerará funcional cuando:
- Los tres módulos estén implementados.
- Cada snippet produzca resultados correctos.
- Los usuarios puedan interactuar con la interfaz.
- Los módulos estén integrados en una misma plataforma.
- La página funcione correctamente en computadora y dispositivos móviles.

## 15. Resultado esperado

Obtener un prototipo funcional de Evently que permita a los usuarios organizar eventos mediante tres herramientas principales: administración del presupuesto, cálculo de costos y gestión de actividades.

El proyecto permitirá demostrar el desarrollo de una interfaz de usuario, la implementación de funciones mediante JavaScript y la integración de tres snippets independientes en una misma solución digital.
