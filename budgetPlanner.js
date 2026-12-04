/**
 * Snippet 1 — Budget Planner
 * Responsable: Integrante 1
 * Objetivo: Administrar el presupuesto disponible para un evento.
 *
 * Módulo independiente con lógica pura exportable + controlador de interfaz,
 * visualización SVG por categoría, control de pagos (pagado/pendiente),
 * edición de gastos, filtros, escenarios de prueba del PRD y persistencia local.
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'evently_budget_planner_v1';

  const DEFAULT_CATEGORIES = [
    'Lugar y renta',
    'Alimentos y bebidas',
    'Decoración y flores',
    'Música y entretenimiento',
    'Fotografía y video',
    'Invitaciones y papelería',
    'Otros gastos',
  ];

  const CATEGORY_COLORS = {
    'Lugar y renta': '#B87962',
    'Alimentos y bebidas': '#292929',
    'Decoración y flores': '#8C5A48',
    'Música y entretenimiento': '#4F6D57',
    'Fotografía y video': '#C29B61',
    'Invitaciones y papelería': '#787169',
    'Otros gastos': '#A38B7D',
  };

  const FALLBACK_COLORS = ['#B87962', '#292929', '#4F6D57', '#C29B61', '#8C5A48', '#787169', '#A38B7D'];

  function getCategoryColor(category, index = 0) {
    return CATEGORY_COLORS[category] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
  }

  /**
   * Calcula el resumen del presupuesto a partir del monto total y los gastos registrados.
   * Acepta un arreglo de números o de objetos { monto }.
   *
   * @param {number} total - Presupuesto total disponible.
   * @param {Array<number|{monto: number}>} gastos - Lista de gastos registrados.
   * @returns {{ gastado: number, disponible: number, porcentaje: number }}
   */
  function calcularPresupuesto(total, gastos) {
    const safeTotal = Number.isFinite(Number(total)) && Number(total) >= 0 ? Number(total) : 0;
    const lista = Array.isArray(gastos) ? gastos : [];

    const gastado = lista.reduce((suma, gasto) => {
      const monto = typeof gasto === 'number' ? gasto : Number(gasto && gasto.monto);
      return suma + (Number.isFinite(monto) && monto >= 0 ? monto : 0);
    }, 0);

    return {
      gastado,
      disponible: safeTotal - gastado,
      porcentaje: safeTotal > 0 ? (gastado / safeTotal) * 100 : 0,
    };
  }

  /**
   * Determina el estado financiero del presupuesto para retroalimentación visual.
   * @param {number} total
   * @param {{ gastado: number, disponible: number, porcentaje: number }} resumen
   * @returns {{ code: string, label: string, description: string }}
   */
  function obtenerEstadoPresupuesto(total, resumen) {
    if (total === 0 && resumen.gastado === 0) {
      return {
        code: 'neutral',
        label: 'Sin presupuesto definido',
        description: 'Ingresa un presupuesto total y registra tus primeros gastos.',
      };
    }
    if (resumen.disponible < 0) {
      return {
        code: 'excedido',
        label: 'Presupuesto excedido',
        description: 'Los gastos registrados superan el presupuesto definido.',
      };
    }
    if (total > 0 && resumen.disponible === 0) {
      return {
        code: 'agotado',
        label: 'Presupuesto agotado',
        description: 'Has utilizado el 100% de tu presupuesto disponible.',
      };
    }
    if (resumen.porcentaje >= 85) {
      return {
        code: 'alerta',
        label: 'Cerca del límite',
        description: 'Has consumido más del 85% del presupuesto asignado.',
      };
    }
    return {
      code: 'suficiente',
      label: 'Presupuesto suficiente',
      description: 'Tus gastos se mantienen bajo control dentro del presupuesto.',
    };
  }

  /**
   * Agrupa gastos por categoría para mostrar un desglose claro.
   * @param {Array<{categoria: string, monto: number}>} gastos
   * @returns {Array<{categoria: string, monto: number}>}
   */
  function agruparPorCategoria(gastos) {
    const lista = Array.isArray(gastos) ? gastos : [];
    const mapa = new Map();
    lista.forEach((item) => {
      const cat = item.categoria || 'Otros gastos';
      const monto = Number(item.monto);
      const safeMonto = Number.isFinite(monto) && monto >= 0 ? monto : 0;
      mapa.set(cat, (mapa.get(cat) || 0) + safeMonto);
    });
    return Array.from(mapa.entries())
      .map(([categoria, monto]) => ({ categoria, monto }))
      .sort((a, b) => b.monto - a.monto);
  }

  /**
   * Calcula cuánto del gasto ya fue pagado y cuánto sigue pendiente/cotizado.
   * @param {Array<{monto: number, estado?: string}>} gastos
   * @returns {{ pagado: number, pendiente: number, cantidadPagados: number, cantidadPendientes: number }}
   */
  function calcularDesglosePagos(gastos) {
    const lista = Array.isArray(gastos) ? gastos : [];
    return lista.reduce(
      (acc, item) => {
        const monto = Number(item && item.monto);
        const safeMonto = Number.isFinite(monto) && monto >= 0 ? monto : 0;
        const estado = item && item.estado === 'pendiente' ? 'pendiente' : 'pagado';
        if (estado === 'pendiente') {
          acc.pendiente += safeMonto;
          acc.cantidadPendientes += 1;
        } else {
          acc.pagado += safeMonto;
          acc.cantidadPagados += 1;
        }
        return acc;
      },
      { pagado: 0, pendiente: 0, cantidadPagados: 0, cantidadPendientes: 0 }
    );
  }

  /**
   * Genera un diagnóstico financiero contextual para orientar al organizador.
   * @param {number} total
   * @param {{ gastado: number, disponible: number, porcentaje: number }} resumen
   * @param {Array<{categoria: string, monto: number}>} agrupado
   * @param {{ pagado: number, pendiente: number, cantidadPagados: number, cantidadPendientes: number }} pagos
   * @param {function} [formatMoney]
   * @returns {{ tone: 'neutral'|'success'|'warning'|'danger', title: string, message: string }}
   */
  function generarRecomendacion(total, resumen, agrupado, pagos, formatMoney) {
    const fmt = typeof formatMoney === 'function' ? formatMoney : (v) => `$${Number(v || 0).toFixed(2)}`;

    if (total === 0 && resumen.gastado === 0) {
      return {
        tone: 'neutral',
        title: 'Listo para planificar',
        message: 'Define tu presupuesto inicial y registra tus primeros gastos para obtener un diagnóstico automático.',
      };
    }

    if (total === 0 && resumen.gastado > 0) {
      return {
        tone: 'warning',
        title: 'Falta definir tu límite de presupuesto',
        message: `Ya registraste ${fmt(resumen.gastado)} en gastos. Asigna un presupuesto total para medir tu porcentaje disponible.`,
      };
    }

    if (resumen.disponible < 0) {
      const exceso = Math.abs(resumen.disponible);
      const top = agrupado && agrupado[0];
      const topNote = top ? ` La categoría más alta es ${top.categoria} (${fmt(top.monto)}).` : '';
      return {
        tone: 'danger',
        title: `Excediste el presupuesto por ${fmt(exceso)}`,
        message: `Ajusta gastos o amplía tu presupuesto al menos a ${fmt(resumen.gastado)} para volver a equilibrio.${topNote}`,
      };
    }

    if (resumen.disponible === 0) {
      const pendNote =
        pagos && pagos.pendiente > 0
          ? ` Aún tienes ${fmt(pagos.pendiente)} en conceptos pendientes por liquidar.`
          : ' Todos tus gastos contemplados caben exactos sin margen para imprevistos.';
      return {
        tone: 'warning',
        title: 'Presupuesto asignado al 100%',
        message: `No queda saldo libre disponible.${pendNote} Considera reservar un 10% extra para imprevistos.`,
      };
    }

    if (resumen.porcentaje >= 85) {
      return {
        tone: 'warning',
        title: 'Margen ajustado para imprevistos',
        message: `Te quedan ${fmt(resumen.disponible)} disponibles (${(100 - resumen.porcentaje).toFixed(1)}% libre). Revisa nuevos gastos antes de confirmar proveedores.`,
      };
    }

    if (resumen.gastado === 0) {
      return {
        tone: 'success',
        title: 'Presupuesto listo para distribuirse',
        message: `Cuentas con ${fmt(total)} disponibles. Agrega tus primeros conceptos para monitorear la distribución por categoría.`,
      };
    }

    const top = agrupado && agrupado[0];
    const topShare = top && resumen.gastado > 0 ? Math.round((top.monto / resumen.gastado) * 100) : 0;
    const pendText =
      pagos && pagos.pendiente > 0
        ? ` Recuerda contemplar ${fmt(pagos.pendiente)} en pagos pendientes.`
        : '';

    if (top && topShare >= 50) {
      return {
        tone: 'success',
        title: 'Balance saludable con foco concentrado',
        message: `Mantienes ${fmt(resumen.disponible)} libres. ${top.categoria} concentra el ${topShare}% de tu gasto actual.${pendText}`,
      };
    }

    return {
      tone: 'success',
      title: 'Presupuesto bajo control',
      message: `Aún dispones de ${fmt(resumen.disponible)} (${(100 - resumen.porcentaje).toFixed(1)}% libre) para completar tu evento.${pendText}`,
    };
  }

  /**
   * Construye el HTML de la gráfica de dona SVG + barras por categoría.
   */
  function buildCategoryChartHtml(agrupado, resumen, total, Utils) {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let accumulatedPct = 0;

    const segments = agrupado
      .map((cat, idx) => {
        const share = resumen.gastado > 0 ? cat.monto / resumen.gastado : 0;
        const dashLength = share * circumference;
        const dashOffset = -accumulatedPct * circumference;
        accumulatedPct += share;
        const color = getCategoryColor(cat.categoria, idx);

        return `
          <circle
            cx="82"
            cy="82"
            r="${radius}"
            fill="none"
            stroke="${color}"
            stroke-width="20"
            stroke-dasharray="${dashLength.toFixed(2)} ${circumference.toFixed(2)}"
            stroke-dashoffset="${dashOffset.toFixed(2)}"
          >
            <title>${Utils.escapeHtml(cat.categoria)}: ${Utils.formatCurrency(cat.monto)}</title>
          </circle>
        `;
      })
      .join('');

    const bars = agrupado
      .map((cat, idx) => {
        const sharePct = resumen.gastado > 0 ? (cat.monto / resumen.gastado) * 100 : 0;
        const budgetPct = total > 0 ? ` · ${Utils.formatPercentage((cat.monto / total) * 100)} del total` : '';
        const color = getCategoryColor(cat.categoria, idx);

        return `
          <div class="cat-bar-item">
            <div class="cat-bar-item__top">
              <span class="cat-bar-item__name">
                <span class="cat-swatch" style="background-color: ${color};" aria-hidden="true"></span>
                <span>${Utils.escapeHtml(cat.categoria)}</span>
              </span>
              <span class="cat-bar-item__vals">
                <strong>${Utils.formatCurrency(cat.monto)}</strong>
                <span class="cat-bar-item__pct">${Utils.formatPercentage(sharePct)}${budgetPct}</span>
              </span>
            </div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill" style="width: ${Math.min(sharePct, 100).toFixed(1)}%; background-color: ${color};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const centerValue =
      total > 0 ? Utils.formatPercentage(resumen.porcentaje) : Utils.formatCurrency(resumen.gastado);
    const centerLabel = total > 0 ? 'Utilizado' : 'Gastado';

    return `
      <p class="sub-label" style="margin-bottom: 1rem;">Distribución visual por categoría</p>
      <div class="chart-layout">
        <div class="donut-wrap" aria-hidden="true">
          <svg class="donut-svg" viewBox="0 0 164 164">
            <circle cx="82" cy="82" r="${radius}" fill="none" stroke="#E8DFD3" stroke-width="20" />
            ${segments}
          </svg>
          <div class="donut-center">
            <span class="donut-center__label">${centerLabel}</span>
            <span class="donut-center__value">${centerValue}</span>
          </div>
        </div>
        <div class="cat-bars">
          ${bars}
        </div>
      </div>
    `;
  }

  /**
   * Inicializa la interfaz independiente del Budget Planner.
   * @param {object} [options]
   * @param {function} [options.onChange] - Callback opcional al actualizar datos.
   */
  function init(options = {}) {
    if (typeof document === 'undefined') return null;

    const Utils = root.Evently && root.Evently.Utils;
    if (!Utils) return null;

    const totalInput = document.getElementById('bp-total-budget');
    const totalError = document.getElementById('bp-total-error');
    const budgetPresets = document.getElementById('bp-budget-presets');
    const form = document.getElementById('bp-expense-form');
    const formTitle = document.getElementById('bp-form-title');
    const editBanner = document.getElementById('bp-edit-banner');
    const cancelEditBtn = document.getElementById('bp-cancel-edit');
    const submitBtn = document.getElementById('bp-submit-btn');
    const categorySelect = document.getElementById('bp-category');
    const descriptionInput = document.getElementById('bp-description');
    const amountInput = document.getElementById('bp-amount');
    const paymentStatusSelect = document.getElementById('bp-payment-status');
    const formError = document.getElementById('bp-form-error');
    const clearBtn = document.getElementById('bp-clear-expenses');
    const copySummaryBtn = document.getElementById('bp-copy-summary');
    const copyFeedback = document.getElementById('bp-copy-feedback');

    const statTotal = document.getElementById('bp-stat-total');
    const statSpent = document.getElementById('bp-stat-spent');
    const statAvailable = document.getElementById('bp-stat-available');
    const statAvailableLabel = document.getElementById('bp-stat-available-label');
    const statPercentage = document.getElementById('bp-stat-percentage');
    const statPaid = document.getElementById('bp-stat-paid');
    const statPending = document.getElementById('bp-stat-pending');
    const statTopCategory = document.getElementById('bp-stat-top-category');
    const progressFill = document.getElementById('bp-progress-fill');
    const progressBar = document.getElementById('bp-progress-bar');
    const statusBadge = document.getElementById('bp-status-badge');
    const statusDescription = document.getElementById('bp-status-description');
    const insightCard = document.getElementById('bp-insight-card');
    const insightTitle = document.getElementById('bp-insight-title');
    const insightText = document.getElementById('bp-insight-text');

    const expensesToolbar = document.getElementById('bp-expenses-toolbar');
    const filterCategorySelect = document.getElementById('bp-filter-category');
    const filterStatusSelect = document.getElementById('bp-filter-status');
    const sortOrderSelect = document.getElementById('bp-sort-order');
    const expensesList = document.getElementById('bp-expenses-list');
    const expensesCount = document.getElementById('bp-expenses-count');
    const categoryBreakdown = document.getElementById('bp-category-breakdown');

    if (!totalInput || !form) return null;

    let state = Utils.loadFromStorage(STORAGE_KEY, {
      total: 10000,
      gastos: [],
    });

    // Sanitización inicial del estado almacenado
    if (!Number.isFinite(Number(state.total)) || Number(state.total) < 0) {
      state.total = 0;
    }
    if (!Array.isArray(state.gastos)) {
      state.gastos = [];
    } else {
      state.gastos = state.gastos.map((g) => ({
        id: g.id || Utils.createId('gasto'),
        categoria: g.categoria || 'Otros gastos',
        descripcion: g.descripcion || g.categoria || 'Gasto',
        monto: Number.isFinite(Number(g.monto)) && Number(g.monto) >= 0 ? Number(g.monto) : 0,
        estado: g.estado === 'pendiente' ? 'pendiente' : 'pagado',
      }));
    }

    let editingId = null;
    let activeCategoryFilter = 'all';
    let activeStatusFilter = 'all';
    let activeSort = 'recent';
    let copyTimer = null;

    // Poblar categorías si el select está vacío
    if (categorySelect && categorySelect.options.length === 0) {
      DEFAULT_CATEGORIES.forEach((cat) => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
      });
    }

    function persist() {
      Utils.saveToStorage(STORAGE_KEY, state);
    }

    function exitEditMode() {
      editingId = null;
      if (formTitle) formTitle.textContent = '2. Registrar nuevo gasto';
      if (editBanner) editBanner.hidden = true;
      if (submitBtn) submitBtn.textContent = 'Agregar gasto';
      descriptionInput.value = '';
      amountInput.value = '';
      if (paymentStatusSelect) paymentStatusSelect.value = 'pagado';
      formError.textContent = '';
      amountInput.classList.remove('is-invalid');
      categorySelect.classList.remove('is-invalid');
    }

    function enterEditMode(gasto) {
      editingId = gasto.id;
      if (formTitle) formTitle.textContent = '2. Editar gasto seleccionado';
      if (editBanner) editBanner.hidden = false;
      if (submitBtn) submitBtn.textContent = 'Guardar cambios';
      categorySelect.value = gasto.categoria;
      descriptionInput.value = gasto.descripcion === gasto.categoria ? '' : gasto.descripcion;
      amountInput.value = String(gasto.monto);
      if (paymentStatusSelect) {
        paymentStatusSelect.value = gasto.estado === 'pendiente' ? 'pendiente' : 'pagado';
      }
      formError.textContent = '';
      amountInput.classList.remove('is-invalid');
      amountInput.focus();
      render();
    }

    function syncBudgetPresetChips() {
      if (!budgetPresets) return;
      budgetPresets.querySelectorAll('[data-budget]').forEach((btn) => {
        const val = Number(btn.dataset.budget);
        btn.classList.toggle('is-active', val === state.total);
      });
    }

    function syncCategoryFilterOptions() {
      if (!filterCategorySelect) return;
      const presentCategories = Array.from(new Set(state.gastos.map((g) => g.categoria)));
      const currentVal = activeCategoryFilter;

      filterCategorySelect.innerHTML = '<option value="all">Todas las categorías</option>';
      presentCategories.forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filterCategorySelect.appendChild(opt);
      });

      if (currentVal !== 'all' && presentCategories.includes(currentVal)) {
        filterCategorySelect.value = currentVal;
      } else {
        activeCategoryFilter = 'all';
        filterCategorySelect.value = 'all';
      }
    }

    function getVisibleExpenses() {
      let list = state.gastos.filter((g) => {
        if (activeCategoryFilter !== 'all' && g.categoria !== activeCategoryFilter) return false;
        const est = g.estado === 'pendiente' ? 'pendiente' : 'pagado';
        if (activeStatusFilter !== 'all' && est !== activeStatusFilter) return false;
        return true;
      });

      if (activeSort === 'amount-desc') {
        list = [...list].sort((a, b) => b.monto - a.monto);
      } else if (activeSort === 'amount-asc') {
        list = [...list].sort((a, b) => a.monto - b.monto);
      }

      return list;
    }

    function notify(resumen, pagos) {
      if (typeof options.onChange === 'function') {
        options.onChange({
          total: state.total,
          gastos: state.gastos,
          pagos,
          ...resumen,
        });
      }
    }

    function render() {
      const resumen = calcularPresupuesto(state.total, state.gastos);
      const estado = obtenerEstadoPresupuesto(state.total, resumen);
      const agrupado = agruparPorCategoria(state.gastos);
      const pagos = calcularDesglosePagos(state.gastos);
      const insight = generarRecomendacion(state.total, resumen, agrupado, pagos, Utils.formatCurrency);

      syncBudgetPresetChips();
      syncCategoryFilterOptions();

      statTotal.textContent = Utils.formatCurrency(state.total);
      statSpent.textContent = Utils.formatCurrency(resumen.gastado);

      if (resumen.disponible < 0) {
        statAvailableLabel.textContent = 'Excedente sobre presupuesto';
        statAvailable.textContent = `-${Utils.formatCurrency(Math.abs(resumen.disponible))}`;
        statAvailable.classList.add('is-danger');
      } else {
        statAvailableLabel.textContent = 'Disponible';
        statAvailable.textContent = Utils.formatCurrency(resumen.disponible);
        statAvailable.classList.remove('is-danger');
      }

      const displayPct =
        state.total === 0 && resumen.gastado > 0
          ? 'Sin límite'
          : Utils.formatPercentage(resumen.porcentaje);
      statPercentage.textContent = displayPct;

      const clampedBarWidth =
        state.total === 0 && resumen.gastado > 0
          ? 100
          : Math.min(Math.max(resumen.porcentaje, 0), 100);
      progressFill.style.width = `${clampedBarWidth}%`;
      progressFill.dataset.status = estado.code;
      if (progressBar) {
        progressBar.setAttribute('aria-valuenow', String(Math.round(clampedBarWidth)));
      }

      statusBadge.textContent = estado.label;
      statusBadge.dataset.status = estado.code;
      statusDescription.textContent = estado.description;

      // Sub-métricas de pagos y categoría líder
      if (statPaid) statPaid.textContent = Utils.formatCurrency(pagos.pagado);
      if (statPending) statPending.textContent = Utils.formatCurrency(pagos.pendiente);
      if (statTopCategory) {
        if (agrupado.length > 0 && resumen.gastado > 0) {
          const top = agrupado[0];
          const pct = Utils.formatPercentage((top.monto / resumen.gastado) * 100);
          statTopCategory.textContent = `${top.categoria} (${pct})`;
          statTopCategory.title = `${top.categoria}: ${Utils.formatCurrency(top.monto)} (${pct})`;
        } else {
          statTopCategory.textContent = '—';
          statTopCategory.title = '';
        }
      }

      // Tarjeta de diagnóstico
      if (insightCard) insightCard.dataset.tone = insight.tone;
      if (insightTitle) insightTitle.textContent = insight.title;
      if (insightText) insightText.textContent = insight.message;

      // Gráfica visual por categoría
      if (categoryBreakdown) {
        if (agrupado.length === 0) {
          categoryBreakdown.innerHTML = '';
          categoryBreakdown.hidden = true;
        } else {
          categoryBreakdown.hidden = false;
          categoryBreakdown.innerHTML = buildCategoryChartHtml(agrupado, resumen, state.total, Utils);
        }
      }

      // Toolbar, contador y lista de gastos
      const visible = getVisibleExpenses();
      const isFiltered = activeCategoryFilter !== 'all' || activeStatusFilter !== 'all';

      if (state.gastos.length === 0) {
        expensesCount.textContent = '0 gastos registrados';
      } else if (isFiltered) {
        expensesCount.textContent = `Mostrando ${visible.length} de ${state.gastos.length} gastos`;
      } else {
        expensesCount.textContent =
          state.gastos.length === 1
            ? '1 gasto registrado'
            : `${state.gastos.length} gastos registrados`;
      }

      if (clearBtn) clearBtn.hidden = state.gastos.length === 0;
      if (copySummaryBtn) copySummaryBtn.hidden = state.gastos.length === 0 && state.total === 0;
      if (expensesToolbar) expensesToolbar.hidden = state.gastos.length === 0;

      if (state.gastos.length === 0) {
        expensesList.innerHTML = `
          <div class="empty-state">
            <p class="empty-state__title">Aún no hay gastos registrados</p>
            <p class="empty-state__text">Agrega el primer gasto con su categoría y monto, o prueba alguno de los escenarios rápidos del PRD arriba.</p>
          </div>
        `;
      } else if (visible.length === 0) {
        expensesList.innerHTML = `
          <div class="empty-state">
            <p class="empty-state__title">Sin gastos en este filtro</p>
            <p class="empty-state__text">Cambia el filtro de categoría o estado de pago para ver todos tus gastos.</p>
          </div>
        `;
      } else {
        expensesList.innerHTML = visible
          .map((gasto) => {
            const pctOfBudget =
              state.total > 0 ? Utils.formatPercentage((gasto.monto / state.total) * 100) : null;
            const isPending = gasto.estado === 'pendiente';
            const isEditing = editingId === gasto.id;

            return `
              <li class="item-row${isEditing ? ' is-editing' : ''}" data-id="${Utils.escapeHtml(gasto.id)}">
                <div class="item-row__main">
                  <div class="item-row__tags">
                    <span class="item-row__tag">${Utils.escapeHtml(gasto.categoria)}</span>
                    <button
                      type="button"
                      class="payment-pill ${isPending ? 'payment-pill--pending' : 'payment-pill--paid'}"
                      data-action="toggle-status"
                      data-id="${Utils.escapeHtml(gasto.id)}"
                      title="Haz clic para cambiar entre Pagado y Pendiente"
                    >
                      ${isPending ? '○ Pendiente' : '✓ Pagado'}
                    </button>
                  </div>
                  <span class="item-row__title">${Utils.escapeHtml(gasto.descripcion || gasto.categoria)}</span>
                </div>
                <div class="item-row__meta">
                  <div class="item-row__amount-group">
                    <strong class="item-row__amount">${Utils.formatCurrency(gasto.monto)}</strong>
                    ${pctOfBudget ? `<span class="item-row__sub">${pctOfBudget}</span>` : ''}
                  </div>
                  <div class="item-row__btns">
                    <button
                      type="button"
                      class="icon-btn icon-btn--edit"
                      data-action="edit-expense"
                      data-id="${Utils.escapeHtml(gasto.id)}"
                      aria-label="Editar gasto ${Utils.escapeHtml(gasto.descripcion || gasto.categoria)}"
                      title="Editar gasto"
                    >
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="icon-btn"
                      data-action="delete-expense"
                      data-id="${Utils.escapeHtml(gasto.id)}"
                      aria-label="Eliminar gasto ${Utils.escapeHtml(gasto.descripcion || gasto.categoria)}"
                      title="Eliminar gasto"
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </li>
            `;
          })
          .join('');
      }

      notify(resumen, pagos);
    }

    function loadScenario(scenarioKey) {
      exitEditMode();
      activeCategoryFilter = 'all';
      activeStatusFilter = 'all';
      if (filterStatusSelect) filterStatusSelect.value = 'all';

      if (scenarioKey === 'agotado') {
        // Prueba 2 del PRD: Presupuesto agotado (100%, $0 disponible)
        state = {
          total: 8000,
          gastos: [
            { id: Utils.createId('gasto'), categoria: 'Lugar y renta', descripcion: 'Renta de terraza completa', monto: 4500, estado: 'pagado' },
            { id: Utils.createId('gasto'), categoria: 'Alimentos y bebidas', descripcion: 'Menú y bebidas para invitados', monto: 2500, estado: 'pagado' },
            { id: Utils.createId('gasto'), categoria: 'Decoración y flores', descripcion: 'Iluminación y arreglo floral', monto: 1000, estado: 'pendiente' },
          ],
        };
      } else if (scenarioKey === 'excedido') {
        // Prueba 3 del PRD: Gastos superiores al presupuesto (excedido)
        state = {
          total: 5000,
          gastos: [
            { id: Utils.createId('gasto'), categoria: 'Alimentos y bebidas', descripcion: 'Banquete y barra de café', monto: 3500, estado: 'pagado' },
            { id: Utils.createId('gasto'), categoria: 'Música y entretenimiento', descripcion: 'DJ y audio ambiental', monto: 1800, estado: 'pendiente' },
            { id: Utils.createId('gasto'), categoria: 'Decoración y flores', descripcion: 'Arco floral y señalética', monto: 1200, estado: 'pagado' },
          ],
        };
      } else {
        // Prueba 1 / Caso exacto del PRD: presupuesto $10,000 y gastos $6,000 -> $4,000 disponibles (60%)
        state = {
          total: 10000,
          gastos: [
            { id: Utils.createId('gasto'), categoria: 'Lugar y renta', descripcion: 'Anticipo del jardín', monto: 2500, estado: 'pagado' },
            { id: Utils.createId('gasto'), categoria: 'Alimentos y bebidas', descripcion: 'Servicio de catering inicial', monto: 2000, estado: 'pagado' },
            { id: Utils.createId('gasto'), categoria: 'Decoración y flores', descripcion: 'Centros de mesa y velas', monto: 1500, estado: 'pendiente' },
          ],
        };
      }

      totalInput.value = String(state.total);
      totalError.textContent = '';
      totalInput.classList.remove('is-invalid');
      persist();
      render();
    }

    function buildPlainSummaryText() {
      const resumen = calcularPresupuesto(state.total, state.gastos);
      const estado = obtenerEstadoPresupuesto(state.total, resumen);
      const pagos = calcularDesglosePagos(state.gastos);
      const lines = [
        'EVENTLY — Resumen de Budget Planner',
        `Presupuesto total: ${Utils.formatCurrency(state.total)}`,
        `Total gastado: ${Utils.formatCurrency(resumen.gastado)} (${Utils.formatPercentage(resumen.porcentaje)})`,
        `Disponible: ${resumen.disponible < 0 ? '-' + Utils.formatCurrency(Math.abs(resumen.disponible)) : Utils.formatCurrency(resumen.disponible)}`,
        `Estado: ${estado.label}`,
        `Pagado: ${Utils.formatCurrency(pagos.pagado)} | Pendiente: ${Utils.formatCurrency(pagos.pendiente)}`,
      ];

      if (state.gastos.length > 0) {
        lines.push('', 'Detalle de gastos:');
        state.gastos.forEach((g, idx) => {
          const badge = g.estado === 'pendiente' ? 'Pendiente' : 'Pagado';
          lines.push(`${idx + 1}. [${g.categoria}] ${g.descripcion} — ${Utils.formatCurrency(g.monto)} (${badge})`);
        });
      }

      return lines.join('\n');
    }

    function showCopyMessage(msg) {
      if (!copyFeedback) return;
      copyFeedback.textContent = msg;
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        copyFeedback.textContent = '';
      }, 3200);
    }

    // Sincronizar input inicial
    totalInput.value = state.total > 0 ? String(state.total) : '';

    totalInput.addEventListener('input', () => {
      const check = Utils.validateNumberInput(totalInput.value, {
        label: 'El presupuesto total',
        allowZero: true,
        required: false,
      });

      if (!check.valid) {
        totalError.textContent = check.error;
        totalInput.classList.add('is-invalid');
        return;
      }

      totalError.textContent = '';
      totalInput.classList.remove('is-invalid');
      state.total = check.value;
      persist();
      render();
    });

    if (budgetPresets) {
      budgetPresets.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-budget]');
        if (!btn) return;
        const amount = Number(btn.dataset.budget);
        if (!Number.isFinite(amount) || amount < 0) return;
        state.total = amount;
        totalInput.value = String(amount);
        totalError.textContent = '';
        totalInput.classList.remove('is-invalid');
        persist();
        render();
      });
    }

    document.querySelectorAll('[data-bp-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => {
        loadScenario(btn.dataset.bpScenario);
      });
    });

    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', () => {
        exitEditMode();
        render();
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const categoria = (categorySelect.value || '').trim();
      const descripcion = (descriptionInput.value || '').trim();
      const estadoPago = paymentStatusSelect && paymentStatusSelect.value === 'pendiente' ? 'pendiente' : 'pagado';
      const amountCheck = Utils.validateNumberInput(amountInput.value, {
        label: 'La cantidad gastada',
        allowZero: false,
        required: true,
      });

      if (!categoria) {
        formError.textContent = 'Selecciona una categoría para el gasto.';
        categorySelect.classList.add('is-invalid');
        return;
      }
      categorySelect.classList.remove('is-invalid');

      if (!amountCheck.valid) {
        formError.textContent = amountCheck.error;
        amountInput.classList.add('is-invalid');
        amountInput.focus();
        return;
      }

      formError.textContent = '';
      amountInput.classList.remove('is-invalid');

      if (editingId) {
        state.gastos = state.gastos.map((g) =>
          g.id === editingId
            ? {
                ...g,
                categoria,
                descripcion: descripcion || categoria,
                monto: amountCheck.value,
                estado: estadoPago,
              }
            : g
        );
        exitEditMode();
      } else {
        state.gastos.unshift({
          id: Utils.createId('gasto'),
          categoria,
          descripcion: descripcion || categoria,
          monto: amountCheck.value,
          estado: estadoPago,
        });
        descriptionInput.value = '';
        amountInput.value = '';
      }

      persist();
      render();
      amountInput.focus();
    });

    expensesList.addEventListener('click', (event) => {
      const toggleBtn = event.target.closest('[data-action="toggle-status"]');
      if (toggleBtn) {
        const id = toggleBtn.dataset.id;
        state.gastos = state.gastos.map((g) =>
          g.id === id ? { ...g, estado: g.estado === 'pendiente' ? 'pagado' : 'pendiente' } : g
        );
        persist();
        render();
        return;
      }

      const editBtn = event.target.closest('[data-action="edit-expense"]');
      if (editBtn) {
        const gasto = state.gastos.find((g) => g.id === editBtn.dataset.id);
        if (gasto) enterEditMode(gasto);
        return;
      }

      const deleteBtn = event.target.closest('[data-action="delete-expense"]');
      if (deleteBtn) {
        const id = deleteBtn.dataset.id;
        if (editingId === id) exitEditMode();
        state.gastos = state.gastos.filter((g) => g.id !== id);
        persist();
        render();
      }
    });

    if (filterCategorySelect) {
      filterCategorySelect.addEventListener('change', () => {
        activeCategoryFilter = filterCategorySelect.value;
        render();
      });
    }

    if (filterStatusSelect) {
      filterStatusSelect.addEventListener('change', () => {
        activeStatusFilter = filterStatusSelect.value;
        render();
      });
    }

    if (sortOrderSelect) {
      sortOrderSelect.addEventListener('change', () => {
        activeSort = sortOrderSelect.value;
        render();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        exitEditMode();
        state.gastos = [];
        persist();
        render();
      });
    }

    if (copySummaryBtn) {
      copySummaryBtn.addEventListener('click', () => {
        const summaryText = buildPlainSummaryText();
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard
            .writeText(summaryText)
            .then(() => showCopyMessage('Resumen copiado al portapapeles.'))
            .catch(() => showCopyMessage('No se pudo copiar automáticamente.'));
        } else {
          showCopyMessage('Tu navegador no permite copiar al portapapeles en este modo.');
        }
      });
    }

    render();

    return {
      setTotal(newTotal) {
        const num = Number(newTotal);
        if (!Number.isFinite(num) || num < 0) return;
        state.total = Math.round(num * 100) / 100;
        totalInput.value = String(state.total);
        totalError.textContent = '';
        totalInput.classList.remove('is-invalid');
        persist();
        render();
      },
      loadScenario,
      loadDemo() {
        loadScenario('suficiente');
      },
      reset() {
        exitEditMode();
        state = { total: 0, gastos: [] };
        activeCategoryFilter = 'all';
        activeStatusFilter = 'all';
        activeSort = 'recent';
        if (filterStatusSelect) filterStatusSelect.value = 'all';
        if (sortOrderSelect) sortOrderSelect.value = 'recent';
        totalInput.value = '';
        totalError.textContent = '';
        totalInput.classList.remove('is-invalid');
        persist();
        render();
      },
      getSummary() {
        const resumen = calcularPresupuesto(state.total, state.gastos);
        const pagos = calcularDesglosePagos(state.gastos);
        return {
          total: state.total,
          gastos: state.gastos,
          pagado: pagos.pagado,
          pendiente: pagos.pendiente,
          ...resumen,
        };
      },
    };
  }

  const BudgetPlanner = {
    calcularPresupuesto,
    obtenerEstadoPresupuesto,
    agruparPorCategoria,
    calcularDesglosePagos,
    generarRecomendacion,
    init,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BudgetPlanner;
  } else {
    root.Evently = root.Evently || {};
    root.Evently.BudgetPlanner = BudgetPlanner;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
