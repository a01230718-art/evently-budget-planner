/**
 * Evently — Controlador del Panel Local de Registros (registros.html)
 * Permite consultar, filtrar, inspeccionar en detalle y exportar (CSV / JSON)
 * todos los registros capturados desde los 3 snippets.
 */
(function (root) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const Evently = root.Evently || {};
    const { Utils, RecordsService } = Evently;
    if (!Utils || !RecordsService) return;

    const kpiTotal = document.getElementById('reg-kpi-total');
    const kpiSessions = document.getElementById('reg-kpi-sessions');
    const kpiBudget = document.getElementById('reg-kpi-budget');
    const kpiBudgetAvg = document.getElementById('reg-kpi-budget-avg');
    const kpiCalc = document.getElementById('reg-kpi-calc');
    const kpiCalcAvg = document.getElementById('reg-kpi-calc-avg');
    const kpiTasks = document.getElementById('reg-kpi-tasks');
    const kpiTasksAvg = document.getElementById('reg-kpi-tasks-avg');

    const snippetFilters = document.getElementById('reg-snippet-filters');
    const typeFilter = document.getElementById('reg-type-filter');
    const searchInput = document.getElementById('reg-search');
    const exportCsvBtn = document.getElementById('btn-export-csv');
    const exportJsonBtn = document.getElementById('btn-export-json');
    const clearAllBtn = document.getElementById('btn-clear-records');
    const feedbackEl = document.getElementById('reg-feedback');
    const tableBody = document.getElementById('reg-list');
    const showingCount = document.getElementById('reg-showing-count');

    if (!tableBody) return;

    let activeSnippet = 'all';
    let activeType = 'all';
    let searchTerm = '';
    let pendingClearConfirm = false;
    let clearConfirmTimer = null;

    function showFeedback(text) {
      if (!feedbackEl) return;
      feedbackEl.textContent = text;
      feedbackEl.classList.add('is-visible');
    }

    function getFilteredRecords() {
      const all = RecordsService.getRecords(activeSnippet);
      return all.filter((reg) => {
        if (activeType !== 'all' && reg.eventType !== activeType) return false;
        if (searchTerm) {
          const haystack = `${reg.eventName} ${reg.eventType} ${reg.sessionId} ${reg.snippetLabel} ${reg.summaryText}`.toLowerCase();
          if (!haystack.includes(searchTerm)) return false;
        }
        return true;
      });
    }

    function renderDetailHtml(reg) {
      const d = reg.data || {};

      if (reg.snippet === 'budget') {
        const gastos = Array.isArray(d.gastos) ? d.gastos : [];
        const hasSplit = typeof d.pagado === 'number' || typeof d.pendiente === 'number';
        return `
          <div class="detail-grid">
            <div><span class="detail-label">Presupuesto total</span><strong>${Utils.formatCurrency(d.total)}</strong></div>
            <div><span class="detail-label">Total gastado</span><strong>${Utils.formatCurrency(d.gastado)}</strong></div>
            <div><span class="detail-label">Disponible</span><strong>${Utils.formatCurrency(d.disponible)}</strong></div>
            <div><span class="detail-label">Uso / Estado</span><strong>${Utils.formatPercentage(d.porcentaje)} · ${Utils.escapeHtml(d.estado || '—')}</strong></div>
            ${hasSplit ? `<div><span class="detail-label">Pagado</span><strong>${Utils.formatCurrency(d.pagado || 0)}</strong></div>` : ''}
            ${hasSplit ? `<div><span class="detail-label">Pendiente</span><strong>${Utils.formatCurrency(d.pendiente || 0)}</strong></div>` : ''}
          </div>
          ${
            gastos.length > 0
              ? `<ul class="detail-sublist">${gastos
                  .map((g) => {
                    const statusLabel = g.estado === 'pendiente' ? ' (Pendiente)' : g.estado === 'pagado' ? ' (Pagado)' : '';
                    return `<li><span>${Utils.escapeHtml(g.categoria)} — ${Utils.escapeHtml(g.descripcion || g.categoria)}${statusLabel}</span><strong>${Utils.formatCurrency(g.monto)}</strong></li>`;
                  })
                  .join('')}</ul>`
              : '<p class="field-hint">Sin gastos individuales registrados en esta captura.</p>'
          }
        `;
      }

      if (reg.snippet === 'calculator') {
        return `
          <div class="detail-grid">
            <div><span class="detail-label">Invitados</span><strong>${d.invitados ?? 0}</strong></div>
            <div><span class="detail-label">Comida / persona</span><strong>${Utils.formatCurrency(d.comidaPorPersona)}</strong></div>
            <div><span class="detail-label">Subtotal comida</span><strong>${Utils.formatCurrency(d.subtotalComida)}</strong></div>
            <div><span class="detail-label">Decoración</span><strong>${Utils.formatCurrency(d.decoracion)}</strong></div>
            <div><span class="detail-label">Lugar / renta</span><strong>${Utils.formatCurrency(d.lugar)}</strong></div>
            <div><span class="detail-label">Total estimado</span><strong>${Utils.formatCurrency(d.total)}</strong></div>
          </div>
        `;
      }

      if (reg.snippet === 'tasks') {
        const tareas = Array.isArray(d.tareas) ? d.tareas : [];
        return `
          <div class="detail-grid">
            <div><span class="detail-label">Total tareas</span><strong>${d.total ?? 0}</strong></div>
            <div><span class="detail-label">Completadas</span><strong>${d.completadas ?? 0}</strong></div>
            <div><span class="detail-label">Pendientes</span><strong>${d.pendientes ?? 0}</strong></div>
            <div><span class="detail-label">Avance</span><strong>${Utils.formatPercentage(d.porcentaje)}</strong></div>
          </div>
          ${
            tareas.length > 0
              ? `<ul class="detail-sublist">${tareas
                  .map(
                    (t) =>
                      `<li><span>${t.completada ? '✓ ' : '○ '}${Utils.escapeHtml(t.nombre)}</span><span>${Utils.formatDate(t.fechaLimite)}</span></li>`
                  )
                  .join('')}</ul>`
              : '<p class="field-hint">Sin actividades registradas en esta captura.</p>'
          }
        `;
      }

      return `<pre class="detail-json">${Utils.escapeHtml(JSON.stringify(d, null, 2))}</pre>`;
    }

    function render() {
      const stats = RecordsService.getStats();

      if (kpiTotal) kpiTotal.textContent = String(stats.total);
      if (kpiSessions) {
        kpiSessions.textContent =
          stats.sessionsCount === 1 ? '1 sesión única' : `${stats.sessionsCount} sesiones únicas`;
      }

      if (kpiBudget) kpiBudget.textContent = String(stats.bySnippet.budget);
      if (kpiBudgetAvg) {
        kpiBudgetAvg.textContent =
          stats.bySnippet.budget > 0
            ? `Promedio: ${Utils.formatCurrency(stats.averages.budget)}`
            : 'Sin registros aún';
      }

      if (kpiCalc) kpiCalc.textContent = String(stats.bySnippet.calculator);
      if (kpiCalcAvg) {
        kpiCalcAvg.textContent =
          stats.bySnippet.calculator > 0
            ? `Promedio: ${Utils.formatCurrency(stats.averages.estimatedCost)}`
            : 'Sin registros aún';
      }

      if (kpiTasks) kpiTasks.textContent = String(stats.bySnippet.tasks);
      if (kpiTasksAvg) {
        kpiTasksAvg.textContent =
          stats.bySnippet.tasks > 0
            ? `Avance promedio: ${Utils.formatPercentage(stats.averages.taskProgress)}`
            : 'Sin registros aún';
      }

      const filtered = getFilteredRecords();

      if (showingCount) {
        showingCount.textContent =
          filtered.length === 1
            ? 'Mostrando 1 registro'
            : `Mostrando ${filtered.length} registros`;
      }

      if (exportCsvBtn) exportCsvBtn.disabled = filtered.length === 0;
      if (exportJsonBtn) exportJsonBtn.disabled = filtered.length === 0;
      if (clearAllBtn) clearAllBtn.disabled = stats.total === 0;

      if (filtered.length === 0) {
        tableBody.innerHTML = `
          <div class="empty-state">
            <p class="empty-state__title">${
              stats.total === 0
                ? 'Todavía no hay registros capturados'
                : 'Ningún registro coincide con los filtros actuales'
            }</p>
            <p class="empty-state__text">${
              stats.total === 0
                ? 'Abre cualquiera de los 3 snippets, interactúa con las herramientas y presiona "Guardar registro" para visualizar los resultados aquí.'
                : 'Prueba limpiando la búsqueda o seleccionando "Todos" en el filtro de snippets.'
            }</p>
          </div>
        `;
        return;
      }

      tableBody.innerHTML = filtered
        .map(
          (reg) => `
          <article class="record-card" data-id="${Utils.escapeHtml(reg.id)}">
            <div class="record-card__top">
              <div class="record-card__badges">
                <span class="snippet-badge snippet-badge--${Utils.escapeHtml(reg.snippet)}">${Utils.escapeHtml(reg.snippetLabel)}</span>
                <span class="session-pill">${Utils.escapeHtml(reg.sessionId)}</span>
                <span class="record-card__type">${Utils.escapeHtml(reg.eventType)}</span>
              </div>
              <div class="record-card__right">
                <span class="record-card__date">${Utils.escapeHtml(RecordsService.formatTimestamp(reg.createdAt))}</span>
                <button
                  type="button"
                  class="icon-btn"
                  data-action="delete"
                  data-id="${Utils.escapeHtml(reg.id)}"
                  aria-label="Eliminar registro"
                  title="Eliminar registro"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>

            <div class="record-card__body">
              <h3 class="record-card__title">${Utils.escapeHtml(reg.eventName)}</h3>
              <p class="record-card__summary">${Utils.escapeHtml(reg.summaryText)}</p>
            </div>

            <details class="record-details">
              <summary>Ver desglose completo</summary>
              <div class="record-details__content">
                ${renderDetailHtml(reg)}
              </div>
            </details>
          </article>
        `
        )
        .join('');
    }

    if (snippetFilters) {
      snippetFilters.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-snippet-filter]');
        if (!btn) return;
        activeSnippet = btn.dataset.snippetFilter;
        snippetFilters.querySelectorAll('[data-snippet-filter]').forEach((el) => {
          const active = el === btn;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-pressed', String(active));
        });
        render();
      });
    }

    if (typeFilter) {
      typeFilter.addEventListener('change', () => {
        activeType = typeFilter.value;
        render();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        searchTerm = searchInput.value.trim().toLowerCase();
        render();
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => {
        const list = getFilteredRecords();
        if (list.length === 0) return;
        RecordsService.exportToCSV(list);
        showFeedback(`Archivo CSV exportado con ${list.length} registro(s).`);
      });
    }

    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        const list = getFilteredRecords();
        if (list.length === 0) return;
        RecordsService.exportToJSON(list);
        showFeedback(`Archivo JSON exportado con ${list.length} registro(s).`);
      });
    }

    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        if (!pendingClearConfirm) {
          pendingClearConfirm = true;
          clearAllBtn.textContent = '¿Confirmar borrado?';
          clearAllBtn.classList.add('is-danger-btn');
          window.clearTimeout(clearConfirmTimer);
          clearConfirmTimer = window.setTimeout(() => {
            pendingClearConfirm = false;
            clearAllBtn.textContent = 'Limpiar registros';
            clearAllBtn.classList.remove('is-danger-btn');
          }, 4000);
          return;
        }

        pendingClearConfirm = false;
        window.clearTimeout(clearConfirmTimer);
        clearAllBtn.textContent = 'Limpiar registros';
        clearAllBtn.classList.remove('is-danger-btn');
        RecordsService.clearRecords('all');
        showFeedback('Todos los registros locales han sido eliminados.');
        render();
      });
    }

    tableBody.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action="delete"]');
      if (!btn) return;
      RecordsService.deleteRecord(btn.dataset.id);
      render();
    });

    window.addEventListener('storage', render);
    render();
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
