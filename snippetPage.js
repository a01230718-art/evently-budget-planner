/**
 * Evently — Controlador compartido para páginas de Snippets independientes
 * Conecta el contexto opcional del evento, el ID de sesión automático,
 * el registro en localStorage (RecordsService) y el historial reciente del snippet.
 */
(function (root) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const snippetType = document.body && document.body.dataset ? document.body.dataset.snippet : null;
    if (!snippetType) return;

    const Evently = root.Evently || {};
    const { Utils, RecordsService, BudgetPlanner, EventCalculator, TaskManager } = Evently;
    if (!Utils || !RecordsService) return;

    // 1. Contexto opcional del evento + ID de sesión automático
    const eventNameInput = document.getElementById('snippet-event-name');
    const eventTypeSelect = document.getElementById('snippet-event-type');
    const sessionBadge = document.getElementById('snippet-session-id');
    const newSessionBtn = document.getElementById('btn-new-session');

    const context = RecordsService.getEventContext();
    if (eventNameInput) eventNameInput.value = context.nombre;
    if (eventTypeSelect) eventTypeSelect.value = context.tipo;
    if (sessionBadge) sessionBadge.textContent = RecordsService.getSessionId();

    function persistContext() {
      RecordsService.saveEventContext({
        nombre: eventNameInput ? eventNameInput.value : '',
        tipo: eventTypeSelect ? eventTypeSelect.value : 'Cumpleaños',
      });
    }

    if (eventNameInput) eventNameInput.addEventListener('input', persistContext);
    if (eventTypeSelect) eventTypeSelect.addEventListener('change', persistContext);

    // 2. Inicializar exclusivamente el snippet correspondiente a esta página
    let moduleApi = null;

    if (snippetType === 'budget' && BudgetPlanner) {
      moduleApi = BudgetPlanner.init();
    } else if (snippetType === 'calculator' && EventCalculator) {
      moduleApi = EventCalculator.init({
        onApplyToBudget(estimatedTotal) {
          // Guarda el estimado directamente en el storage de Budget Planner y ofrece abrirlo
          const existing = Utils.loadFromStorage('evently_budget_planner_v1', { total: 0, gastos: [] });
          Utils.saveToStorage('evently_budget_planner_v1', {
            total: Math.round(estimatedTotal * 100) / 100,
            gastos: Array.isArray(existing.gastos) ? existing.gastos : [],
          });
          showSaveFeedback(
            `Estimado de ${Utils.formatCurrency(estimatedTotal)} enviado a Budget Planner.`,
            'success'
          );
        },
      });
    } else if (snippetType === 'tasks' && TaskManager) {
      moduleApi = TaskManager.init();
    }

    // 3. Controles de demo, limpieza y registro de interacción
    const demoBtn = document.getElementById('btn-snippet-demo');
    const resetBtn = document.getElementById('btn-snippet-reset');
    const saveRecordBtn = document.getElementById('btn-save-record');
    const saveFeedback = document.getElementById('snippet-save-feedback');
    const historyList = document.getElementById('snippet-history-list');
    const historyCount = document.getElementById('snippet-history-count');

    function showSaveFeedback(message, tone = 'success') {
      if (!saveFeedback) return;
      saveFeedback.textContent = message;
      saveFeedback.dataset.tone = tone;
      saveFeedback.classList.add('is-visible');
    }

    if (newSessionBtn) {
      newSessionBtn.addEventListener('click', () => {
        const nextSession = RecordsService.startNewSession();
        if (sessionBadge) sessionBadge.textContent = nextSession;
        if (eventNameInput) eventNameInput.value = '';
        persistContext();
        showSaveFeedback(`Nueva sesión iniciada (${nextSession}). Lista para un nuevo usuario.`, 'info');
      });
    }

    if (demoBtn && moduleApi && typeof moduleApi.loadDemo === 'function') {
      demoBtn.addEventListener('click', () => {
        moduleApi.loadDemo();
        if (eventNameInput && !eventNameInput.value.trim()) {
          eventNameInput.value = 'Celebración de ejemplo PRD';
          persistContext();
        }
        showSaveFeedback('Ejemplo del PRD cargado. Puedes ajustar valores o guardar este registro.', 'info');
      });
    }

    if (resetBtn && moduleApi && typeof moduleApi.reset === 'function') {
      resetBtn.addEventListener('click', () => {
        moduleApi.reset();
        showSaveFeedback('Campos del módulo restablecidos.', 'info');
      });
    }

    function buildRecordPayload() {
      if (!moduleApi || typeof moduleApi.getSummary !== 'function') return null;

      if (snippetType === 'budget') {
        const summary = moduleApi.getSummary();
        if (summary.total === 0 && summary.gastos.length === 0) {
          return { error: 'Define un presupuesto o registra al menos un gasto antes de guardar.' };
        }
        const estado = BudgetPlanner.obtenerEstadoPresupuesto(summary.total, summary);
        const pctLabel =
          summary.total === 0 && summary.gastado > 0
            ? 'Sin límite'
            : Utils.formatPercentage(summary.porcentaje);
        return {
          summaryText: `Presupuesto ${Utils.formatCurrency(summary.total)} · Gastado ${Utils.formatCurrency(summary.gastado)} (${pctLabel}) · ${estado.label}`,
          data: {
            total: summary.total,
            gastado: summary.gastado,
            disponible: summary.disponible,
            porcentaje: Math.round(summary.porcentaje * 10) / 10,
            pagado: summary.pagado ?? summary.gastado,
            pendiente: summary.pendiente ?? 0,
            estado: estado.label,
            estadoCodigo: estado.code,
            cantidadGastos: summary.gastos.length,
            gastos: summary.gastos.map((g) => ({
              categoria: g.categoria,
              descripcion: g.descripcion,
              monto: g.monto,
              estado: g.estado === 'pendiente' ? 'pendiente' : 'pagado',
            })),
          },
        };
      }

      if (snippetType === 'calculator') {
        const summary = moduleApi.getSummary();
        const invalidInputs = document.querySelectorAll('#modulo-calculator .is-invalid');
        if (invalidInputs.length > 0) {
          return { error: 'Corrige los campos marcados en rojo antes de guardar el cálculo.' };
        }
        if (summary.total === 0 && summary.invitados === 0) {
          return { error: 'Ingresa los parámetros del evento antes de registrar el cálculo.' };
        }
        return {
          summaryText: `${summary.invitados} invitados · Total estimado ${Utils.formatCurrency(summary.total)} (${Utils.formatCurrency(summary.costoPorInvitado)}/persona)`,
          data: {
            invitados: summary.invitados,
            comidaPorPersona: summary.comida,
            subtotalComida: summary.subtotalComida,
            decoracion: summary.decoracion,
            lugar: summary.lugar,
            total: summary.total,
            costoPorInvitado: Math.round(summary.costoPorInvitado * 100) / 100,
          },
        };
      }

      if (snippetType === 'tasks') {
        const summary = moduleApi.getSummary();
        const rawTasks = Utils.loadFromStorage('evently_task_manager_v1', []);
        const pct = Utils.formatPercentage(summary.porcentaje);
        return {
          summaryText: `${summary.completadas} de ${summary.total} tareas completadas (${pct} de avance · ${summary.pendientes} pendientes)`,
          data: {
            total: summary.total,
            completadas: summary.completadas,
            pendientes: summary.pendientes,
            porcentaje: Math.round(summary.porcentaje * 10) / 10,
            tareas: Array.isArray(rawTasks)
              ? rawTasks.map((t) => ({
                  nombre: t.nombre,
                  fechaLimite: t.fechaLimite,
                  completada: Boolean(t.completada),
                }))
              : [],
          },
        };
      }

      return null;
    }

    function renderRecentHistory() {
      if (!historyList) return;
      const items = RecordsService.getRecords(snippetType);

      if (historyCount) {
        historyCount.textContent =
          items.length === 1 ? '1 registro guardado' : `${items.length} registros guardados`;
      }

      if (items.length === 0) {
        historyList.innerHTML = `
          <div class="empty-state">
            <p class="empty-state__title">Sin registros guardados en este snippet</p>
            <p class="empty-state__text">Interactúa con los campos de arriba y presiona <strong>Guardar registro</strong> para capturar la prueba.</p>
          </div>
        `;
        return;
      }

      historyList.innerHTML = items
        .slice(0, 6)
        .map(
          (reg) => `
          <li class="record-mini">
            <div class="record-mini__main">
              <div class="record-mini__meta">
                <span class="session-pill">${Utils.escapeHtml(reg.sessionId)}</span>
                <span class="record-mini__type">${Utils.escapeHtml(reg.eventType)}</span>
                <span class="record-mini__time">${Utils.escapeHtml(RecordsService.formatTimestamp(reg.createdAt))}</span>
              </div>
              <strong class="record-mini__event">${Utils.escapeHtml(reg.eventName)}</strong>
              <p class="record-mini__summary">${Utils.escapeHtml(reg.summaryText)}</p>
            </div>
            <button
              type="button"
              class="icon-btn"
              data-action="delete-record"
              data-id="${Utils.escapeHtml(reg.id)}"
              aria-label="Eliminar registro"
              title="Eliminar registro"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </li>
        `
        )
        .join('');
    }

    if (saveRecordBtn) {
      saveRecordBtn.addEventListener('click', () => {
        const payload = buildRecordPayload();
        if (!payload) return;
        if (payload.error) {
          showSaveFeedback(payload.error, 'error');
          return;
        }

        const saved = RecordsService.saveRecord({
          snippet: snippetType,
          eventName: eventNameInput ? eventNameInput.value : '',
          eventType: eventTypeSelect ? eventTypeSelect.value : '',
          summaryText: payload.summaryText,
          data: payload.data,
        });

        renderRecentHistory();
        showSaveFeedback(
          `Registro guardado correctamente (${saved.sessionId}). Ya puedes consultarlo en el Panel de Registros.`,
          'success'
        );
      });
    }

    if (historyList) {
      historyList.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-action="delete-record"]');
        if (!btn) return;
        RecordsService.deleteRecord(btn.dataset.id);
        renderRecentHistory();
      });
    }

    renderRecentHistory();
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
