/**
 * Snippet 3 — Task Manager
 * Responsable: Integrante 3
 * Objetivo: Organizar y dar seguimiento a las actividades necesarias para realizar un evento.
 *
 * Módulo independiente con lógica pura exportable + controlador de interfaz
 * y persistencia propia en localStorage.
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'evently_task_manager_v1';

  /**
   * Calcula el porcentaje de avance de las tareas registradas.
   * Fórmula oficial del PRD: (completadas / tareas.length) * 100.
   *
   * @param {Array<{completada: boolean}>} tareas
   * @returns {number}
   */
  function calcularProgreso(tareas) {
    if (!Array.isArray(tareas) || tareas.length === 0) return 0;
    const completadas = tareas.filter((tarea) => Boolean(tarea && tarea.completada)).length;
    return (completadas / tareas.length) * 100;
  }

  /**
   * Devuelve el resumen completo de tareas.
   * @param {Array<{completada: boolean}>} tareas
   * @returns {{ total: number, completadas: number, pendientes: number, porcentaje: number }}
   */
  function obtenerResumenTareas(tareas) {
    const lista = Array.isArray(tareas) ? tareas : [];
    const total = lista.length;
    const completadas = lista.filter((t) => Boolean(t && t.completada)).length;
    const pendientes = total - completadas;
    const porcentaje = calcularProgreso(lista);
    return { total, completadas, pendientes, porcentaje };
  }

  /**
   * Inicializa la interfaz independiente del Task Manager.
   * @param {object} [options]
   * @param {function} [options.onChange] - Callback opcional al modificar tareas.
   */
  function init(options = {}) {
    if (typeof document === 'undefined') return null;

    const Utils = root.Evently && root.Evently.Utils;
    if (!Utils) return null;

    const form = document.getElementById('tm-task-form');
    const nameInput = document.getElementById('tm-name');
    const dueDateInput = document.getElementById('tm-due-date');
    const statusSelect = document.getElementById('tm-status');
    const formError = document.getElementById('tm-form-error');

    const progressPct = document.getElementById('tm-progress-pct');
    const progressFill = document.getElementById('tm-progress-fill');
    const progressBar = document.getElementById('tm-progress-bar');
    const progressMessage = document.getElementById('tm-progress-message');
    const countTotal = document.getElementById('tm-count-total');
    const countCompleted = document.getElementById('tm-count-completed');
    const countPending = document.getElementById('tm-count-pending');

    const filterGroup = document.getElementById('tm-filters');
    const taskList = document.getElementById('tm-task-list');
    const clearCompletedBtn = document.getElementById('tm-clear-completed');

    if (!form || !nameInput || !dueDateInput || !taskList) return null;

    let tareas = Utils.loadFromStorage(STORAGE_KEY, []);
    if (!Array.isArray(tareas)) {
      tareas = [];
    }

    let currentFilter = 'all'; // 'all' | 'pending' | 'completed'

    function persist() {
      Utils.saveToStorage(STORAGE_KEY, tareas);
    }

    function getFilteredTasks() {
      if (currentFilter === 'pending') return tareas.filter((t) => !t.completada);
      if (currentFilter === 'completed') return tareas.filter((t) => t.completada);
      return tareas;
    }

    function getProgressMessage(resumen) {
      if (resumen.total === 0) {
        return 'Registra tu primera actividad para iniciar el seguimiento.';
      }
      if (resumen.completadas === resumen.total) {
        return '¡Excelente! Todas las actividades del evento están completadas.';
      }
      if (resumen.completadas === 0) {
        return `Tienes ${resumen.pendientes} ${resumen.pendientes === 1 ? 'actividad pendiente' : 'actividades pendientes'} por completar.`;
      }
      return `${resumen.completadas} de ${resumen.total} actividades completadas · ${resumen.pendientes} ${resumen.pendientes === 1 ? 'pendiente' : 'pendientes'}.`;
    }

    function render() {
      const resumen = obtenerResumenTareas(tareas);
      const pctFormatted = Utils.formatPercentage(resumen.porcentaje);

      progressPct.textContent = pctFormatted;
      progressFill.style.width = `${Math.min(Math.max(resumen.porcentaje, 0), 100)}%`;
      progressFill.dataset.complete = resumen.total > 0 && resumen.completadas === resumen.total ? 'true' : 'false';
      if (progressBar) {
        progressBar.setAttribute('aria-valuenow', String(Math.round(resumen.porcentaje)));
      }
      progressMessage.textContent = getProgressMessage(resumen);

      countTotal.textContent = String(resumen.total);
      countCompleted.textContent = String(resumen.completadas);
      countPending.textContent = String(resumen.pendientes);

      if (clearCompletedBtn) {
        clearCompletedBtn.hidden = resumen.completadas === 0;
      }

      if (filterGroup) {
        filterGroup.querySelectorAll('[data-filter]').forEach((btn) => {
          const isActive = btn.dataset.filter === currentFilter;
          btn.classList.toggle('is-active', isActive);
          btn.setAttribute('aria-pressed', String(isActive));
        });
      }

      const visible = getFilteredTasks();

      if (tareas.length === 0) {
        taskList.innerHTML = `
          <div class="empty-state">
            <p class="empty-state__title">Tu lista de pendientes está vacía</p>
            <p class="empty-state__text">Añade tareas con fecha límite y márcalas conforme avances para visualizar tu progreso.</p>
          </div>
        `;
      } else if (visible.length === 0) {
        const emptyLabel =
          currentFilter === 'pending'
            ? 'No tienes actividades pendientes.'
            : 'Aún no hay actividades completadas.';
        taskList.innerHTML = `
          <div class="empty-state">
            <p class="empty-state__title">${emptyLabel}</p>
            <p class="empty-state__text">Cambia el filtro para revisar todas las actividades registradas.</p>
          </div>
        `;
      } else {
        taskList.innerHTML = visible
          .map((tarea) => {
            const overdue = !tarea.completada && Utils.isPastDate(tarea.fechaLimite);
            const badgeText = tarea.completada
              ? 'Completada'
              : overdue
                ? 'Vencida'
                : 'Pendiente';
            const badgeClass = tarea.completada
              ? 'is-done'
              : overdue
                ? 'is-overdue'
                : 'is-pending';

            return `
              <li class="task-row ${tarea.completada ? 'is-completed' : ''}" data-id="${Utils.escapeHtml(tarea.id)}">
                <label class="task-check">
                  <input
                    type="checkbox"
                    class="task-check__input"
                    data-action="toggle-task"
                    data-id="${Utils.escapeHtml(tarea.id)}"
                    ${tarea.completada ? 'checked' : ''}
                  />
                  <span class="task-check__box" aria-hidden="true"></span>
                  <span class="task-row__content">
                    <span class="task-row__name">${Utils.escapeHtml(tarea.nombre)}</span>
                    <span class="task-row__date">Fecha límite: ${Utils.formatDate(tarea.fechaLimite)}</span>
                  </span>
                </label>
                <div class="task-row__actions">
                  <span class="task-badge ${badgeClass}">${badgeText}</span>
                  <button
                    type="button"
                    class="icon-btn"
                    data-action="delete-task"
                    data-id="${Utils.escapeHtml(tarea.id)}"
                    aria-label="Eliminar tarea ${Utils.escapeHtml(tarea.nombre)}"
                    title="Eliminar tarea"
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </button>
                </div>
              </li>
            `;
          })
          .join('');
      }

      if (typeof options.onChange === 'function') {
        options.onChange(resumen);
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const nombre = nameInput.value.trim();
      const fechaLimite = dueDateInput.value.trim();
      const completada = statusSelect ? statusSelect.value === 'completada' : false;

      nameInput.classList.remove('is-invalid');
      dueDateInput.classList.remove('is-invalid');
      formError.textContent = '';

      if (!nombre) {
        formError.textContent = 'Escribe el nombre de la actividad antes de agregarla.';
        nameInput.classList.add('is-invalid');
        nameInput.focus();
        return;
      }

      if (!fechaLimite) {
        formError.textContent = 'Selecciona una fecha límite para la actividad.';
        dueDateInput.classList.add('is-invalid');
        dueDateInput.focus();
        return;
      }

      tareas.unshift({
        id: Utils.createId('tarea'),
        nombre,
        fechaLimite,
        completada,
      });

      nameInput.value = '';
      if (statusSelect) statusSelect.value = 'pendiente';
      persist();
      render();
      nameInput.focus();
    });

    taskList.addEventListener('change', (event) => {
      const checkbox = event.target.closest('[data-action="toggle-task"]');
      if (!checkbox) return;
      const id = checkbox.dataset.id;
      tareas = tareas.map((t) => (t.id === id ? { ...t, completada: checkbox.checked } : t));
      persist();
      render();
    });

    taskList.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action="delete-task"]');
      if (!btn) return;
      const id = btn.dataset.id;
      tareas = tareas.filter((t) => t.id !== id);
      persist();
      render();
    });

    if (filterGroup) {
      filterGroup.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-filter]');
        if (!btn) return;
        currentFilter = btn.dataset.filter;
        render();
      });
    }

    if (clearCompletedBtn) {
      clearCompletedBtn.addEventListener('click', () => {
        tareas = tareas.filter((t) => !t.completada);
        persist();
        render();
      });
    }

    render();

    return {
      loadDemo() {
        // Caso exacto del PRD: 10 tareas registradas y 7 completadas -> 70% de avance
        const today = new Date();
        const futureDate = (daysAhead) => {
          const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysAhead);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          return `${yyyy}-${mm}-${dd}`;
        };

        tareas = [
          { id: Utils.createId('tarea'), nombre: 'Definir fecha y temática del evento', fechaLimite: futureDate(3), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Reservar salón o jardín principal', fechaLimite: futureDate(5), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Elaborar lista definitiva de invitados', fechaLimite: futureDate(7), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Diseñar y enviar invitaciones digitales', fechaLimite: futureDate(10), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Confirmar menú con servicio de catering', fechaLimite: futureDate(12), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Contratar fotografía y música ambiental', fechaLimite: futureDate(14), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Seleccionar paleta floral y decoración', fechaLimite: futureDate(16), completada: true },
          { id: Utils.createId('tarea'), nombre: 'Confirmar asistencia final (RSVP)', fechaLimite: futureDate(20), completada: false },
          { id: Utils.createId('tarea'), nombre: 'Coordinar montaje y horarios con proveedores', fechaLimite: futureDate(24), completada: false },
          { id: Utils.createId('tarea'), nombre: 'Realizar prueba de sonido e iluminación', fechaLimite: futureDate(27), completada: false },
        ];
        currentFilter = 'all';
        formError.textContent = '';
        nameInput.classList.remove('is-invalid');
        dueDateInput.classList.remove('is-invalid');
        persist();
        render();
      },
      reset() {
        tareas = [];
        currentFilter = 'all';
        nameInput.value = '';
        dueDateInput.value = '';
        formError.textContent = '';
        nameInput.classList.remove('is-invalid');
        dueDateInput.classList.remove('is-invalid');
        persist();
        render();
      },
      getSummary() {
        return obtenerResumenTareas(tareas);
      },
    };
  }

  const TaskManager = {
    calcularProgreso,
    obtenerResumenTareas,
    init,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TaskManager;
  } else {
    root.Evently = root.Evently || {};
    root.Evently.TaskManager = TaskManager;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
