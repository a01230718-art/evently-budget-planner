# Evently — Planifica. Organiza. Celebra.

Plataforma web interactiva para organizar eventos sociales mediante tres módulos independientes con cálculos automáticos, validación de datos y registro local de interacciones (`localStorage`).

## Estructura del proyecto

- `index.html` — Landing page principal (*Hero, El problema, Nuestra solución, Cómo funciona y Call to Action*).
- `snippets/budget-planner.html` — **Budget Planner** *(Integrante 1)*: administración de presupuesto, gastos por categoría y porcentaje utilizado.
- `snippets/event-calculator.html` — **Event Calculator** *(Integrante 2)*: cálculo estimado según número de invitados, comida por persona, decoración y lugar.
- `snippets/task-manager.html` — **Task Manager** *(Integrante 3)*: gestión de actividades con fechas límite y porcentaje de avance.
- `registros.html` — **Panel de Registros**: consulta, filtrado por módulo/tipo de evento, desglose completo y exportación a CSV / JSON.
- `tests/test-plan.html` — Suite de pruebas automatizadas del plan de pruebas (PRD §8 y §13).

## Tecnologías

- HTML5 semántico
- CSS3 editorial y responsive (`styles/main.css`)
- JavaScript modular (`js/`)
- Despliegue estático en Vercel
