/**
 * Evently — Utilidades compartidas
 * Formateo de moneda/porcentaje, validación de entradas y persistencia en localStorage.
 */
(function (root) {
  'use strict';

  const currencyFormatter = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  /**
   * Formatea un valor numérico como moneda ($10,000.00).
   * @param {number} value
   * @returns {string}
   */
  function formatCurrency(value) {
    const safeValue = Number.isFinite(value) ? value : 0;
    return currencyFormatter.format(safeValue);
  }

  /**
   * Formatea un porcentaje redondeado limpiamente (hasta 1 decimal si aplica).
   * @param {number} value
   * @returns {string}
   */
  function formatPercentage(value) {
    const safeValue = Number.isFinite(value) ? value : 0;
    const rounded = Math.round(safeValue * 10) / 10;
    return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}%`;
  }

  /**
   * Formatea una fecha YYYY-MM-DD a formato legible en español (ej. 15 may 2026).
   * @param {string} dateStr
   * @returns {string}
   */
  function formatDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return 'Sin fecha';
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (Number.isNaN(date.getTime())) return dateStr;
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  /**
   * Determina si una fecha YYYY-MM-DD ya venció respecto al día local actual.
   * @param {string} dateStr
   * @returns {boolean}
   */
  function isPastDate(dateStr) {
    if (!dateStr) return false;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return false;
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return target < today;
  }

  /**
   * Valida y parsea una entrada numérica.
   * @param {string|number} rawValue
   * @param {object} options
   * @param {string} [options.label='El valor']
   * @param {boolean} [options.allowZero=true]
   * @param {boolean} [options.integerOnly=false]
   * @param {boolean} [options.required=true]
   * @returns {{ valid: boolean, value: number|null, error: string|null }}
   */
  function validateNumberInput(rawValue, options = {}) {
    const {
      label = 'El valor',
      allowZero = true,
      integerOnly = false,
      required = true,
    } = options;

    const str = rawValue === null || rawValue === undefined ? '' : String(rawValue).trim();

    if (str === '') {
      if (required) {
        return { valid: false, value: null, error: `${label} es obligatorio.` };
      }
      return { valid: true, value: 0, error: null };
    }

    const num = Number(str);
    if (!Number.isFinite(num)) {
      return { valid: false, value: null, error: `${label} debe ser un número válido.` };
    }

    if (num < 0) {
      return { valid: false, value: null, error: `${label} no puede ser un valor negativo.` };
    }

    if (!allowZero && num === 0) {
      return { valid: false, value: null, error: `${label} debe ser mayor a cero.` };
    }

    if (integerOnly && !Number.isInteger(num)) {
      return { valid: false, value: null, error: `${label} debe ser un número entero.` };
    }

    return { valid: true, value: num, error: null };
  }

  /**
   * Escapa caracteres HTML para evitar inyección en plantillas dinámicas.
   * @param {string} text
   * @returns {string}
   */
  function escapeHtml(text) {
    return String(text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Guarda un valor en localStorage de forma segura.
   * @param {string} key
   * @param {any} value
   */
  function saveToStorage(key, value) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (_err) {
      // Ignora fallos de cuota o modo privado sin romper la interfaz
    }
  }

  /**
   * Recupera un valor de localStorage con fallback seguro.
   * @param {string} key
   * @param {any} fallback
   * @returns {any}
   */
  function loadFromStorage(key, fallback) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) {
          return JSON.parse(raw);
        }
      }
    } catch (_err) {
      return fallback;
    }
    return fallback;
  }

  /**
   * Genera un identificador corto único.
   * @param {string} prefix
   * @returns {string}
   */
  function createId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  const Utils = {
    formatCurrency,
    formatPercentage,
    formatDate,
    isPastDate,
    validateNumberInput,
    escapeHtml,
    saveToStorage,
    loadFromStorage,
    createId,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
  } else {
    root.Evently = root.Evently || {};
    root.Evently.Utils = Utils;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
