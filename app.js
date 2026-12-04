/**
 * Evently — Controlador global de navegación, animaciones y contadores
 * Compartido entre la landing page, los 3 snippets independientes y el Panel de Registros.
 */
(function (root) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const Evently = root.Evently || {};
    const { RecordsService } = Evently;

    // 1. Navegación sticky y menú móvil
    const header = document.getElementById('site-header');
    const menuToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');

    function handleHeaderScroll() {
      if (!header) return;
      header.classList.toggle('is-scrolled', window.scrollY > 18);
    }

    window.addEventListener('scroll', handleHeaderScroll, { passive: true });
    handleHeaderScroll();

    if (menuToggle && navMenu) {
      menuToggle.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
      });

      navMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          navMenu.classList.remove('is-open');
          menuToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // 2. Animaciones sutiles al entrar en vista
    const revealEls = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
      revealEls.forEach((el) => observer.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }

    // 3. Sincronizar badges de registros en navegación y landing
    function syncRecordBadges() {
      if (!RecordsService) return;
      const stats = RecordsService.getStats();

      document.querySelectorAll('[data-records-badge]').forEach((el) => {
        el.textContent = String(stats.total);
        el.hidden = stats.total === 0;
      });

      document.querySelectorAll('[data-snippet-count]').forEach((el) => {
        const key = el.dataset.snippetCount;
        const count = stats.bySnippet[key] || 0;
        el.textContent = count === 1 ? '1 registro' : `${count} registros`;
      });

      const landingTotal = document.getElementById('landing-records-total');
      if (landingTotal) {
        landingTotal.textContent =
          stats.total === 1 ? '1 interacción registrada' : `${stats.total} interacciones registradas`;
      }
    }

    syncRecordBadges();
    window.addEventListener('evently:records-updated', syncRecordBadges);
    window.addEventListener('storage', syncRecordBadges);
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
