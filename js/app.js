/* ==========================================================================
   Main Application Controller — Alderney Vintage Library Management System
   Handles SPA routing, Dashboard rendering, Top Bar Search, Notifications,
   Sidebar Collapse, Mobile Drawer, Modals, Confirmations, and Toasts.
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  var VIEW_TITLES = {
    dashboard: 'Dashboard',
    books: 'Books',
    members: 'Members',
    borrow: 'Borrow Books',
    return: 'Return Books',
    transactions: 'Transactions',
    categories: 'Categories',
    reports: 'Reports',
    settings: 'Settings',
  };

  var currentView = 'dashboard';
  var confirmCallback = null;

  /* ------------------------------------------------------------------------
     DASHBOARD VIEW
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    var settings = S.getSettings();
    var stats = S.getStats();
    var books = S.getBooks();
    var activities = S.getActivities().slice(0, 6);
    var monthly = window.LibraryReports.getMonthlyStats(6);
    var popular = window.LibraryReports.getMostBorrowedBooks().slice(0, 5);
    var recentBooks = books.slice().sort(function (a, b) {
      return String(b.addedAt || '').localeCompare(String(a.addedAt || ''));
    }).slice(0, 5);

    var recentActivitiesHTML = activities.length === 0
      ? '<p class="text-muted" style="font-size:0.94rem;">No library activity recorded yet.</p>'
      : '<div class="activity-list">' +
          activities.map(function (a) {
            return (
              '<div class="activity-item">' +
                '<span class="activity-text">' + S.escapeHtml(a.message) + '</span>' +
                '<span class="activity-time">' + S.escapeHtml(S.formatRelativeTime(a.timestamp)) + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>';

    var recentBooksHTML = recentBooks.length === 0
      ? '<p class="text-muted" style="font-size:0.94rem;">No books added yet.</p>'
      : '<div class="mini-book-list">' +
          recentBooks.map(function (b) {
            return (
              '<button type="button" class="mini-book-row" data-open-book="' + S.escapeHtml(b.id) + '">' +
                '<div class="mini-cover">' + S.renderBookCoverHTML(b, true) + '</div>' +
                '<div class="mini-book-info">' +
                  '<div class="mini-book-title">' + S.escapeHtml(b.title) + '</div>' +
                  '<div class="mini-book-meta">' + S.escapeHtml(b.author) + ' &middot; ' + S.escapeHtml(b.category) + '</div>' +
                '</div>' +
                '<span class="mini-book-stat">' + b.availableCopies + '/' + b.totalCopies + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>';

    var popularHTML = popular.length === 0
      ? '<p class="text-muted" style="font-size:0.94rem;">Borrowing statistics will appear once loans are recorded.</p>'
      : '<div class="mini-book-list">' +
          popular.map(function (item) {
            var b = item.book;
            return (
              '<button type="button" class="mini-book-row" data-open-book="' + S.escapeHtml(b.id) + '">' +
                '<div class="mini-cover">' + S.renderBookCoverHTML(b, true) + '</div>' +
                '<div class="mini-book-info">' +
                  '<div class="mini-book-title">' + S.escapeHtml(b.title) + '</div>' +
                  '<div class="mini-book-meta">' + S.escapeHtml(b.author) + '</div>' +
                '</div>' +
                '<span class="mini-book-stat">' + item.count + ' ' + (item.count === 1 ? 'loan' : 'loans') + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>';

    var pendingFees = stats.overdueLoans.reduce(function (sum, t) {
      return sum + S.calculateLateFee(t);
    }, 0);

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">' + S.escapeHtml(settings.libraryName) + '</h2>' +
            '<p class="view-subtitle">' + S.escapeHtml(settings.address || 'Library Circulation Desk') + ' &middot; ' + S.formatDate(S.todayISO()) + '</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" data-quick-action="add-book">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
              'Add Book' +
            '</button>' +
            '<button type="button" class="btn btn-primary" data-quick-action="borrow">' +
              'Borrow Book' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<!-- Quick Actions -->' +
        '<div class="quick-actions-row">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-quick-action="add-member">Register Member</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-quick-action="return">Process Return</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-quick-action="transactions">Transaction Ledger</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-quick-action="reports">Print Reports</button>' +
        '</div>' +

        '<!-- Statistics Cards -->' +
        '<div class="kpi-grid">' +
          '<button type="button" class="kpi-card" data-nav-go="books">' +
            '<span class="kpi-label">Total Books</span>' +
            '<span class="kpi-value">' + stats.totalTitles + '</span>' +
            '<span class="kpi-note tabular-nums">' + stats.totalCopies + ' total copies</span>' +
          '</button>' +
          '<button type="button" class="kpi-card" data-nav-go="books">' +
            '<span class="kpi-label">Available Books</span>' +
            '<span class="kpi-value is-ok">' + stats.availableCopies + '</span>' +
            '<span class="kpi-note">Ready on shelves</span>' +
          '</button>' +
          '<button type="button" class="kpi-card" data-nav-go="return">' +
            '<span class="kpi-label">Borrowed Books</span>' +
            '<span class="kpi-value is-warn">' + stats.borrowedCopies + '</span>' +
            '<span class="kpi-note tabular-nums">' + stats.activeLoanCount + ' active loans</span>' +
          '</button>' +
          '<button type="button" class="kpi-card" data-nav-go="members">' +
            '<span class="kpi-label">Total Members</span>' +
            '<span class="kpi-value">' + stats.totalMembers + '</span>' +
            '<span class="kpi-note tabular-nums">' + stats.activeMembers + ' active patrons</span>' +
          '</button>' +
          '<button type="button" class="kpi-card" data-nav-go="return">' +
            '<span class="kpi-label">Overdue Books</span>' +
            '<span class="kpi-value ' + (stats.overdueCount > 0 ? 'is-err' : '') + '">' + stats.overdueCount + '</span>' +
            '<span class="kpi-note tabular-nums">' + S.formatCurrency(pendingFees) + ' accrued fines</span>' +
          '</button>' +
        '</div>' +

        '<!-- Charts Row -->' +
        '<div class="dashboard-grid-2">' +
          '<div class="panel">' +
            '<div class="panel-header">' +
              '<div>' +
                '<h3 class="panel-title">Monthly Circulation</h3>' +
                '<p class="panel-subtitle">Borrowed and returned volumes over the past 6 months</p>' +
              '</div>' +
              '<div class="chart-legend">' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--accent-gold);"></span>Borrowed</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--status-ok);"></span>Returned</span>' +
              '</div>' +
            '</div>' +
            '<div class="panel-body">' + window.LibraryReports.renderMonthlySVGChart(monthly) + '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<div>' +
                '<h3 class="panel-title">Shelf Availability</h3>' +
                '<p class="panel-subtitle">Current distribution of all copies</p>' +
              '</div>' +
            '</div>' +
            '<div class="panel-body">' + window.LibraryReports.renderAvailabilityDonut(stats) + '</div>' +
          '</div>' +
        '</div>' +

        '<!-- Lower Editorial Trio -->' +
        '<div class="dashboard-grid-3">' +
          '<div class="panel">' +
            '<div class="panel-header">' +
              '<h3 class="panel-title">Recent Activities</h3>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav-go="transactions">Ledger</button>' +
            '</div>' +
            '<div class="panel-body">' + recentActivitiesHTML + '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<h3 class="panel-title">Recently Added Books</h3>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav-go="books">All Books</button>' +
            '</div>' +
            '<div class="panel-body">' + recentBooksHTML + '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<h3 class="panel-title">Popular Books</h3>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav-go="reports">Reports</button>' +
            '</div>' +
            '<div class="panel-body">' + popularHTML + '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function bindDashboardEvents(container) {
    window.LibraryReports.bindChartTooltips(container);

    container.querySelectorAll('[data-nav-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-nav-go'));
      });
    });

    container.querySelectorAll('[data-open-book]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.LibraryBooks.openBookDetails(btn.getAttribute('data-open-book'));
      });
    });

    container.querySelectorAll('[data-quick-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.getAttribute('data-quick-action');
        if (action === 'add-book') window.LibraryBooks.openBookForm(null);
        else if (action === 'add-member') window.LibraryMembers.openMemberForm(null);
        else if (action === 'borrow') navigate('borrow');
        else if (action === 'return') navigate('return');
        else if (action === 'transactions') navigate('transactions');
        else if (action === 'reports') navigate('reports');
      });
    });
  }

  /* ------------------------------------------------------------------------
     NAVIGATION & SHELL CHROME
     ------------------------------------------------------------------------ */
  function navigate(view) {
    if (!VIEW_TITLES[view]) view = 'dashboard';
    currentView = view;

    document.querySelectorAll('.nav-item[data-nav]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-nav') === view);
    });

    var pageTitle = document.getElementById('page-title');
    if (pageTitle) pageTitle.textContent = VIEW_TITLES[view];

    closeMobileSidebar();
    closeNotifications();
    closeGlobalSearch();
    rerenderCurrent();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function rerenderCurrent() {
    var main = document.getElementById('main-content');
    if (!main) return;

    if (currentView === 'dashboard') {
      main.innerHTML = renderDashboard();
      bindDashboardEvents(main);
    } else if (currentView === 'books') {
      main.innerHTML = window.LibraryBooks.render();
      window.LibraryBooks.bindEvents(main);
    } else if (currentView === 'members') {
      main.innerHTML = window.LibraryMembers.render();
      window.LibraryMembers.bindEvents(main);
    } else if (currentView === 'borrow') {
      main.innerHTML = window.LibraryTransactions.renderBorrow();
      window.LibraryTransactions.bindBorrowEvents(main);
    } else if (currentView === 'return') {
      main.innerHTML = window.LibraryTransactions.renderReturn();
      window.LibraryTransactions.bindReturnEvents(main);
    } else if (currentView === 'transactions') {
      main.innerHTML = window.LibraryTransactions.renderHistory();
      window.LibraryTransactions.bindHistoryEvents(main);
    } else if (currentView === 'categories') {
      main.innerHTML = window.LibraryCategories.render();
      window.LibraryCategories.bindEvents(main);
    } else if (currentView === 'reports') {
      main.innerHTML = window.LibraryReports.render();
      window.LibraryReports.bindEvents(main);
    } else if (currentView === 'settings') {
      main.innerHTML = window.LibrarySettings.render();
      window.LibrarySettings.bindEvents(main);
    }
  }

  function refreshChrome() {
    var settings = S.getSettings();
    var stats = S.getStats();

    var libNameEl = document.getElementById('sidebar-library-name');
    if (libNameEl) libNameEl.textContent = settings.libraryName;

    var librarianEl = document.getElementById('topbar-librarian-name');
    if (librarianEl) librarianEl.textContent = settings.librarianName || 'Head Librarian';

    document.title = settings.libraryName + ' — Vintage Library Management System';

    var fineLabel = document.getElementById('sidebar-fine-label');
    if (fineLabel) fineLabel.textContent = S.formatCurrency(settings.dailyFine) + ' / day';

    var cBooks = document.getElementById('nav-count-books');
    if (cBooks) cBooks.textContent = String(stats.totalTitles);

    var cMembers = document.getElementById('nav-count-members');
    if (cMembers) cMembers.textContent = String(stats.totalMembers);

    var cOverdue = document.getElementById('nav-count-overdue');
    if (cOverdue) {
      cOverdue.textContent = String(stats.overdueCount);
      cOverdue.hidden = stats.overdueCount === 0;
    }

    var alerts = getAlerts();
    var badge = document.getElementById('notification-badge');
    if (badge) {
      badge.textContent = String(alerts.length);
      badge.hidden = alerts.length === 0;
    }
  }

  function getAlerts() {
    var books = S.getBooks();
    var members = S.getMembers();
    var active = S.getTransactions().filter(function (t) { return t.status !== 'Returned'; });
    var today = S.todayISO();
    var list = [];

    active.forEach(function (t) {
      var daysUntilDue = S.daysBetweenISO(today, t.dueDate);
      var book = books.find(function (b) { return b.id === t.bookId; });
      var member = members.find(function (m) { return m.id === t.memberId; });
      var title = book ? book.title : t.bookId;
      var patron = member ? member.name : t.memberId;

      if (daysUntilDue < 0) {
        var late = Math.abs(daysUntilDue);
        list.push({
          txnId: t.id,
          overdue: true,
          sort: daysUntilDue,
          title: title,
          desc: patron + ' · ' + late + ' day' + (late === 1 ? '' : 's') + ' overdue (' + S.formatCurrency(S.calculateLateFee(t)) + ' fine)',
        });
      } else if (daysUntilDue <= 3) {
        list.push({
          txnId: t.id,
          overdue: false,
          sort: daysUntilDue,
          title: title,
          desc: patron + ' · Due ' + (daysUntilDue === 0 ? 'today' : 'in ' + daysUntilDue + ' day' + (daysUntilDue === 1 ? '' : 's')),
        });
      }
    });

    return list.sort(function (a, b) { return a.sort - b.sort; });
  }

  function toggleNotifications() {
    var panel = document.getElementById('notification-panel');
    var btn = document.getElementById('notification-btn');
    if (!panel || !btn) return;
    if (!panel.hidden) {
      closeNotifications();
      return;
    }
    var alerts = getAlerts();
    var listHTML = alerts.length === 0
      ? '<div style="padding:20px;text-align:center;" class="text-muted">No overdue or upcoming return alerts.</div>'
      : alerts.map(function (a) {
          return (
            '<button type="button" class="notification-row' + (a.overdue ? ' is-overdue' : '') + '" data-alert-txn="' + S.escapeHtml(a.txnId) + '">' +
              '<span class="notification-row-title">' + S.escapeHtml(a.title) + '</span>' +
              '<span class="notification-row-desc">' + S.escapeHtml(a.desc) + '</span>' +
            '</button>'
          );
        }).join('');

    panel.innerHTML =
      '<div class="notification-panel-head">' +
        '<h3>Circulation Alerts</h3>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="notif-goto-return">View All</button>' +
      '</div>' +
      '<div class="notification-list">' + listHTML + '</div>';

    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');

    var gotoBtn = panel.querySelector('#notif-goto-return');
    if (gotoBtn) gotoBtn.addEventListener('click', function () { navigate('return'); });

    panel.querySelectorAll('[data-alert-txn]').forEach(function (row) {
      row.addEventListener('click', function () {
        closeNotifications();
        window.LibraryTransactions.openReturnModal(row.getAttribute('data-alert-txn'));
      });
    });
  }

  function closeNotifications() {
    var panel = document.getElementById('notification-panel');
    var btn = document.getElementById('notification-btn');
    if (panel) panel.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  /* ------------------------------------------------------------------------
     GLOBAL TOP BAR SEARCH
     ------------------------------------------------------------------------ */
  function handleGlobalSearch(query) {
    var resultsEl = document.getElementById('global-search-results');
    if (!resultsEl) return;
    var q = String(query || '').trim().toLowerCase();
    if (!q) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
      return;
    }

    var books = S.getBooks().filter(function (b) {
      return [b.id, b.title, b.author, b.isbn, b.category].join(' ').toLowerCase().indexOf(q) !== -1;
    }).slice(0, 4);

    var members = S.getMembers().filter(function (m) {
      return [m.id, m.name, m.email, m.phone].join(' ').toLowerCase().indexOf(q) !== -1;
    }).slice(0, 3);

    if (books.length === 0 && members.length === 0) {
      resultsEl.innerHTML = '<div style="padding:14px;text-align:center;" class="text-muted">No matching books or members found.</div>';
      resultsEl.hidden = false;
      return;
    }

    var html = '';
    if (books.length > 0) {
      html += '<div class="search-result-group">Books</div>' +
        books.map(function (b) {
          return (
            '<button type="button" class="search-result-item" data-gs-book="' + S.escapeHtml(b.id) + '">' +
              '<span class="search-result-title">' + S.escapeHtml(b.title) + '</span>' +
              '<span class="search-result-meta">' + S.escapeHtml(b.author) + ' &middot; ' + S.escapeHtml(b.category) + ' &middot; ' + b.availableCopies + '/' + b.totalCopies + ' avail.</span>' +
            '</button>'
          );
        }).join('');
    }
    if (members.length > 0) {
      html += '<div class="search-result-group">Members</div>' +
        members.map(function (m) {
          return (
            '<button type="button" class="search-result-item" data-gs-member="' + S.escapeHtml(m.id) + '">' +
              '<span class="search-result-title">' + S.escapeHtml(m.name) + '</span>' +
              '<span class="search-result-meta">' + S.escapeHtml(m.id) + ' &middot; ' + S.escapeHtml(m.email) + '</span>' +
            '</button>'
          );
        }).join('');
    }

    resultsEl.innerHTML = html;
    resultsEl.hidden = false;

    resultsEl.querySelectorAll('[data-gs-book]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeGlobalSearch();
        window.LibraryBooks.openBookDetails(btn.getAttribute('data-gs-book'));
      });
    });

    resultsEl.querySelectorAll('[data-gs-member]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeGlobalSearch();
        window.LibraryMembers.openMemberDetails(btn.getAttribute('data-gs-member'));
      });
    });
  }

  function closeGlobalSearch() {
    var resultsEl = document.getElementById('global-search-results');
    if (resultsEl) resultsEl.hidden = true;
  }

  /* ------------------------------------------------------------------------
     THEME & SIDEBAR STATE
     ------------------------------------------------------------------------ */
  function setTheme(theme) {
    var valid = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', valid);
    var settings = S.getSettings();
    settings.theme = valid;
    S.saveSettings(settings);
  }

  function applyThemeFromSettings() {
    var settings = S.getSettings();
    document.documentElement.setAttribute('data-theme', settings.theme === 'dark' ? 'dark' : 'light');
    var shell = document.getElementById('app-shell');
    if (shell) shell.classList.toggle('sidebar-collapsed', Boolean(settings.sidebarCollapsed));
  }

  function closeMobileSidebar() {
    var shell = document.getElementById('app-shell');
    if (shell) shell.classList.remove('mobile-sidebar-open');
  }

  /* ------------------------------------------------------------------------
     MODAL, CONFIRMATION DIALOG & TOAST HELPERS
     ------------------------------------------------------------------------ */
  function openModal(opts) {
    var overlay = document.getElementById('modal-overlay');
    var dialog = document.getElementById('modal-dialog');
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    var footerEl = document.getElementById('modal-footer');
    if (!overlay || !dialog) return;

    dialog.classList.toggle('modal-dialog-lg', opts.size === 'lg');
    titleEl.textContent = opts.title || 'Dialog';
    bodyEl.innerHTML = opts.bodyHTML || '';
    footerEl.innerHTML = opts.footerHTML || '<button type="button" class="btn btn-secondary" data-modal-close>Close</button>';

    footerEl.querySelectorAll('[data-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });

    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');

    if (typeof opts.onMount === 'function') opts.onMount(dialog);

    var firstInput = dialog.querySelector('input, select, textarea, button.btn-primary');
    if (firstInput && firstInput.focus) {
      setTimeout(function () { firstInput.focus(); }, 30);
    }
  }

  function closeModal() {
    var overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
  }

  function confirmDialog(opts) {
    var overlay = document.getElementById('confirm-overlay');
    var titleEl = document.getElementById('confirm-title');
    var bodyEl = document.getElementById('confirm-body');
    var okBtn = document.getElementById('confirm-ok-btn');
    if (!overlay) return;

    titleEl.textContent = opts.title || 'Confirm Action';
    bodyEl.innerHTML = '<p style="line-height:1.55;">' + S.escapeHtml(opts.message || 'Proceed with this action?') + '</p>';
    okBtn.textContent = opts.confirmLabel || 'Confirm';
    confirmCallback = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;

    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    setTimeout(function () { okBtn.focus(); }, 20);
  }

  function closeConfirm() {
    var overlay = document.getElementById('confirm-overlay');
    if (overlay) {
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
    }
    confirmCallback = null;
  }

  function toast(message, type) {
    var region = document.getElementById('toast-region');
    if (!region) return;

    var el = document.createElement('div');
    el.className = 'toast is-' + (type || 'success');
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<span>' + S.escapeHtml(message) + '</span>' +
      '<button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>';

    region.appendChild(el);

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 180);
    }

    el.querySelector('.toast-close').addEventListener('click', dismiss);
    setTimeout(dismiss, 4200);
  }

  /* ------------------------------------------------------------------------
     INITIALIZATION
     ------------------------------------------------------------------------ */
  function init() {
    applyThemeFromSettings();

    // Sidebar navigation buttons
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-nav'));
      });
    });

    // Desktop sidebar collapse toggle
    var collapseBtn = document.getElementById('sidebar-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        var shell = document.getElementById('app-shell');
        var isCollapsed = shell.classList.toggle('sidebar-collapsed');
        var settings = S.getSettings();
        settings.sidebarCollapsed = isCollapsed;
        S.saveSettings(settings);
      });
    }

    // Mobile drawer open / close
    var mobileBtn = document.getElementById('mobile-menu-btn');
    var backdrop = document.getElementById('sidebar-backdrop');
    if (mobileBtn) {
      mobileBtn.addEventListener('click', function () {
        document.getElementById('app-shell').classList.add('mobile-sidebar-open');
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeMobileSidebar);
    }

    // Theme toggle
    var themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        setTheme(next);
        if (currentView === 'settings') rerenderCurrent();
      });
    }

    // Notifications
    var notifBtn = document.getElementById('notification-btn');
    if (notifBtn) {
      notifBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleNotifications();
      });
    }

    // Profile shortcut
    var profileBtn = document.getElementById('profile-btn');
    if (profileBtn) {
      profileBtn.addEventListener('click', function () {
        navigate('settings');
      });
    }

    // Global search
    var globalSearch = document.getElementById('global-search-input');
    if (globalSearch) {
      globalSearch.addEventListener('input', function (e) {
        handleGlobalSearch(e.target.value);
      });
      globalSearch.addEventListener('focus', function (e) {
        if (e.target.value.trim()) handleGlobalSearch(e.target.value);
      });
    }

    // Modal & Confirm close wiring
    var modalCloseBtn = document.getElementById('modal-close-btn');
    var modalOverlay = document.getElementById('modal-overlay');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (modalOverlay) {
      modalOverlay.addEventListener('click', function (e) {
        if (e.target === modalOverlay) closeModal();
      });
    }

    var cClose = document.getElementById('confirm-close-btn');
    var cCancel = document.getElementById('confirm-cancel-btn');
    var cOk = document.getElementById('confirm-ok-btn');
    var cOverlay = document.getElementById('confirm-overlay');
    if (cClose) cClose.addEventListener('click', closeConfirm);
    if (cCancel) cCancel.addEventListener('click', closeConfirm);
    if (cOverlay) {
      cOverlay.addEventListener('click', function (e) {
        if (e.target === cOverlay) closeConfirm();
      });
    }
    if (cOk) {
      cOk.addEventListener('click', function () {
        var fn = confirmCallback;
        closeConfirm();
        if (typeof fn === 'function') fn();
      });
    }

    // Global click-outside & Escape handler
    document.addEventListener('click', function (e) {
      var notifWrap = document.getElementById('notification-wrap');
      if (notifWrap && !notifWrap.contains(e.target)) closeNotifications();

      var searchWrap = document.getElementById('global-search-wrap');
      if (searchWrap && !searchWrap.contains(e.target)) closeGlobalSearch();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var confirmOv = document.getElementById('confirm-overlay');
        if (confirmOv && !confirmOv.hidden) {
          closeConfirm();
          return;
        }
        var modalOv = document.getElementById('modal-overlay');
        if (modalOv && !modalOv.hidden) {
          closeModal();
          return;
        }
        closeNotifications();
        closeGlobalSearch();
        closeMobileSidebar();
      }
    });

    refreshChrome();
    navigate('dashboard');
  }

  window.LibraryApp = {
    navigate: navigate,
    rerenderCurrent: rerenderCurrent,
    refreshChrome: refreshChrome,
    setTheme: setTheme,
    applyThemeFromSettings: applyThemeFromSettings,
    openModal: openModal,
    closeModal: closeModal,
    confirm: confirmDialog,
    toast: toast,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
