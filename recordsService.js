/**
 * Evently — Servicio Local de Registros (localStorage)
 * Centraliza el guardado, consulta, filtrado y exportación (CSV / JSON)
 * de las interacciones realizadas en los 3 snippets independientes.
 */
(function (root) {
  'use strict';

  const RECORDS_KEY = 'evently_records_v1';
  const SESSION_KEY = 'evently_current_session_v1';
  const META_KEY = 'evently_event_meta_v1';

  const SNIPPET_LABELS = {
    budget: 'Budget Planner',
    calculator: 'Event Calculator',
    tasks: 'Task Manager',
  };

  function generateSessionId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SES-${code}`;
  }

  /**
   * Obtiene el ID de sesión actual o crea uno automáticamente.
   * @returns {string}
   */
  function getSessionId() {
    const Utils = root.Evently && root.Evently.Utils;
    if (!Utils) return generateSessionId();

    let sessionId = Utils.loadFromStorage(SESSION_KEY, null);
    if (!sessionId || typeof sessionId !== 'string') {
      sessionId = generateSessionId();
      Utils.saveToStorage(SESSION_KEY, sessionId);
    }
    return sessionId;
  }

  /**
   * Inicia un nuevo ID de sesión (útil para probar con un nuevo usuario en el mismo equipo).
   * @returns {string}
   */
  function startNewSession() {
    const Utils = root.Evently && root.Evently.Utils;
    const nextId = generateSessionId();
    if (Utils) {
      Utils.saveToStorage(SESSION_KEY, nextId);
    }
    return nextId;
  }

  /**
   * Obtiene o actualiza el contexto opcional del evento (nombre y tipo).
   */
  function getEventContext() {
    const Utils = root.Evently && root.Evently.Utils;
    const fallback = { nombre: '', tipo: 'Cumpleaños' };
    if (!Utils) return fallback;
    const saved = Utils.loadFromStorage(META_KEY, fallback);
    return {
      nombre: typeof saved.nombre === 'string' ? saved.nombre : '',
      tipo: typeof saved.tipo === 'string' && saved.tipo ? saved.tipo : 'Cumpleaños',
    };
  }

  function saveEventContext(context) {
    const Utils = root.Evently && root.Evently.Utils;
    if (!Utils) return;
    Utils.saveToStorage(META_KEY, {
      nombre: String(context.nombre || '').trim(),
      tipo: String(context.tipo || 'Cumpleaños').trim() || 'Cumpleaños',
    });
  }

  /**
   * Obtiene todos los registros guardados (más recientes primero).
   * @param {string} [snippetFilter] - 'budget' | 'calculator' | 'tasks' | undefined
   * @returns {Array<object>}
   */
  function getRecords(snippetFilter) {
    const Utils = root.Evently && root.Evently.Utils;
    const all = Utils ? Utils.loadFromStorage(RECORDS_KEY, []) : [];
    const safeList = Array.isArray(all) ? all : [];
    if (snippetFilter && snippetFilter !== 'all') {
      return safeList.filter((r) => r.snippet === snippetFilter);
    }
    return safeList;
  }

  /**
   * Guarda un nuevo registro de interacción de un snippet.
   * @param {object} params
   * @param {'budget'|'calculator'|'tasks'} params.snippet
   * @param {string} [params.eventName]
   * @param {string} [params.eventType]
   * @param {string} params.summaryText
   * @param {object} params.data
   * @returns {object} El registro guardado
   */
  function saveRecord({ snippet, eventName = '', eventType = '', summaryText = '', data = {} }) {
    const Utils = root.Evently && root.Evently.Utils;
    const records = getRecords();

    const record = {
      id: Utils ? Utils.createId('reg') : `reg_${Date.now()}`,
      sessionId: getSessionId(),
      snippet,
      snippetLabel: SNIPPET_LABELS[snippet] || snippet,
      eventName: String(eventName || '').trim() || 'Evento sin nombre',
      eventType: String(eventType || '').trim() || 'No especificado',
      summaryText: String(summaryText || '').trim(),
      createdAt: new Date().toISOString(),
      data,
    };

    records.unshift(record);
    if (Utils) {
      Utils.saveToStorage(RECORDS_KEY, records);
    }

    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('evently:records-updated', { detail: { count: records.length, record } }));
    }

    return record;
  }

  /**
   * Elimina un registro específico por ID.
   * @param {string} id
   * @returns {Array<object>}
   */
  function deleteRecord(id) {
    const Utils = root.Evently && root.Evently.Utils;
    const next = getRecords().filter((r) => r.id !== id);
    if (Utils) {
      Utils.saveToStorage(RECORDS_KEY, next);
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('evently:records-updated', { detail: { count: next.length } }));
    }
    return next;
  }

  /**
   * Limpia todos los registros guardados (o los de un snippet específico).
   * @param {string} [snippetFilter]
   * @returns {Array<object>}
   */
  function clearRecords(snippetFilter) {
    const Utils = root.Evently && root.Evently.Utils;
    const next =
      snippetFilter && snippetFilter !== 'all'
        ? getRecords().filter((r) => r.snippet !== snippetFilter)
        : [];
    if (Utils) {
      Utils.saveToStorage(RECORDS_KEY, next);
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('evently:records-updated', { detail: { count: next.length } }));
    }
    return next;
  }

  /**
   * Calcula métricas agregadas sobre los registros guardados.
   * @returns {object}
   */
  function getStats() {
    const all = getRecords();
    const budget = all.filter((r) => r.snippet === 'budget');
    const calculator = all.filter((r) => r.snippet === 'calculator');
    const tasks = all.filter((r) => r.snippet === 'tasks');
    const sessions = new Set(all.map((r) => r.sessionId).filter(Boolean));

    const avgBudget =
      budget.length > 0
        ? budget.reduce((sum, r) => sum + (Number(r.data && r.data.total) || 0), 0) / budget.length
        : 0;

    const avgEstimatedCost =
      calculator.length > 0
        ? calculator.reduce((sum, r) => sum + (Number(r.data && r.data.total) || 0), 0) / calculator.length
        : 0;

    const avgTaskProgress =
      tasks.length > 0
        ? tasks.reduce((sum, r) => sum + (Number(r.data && r.data.porcentaje) || 0), 0) / tasks.length
        : 0;

    return {
      total: all.length,
      sessionsCount: sessions.size,
      bySnippet: {
        budget: budget.length,
        calculator: calculator.length,
        tasks: tasks.length,
      },
      averages: {
        budget: avgBudget,
        estimatedCost: avgEstimatedCost,
        taskProgress: avgTaskProgress,
      },
    };
  }

  /**
   * Formatea una marca temporal ISO a fecha y hora legible en español.
   * @param {string} isoStr
   * @returns {string}
   */
  function formatTimestamp(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  }

  /**
   * Genera contenido CSV (con BOM UTF-8 para Excel) de los registros proporcionados.
   * @param {Array<object>} records
   * @returns {string}
   */
  function buildCSV(records) {
    const escapeCell = (val) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'ID Registro',
      'Fecha y Hora',
      'ID Sesión',
      'Snippet',
      'Nombre del Evento',
      'Tipo de Evento',
      'Resumen',
      'Datos JSON',
    ];

    const rows = records.map((r) => [
      r.id,
      formatTimestamp(r.createdAt),
      r.sessionId,
      r.snippetLabel || r.snippet,
      r.eventName,
      r.eventType,
      r.summaryText,
      JSON.stringify(r.data || {}),
    ]);

    return '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  }

  /**
   * Descarga un archivo generado en el navegador.
   * @param {string} content
   * @param {string} filename
   * @param {string} mimeType
   */
  function triggerDownload(content, filename, mimeType) {
    if (typeof document === 'undefined') return;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function exportToCSV(records) {
    const list = Array.isArray(records) ? records : getRecords();
    const csv = buildCSV(list);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(csv, `evently-registros-${stamp}.csv`, 'text/csv;charset=utf-8;');
  }

  function exportToJSON(records) {
    const list = Array.isArray(records) ? records : getRecords();
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(JSON.stringify(list, null, 2), `evently-registros-${stamp}.json`, 'application/json;charset=utf-8;');
  }

  const RecordsService = {
    SNIPPET_LABELS,
    getSessionId,
    startNewSession,
    getEventContext,
    saveEventContext,
    getRecords,
    saveRecord,
    deleteRecord,
    clearRecords,
    getStats,
    formatTimestamp,
    buildCSV,
    exportToCSV,
    exportToJSON,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RecordsService;
  } else {
    root.Evently = root.Evently || {};
    root.Evently.RecordsService = RecordsService;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
