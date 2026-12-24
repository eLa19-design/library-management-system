/* ==========================================================================
   Reports & Analytics Module (Pure SVG Charts, Print & CSV Export)
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  var activeTab = 'overview';

  function getMonthlyStats(monthsCount) {
    var count = monthsCount || 6;
    var txns = S.getTransactions();
    var now = new Date();
    var buckets = [];

    for (var i = count - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      var label = d.toLocaleDateString(undefined, { month: 'short' });
      buckets.push({ key: key, label: label, borrowed: 0, returned: 0 });
    }

    txns.forEach(function (t) {
      var bKey = String(t.borrowDate || '').slice(0, 7);
      var rKey = String(t.returnDate || '').slice(0, 7);
      buckets.forEach(function (bucket) {
        if (bucket.key === bKey) bucket.borrowed += 1;
        if (t.status === 'Returned' && bucket.key === rKey) bucket.returned += 1;
      });
    });

    return buckets;
  }

  function renderMonthlySVGChart(buckets) {
    var width = 620;
    var height = 240;
    var padLeft = 36;
    var padRight = 18;
    var padTop = 20;
    var padBottom = 38;
    var chartW = width - padLeft - padRight;
    var chartH = height - padTop - padBottom;

    var maxVal = 2;
    buckets.forEach(function (b) {
      if (b.borrowed > maxVal) maxVal = b.borrowed;
      if (b.returned > maxVal) maxVal = b.returned;
    });
    maxVal = Math.ceil(maxVal * 1.2);

    var groupW = chartW / buckets.length;
    var barW = Math.min(24, Math.max(10, groupW * 0.28));
    var gap = 5;

    var gridLines = '';
    var steps = 4;
    for (var i = 0; i <= steps; i++) {
      var val = Math.round((maxVal / steps) * i);
      var y = padTop + chartH - (chartH * i) / steps;
      gridLines +=
        '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + y.toFixed(1) + '" stroke="var(--border-subtle)" stroke-dasharray="' + (i === 0 ? '' : '3 3') + '" />' +
        '<text x="' + (padLeft - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-muted)">' + val + '</text>';
    }

    var bars = buckets.map(function (b, idx) {
      var cx = padLeft + groupW * idx + groupW / 2;
      var bh = (b.borrowed / maxVal) * chartH;
      var rh = (b.returned / maxVal) * chartH;
      var by = padTop + chartH - bh;
      var ry = padTop + chartH - rh;
      var tip = b.label + ' — Borrowed: ' + b.borrowed + ', Returned: ' + b.returned;
      return (
        '<g class="chart-group" data-tip="' + S.escapeHtml(tip) + '">' +
          '<rect x="' + (cx - barW - gap / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, bh).toFixed(1) + '" rx="2" fill="var(--accent-gold)" />' +
          '<rect x="' + (cx + gap / 2).toFixed(1) + '" y="' + ry.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, rh).toFixed(1) + '" rx="2" fill="var(--status-ok)" opacity="0.88" />' +
          '<rect x="' + (padLeft + groupW * idx).toFixed(1) + '" y="' + padTop + '" width="' + groupW.toFixed(1) + '" height="' + chartH + '" fill="transparent" />' +
          '<text x="' + cx.toFixed(1) + '" y="' + (height - 12) + '" text-anchor="middle" font-family="var(--font-literary)" font-size="13" fill="var(--ink-secondary)">' + S.escapeHtml(b.label) + '</text>' +
        '</g>'
      );
    }).join('');

    return (
      '<div class="chart-container" data-svg-chart>' +
        '<svg viewBox="0 0 ' + width + ' ' + height + '" style="width:100%;height:auto;display:block;" role="img" aria-label="Monthly borrowing and return statistics">' +
          gridLines +
          bars +
        '</svg>' +
        '<div class="chart-tooltip" role="tooltip"></div>' +
      '</div>'
    );
  }

  function renderAvailabilityDonut(stats) {
    var available = stats.availableCopies;
    var activeOnTime = Math.max(0, stats.borrowedCopies - stats.overdueCount);
    var overdue = stats.overdueCount;
    var total = Math.max(1, available + activeOnTime + overdue);

    var r = 60;
    var c = 2 * Math.PI * r;
    var seg1 = (available / total) * c;
    var seg2 = (activeOnTime / total) * c;
    var seg3 = (overdue / total) * c;

    return (
      '<div class="donut-layout">' +
        '<svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Collection availability breakdown">' +
          '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--bg-surface-alt)" stroke-width="18" />' +
          '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--status-ok)" stroke-width="18" stroke-dasharray="' + seg1.toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 80 80)" />' +
          '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--accent-gold)" stroke-width="18" stroke-dasharray="' + seg2.toFixed(2) + ' ' + c.toFixed(2) + '" stroke-dashoffset="' + (-seg1).toFixed(2) + '" transform="rotate(-90 80 80)" />' +
          '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--status-err)" stroke-width="18" stroke-dasharray="' + seg3.toFixed(2) + ' ' + c.toFixed(2) + '" stroke-dashoffset="' + (-(seg1 + seg2)).toFixed(2) + '" transform="rotate(-90 80 80)" />' +
          '<text x="80" y="76" text-anchor="middle" font-family="var(--font-display)" font-size="24" font-weight="600" fill="var(--ink-primary)">' + stats.totalCopies + '</text>' +
          '<text x="80" y="96" text-anchor="middle" font-family="var(--font-literary)" font-size="13" fill="var(--ink-muted)">Total Copies</text>' +
        '</svg>' +
        '<div class="donut-legend-list">' +
          '<div class="donut-legend-row"><span class="legend-item"><span class="legend-swatch" style="background:var(--status-ok);"></span>Available</span><strong class="mono">' + available + '</strong></div>' +
          '<div class="donut-legend-row"><span class="legend-item"><span class="legend-swatch" style="background:var(--accent-gold);"></span>On Loan</span><strong class="mono">' + activeOnTime + '</strong></div>' +
          '<div class="donut-legend-row"><span class="legend-item"><span class="legend-swatch" style="background:var(--status-err);"></span>Overdue</span><strong class="mono">' + overdue + '</strong></div>' +
        '</div>' +
      '</div>'
    );
  }

  function getMostBorrowedBooks() {
    var books = S.getBooks();
    var txns = S.getTransactions();
    var counts = {};
    txns.forEach(function (t) {
      counts[t.bookId] = (counts[t.bookId] || 0) + 1;
    });
    return books.map(function (b) {
      return { book: b, count: counts[b.id] || 0 };
    }).sort(function (a, b) {
      return b.count - a.count || a.book.title.localeCompare(b.book.title);
    });
  }

  function getMostActiveMembers() {
    var members = S.getMembers();
    var txns = S.getTransactions();
    return members.map(function (m) {
      var mTxns = txns.filter(function (t) { return t.memberId === m.id; });
      var active = mTxns.filter(function (t) { return t.status !== 'Returned'; }).length;
      var fines = mTxns.reduce(function (s, t) {
        return s + (t.status === 'Returned' ? Number(t.lateFee || 0) : S.calculateLateFee(t));
      }, 0);
      return { member: m, total: mTxns.length, active: active, fines: fines };
    }).sort(function (a, b) {
      return b.total - a.total || a.member.name.localeCompare(b.member.name);
    });
  }

  function getReportDataset(tab) {
    var books = S.getBooks();
    var members = S.getMembers();
    var txns = S.getTransactions();

    if (tab === 'books') {
      return {
        filename: 'report-total-books',
        headers: ['Book ID', 'Title', 'Author', 'Category', 'Shelf', 'Total', 'Available'],
        rows: books.map(function (b) { return [b.id, b.title, b.author, b.category, b.shelf, b.totalCopies, b.availableCopies]; }),
      };
    }
    if (tab === 'borrowed') {
      var active = txns.filter(function (t) { return t.status !== 'Returned'; });
      return {
        filename: 'report-borrowed-books',
        headers: ['Loan ID', 'Book', 'Member', 'Borrow Date', 'Due Date', 'Status', 'Est. Fine'],
        rows: active.map(function (t) {
          var b = books.find(function (x) { return x.id === t.bookId; });
          var m = members.find(function (x) { return x.id === t.memberId; });
          return [t.id, b ? b.title : t.bookId, m ? m.name : t.memberId, t.borrowDate, t.dueDate, S.getDerivedStatus(t), S.calculateLateFee(t).toFixed(2)];
        }),
      };
    }
    if (tab === 'available') {
      var avail = books.filter(function (b) { return Number(b.availableCopies || 0) > 0; });
      return {
        filename: 'report-available-books',
        headers: ['Book ID', 'Title', 'Author', 'Category', 'Shelf', 'Available Copies'],
        rows: avail.map(function (b) { return [b.id, b.title, b.author, b.category, b.shelf, b.availableCopies]; }),
      };
    }
    if (tab === 'overdue') {
      var over = txns.filter(S.isTransactionOverdue);
      return {
        filename: 'report-overdue-books',
        headers: ['Loan ID', 'Book', 'Member', 'Due Date', 'Days Overdue', 'Accrued Fine'],
        rows: over.map(function (t) {
          var b = books.find(function (x) { return x.id === t.bookId; });
          var m = members.find(function (x) { return x.id === t.memberId; });
          return [t.id, b ? b.title : t.bookId, m ? m.name : t.memberId, t.dueDate, S.getOverdueDays(t), S.calculateLateFee(t).toFixed(2)];
        }),
      };
    }
    if (tab === 'popular') {
      return {
        filename: 'report-most-borrowed-books',
        headers: ['Book ID', 'Title', 'Author', 'Category', 'Total Borrows'],
        rows: getMostBorrowedBooks().map(function (x) { return [x.book.id, x.book.title, x.book.author, x.book.category, x.count]; }),
      };
    }
    if (tab === 'members') {
      return {
        filename: 'report-active-members',
        headers: ['Member ID', 'Name', 'Status', 'Total Loans', 'Active Loans', 'Total Fines'],
        rows: getMostActiveMembers().map(function (x) { return [x.member.id, x.member.name, x.member.status, x.total, x.active, x.fines.toFixed(2)]; }),
      };
    }
    var monthly = getMonthlyStats(6);
    return {
      filename: 'report-monthly-statistics',
      headers: ['Month', 'Borrowed', 'Returned'],
      rows: monthly.map(function (m) { return [m.label, m.borrowed, m.returned]; }),
    };
  }

  function renderTableFromDataset(ds, emptyTitle, emptyMsg) {
    if (ds.rows.length === 0) {
      return S.renderEmptyStateHTML(emptyTitle, emptyMsg);
    }
    return (
      '<div class="table-wrap">' +
        '<table class="ledger-table">' +
          '<thead><tr>' + ds.headers.map(function (h) { return '<th>' + S.escapeHtml(h) + '</th>'; }).join('') + '</tr></thead>' +
          '<tbody>' +
            ds.rows.map(function (row) {
              return '<tr>' + row.map(function (cell, idx) {
                var isNumeric = typeof cell === 'number' || (idx === ds.headers.length - 1 && /^\d+\.\d{2}$/.test(String(cell)));
                return '<td class="' + (isNumeric ? 'is-num' : '') + '">' + S.escapeHtml(cell) + '</td>';
              }).join('') + '</tr>';
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function render() {
    var settings = S.getSettings();
    var stats = S.getStats();
    var monthly = getMonthlyStats(6);
    var categories = S.getCategories();
    var books = S.getBooks();

    var catCounts = categories.map(function (c) {
      var n = books.filter(function (b) { return b.category === c.name; }).length;
      return { name: c.name, count: n };
    }).sort(function (a, b) { return b.count - a.count; });
    var maxCat = Math.max(1, catCounts.reduce(function (m, c) { return Math.max(m, c.count); }, 0));

    var tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'books', label: 'Total Books' },
      { id: 'borrowed', label: 'Borrowed' },
      { id: 'available', label: 'Available' },
      { id: 'overdue', label: 'Overdue' },
      { id: 'popular', label: 'Most Borrowed' },
      { id: 'members', label: 'Active Members' },
    ];

    var bodyContent = '';
    if (activeTab === 'overview') {
      var totalFinesSettled = S.getTransactions().reduce(function (s, t) {
        return s + (t.status === 'Returned' ? Number(t.lateFee || 0) : 0);
      }, 0);
      var totalFinesPending = stats.overdueLoans.reduce(function (s, t) { return s + S.calculateLateFee(t); }, 0);

      bodyContent =
        '<div class="kpi-grid">' +
          '<div class="kpi-card"><span class="kpi-label">Total Titles</span><span class="kpi-value">' + stats.totalTitles + '</span><span class="kpi-note">' + stats.totalCopies + ' total copies</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Available Copies</span><span class="kpi-value is-ok">' + stats.availableCopies + '</span><span class="kpi-note">Ready on shelves</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Borrowed Copies</span><span class="kpi-value is-warn">' + stats.borrowedCopies + '</span><span class="kpi-note">' + stats.activeLoanCount + ' active slips</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Overdue Loans</span><span class="kpi-value ' + (stats.overdueCount > 0 ? 'is-err' : '') + '">' + stats.overdueCount + '</span><span class="kpi-note">' + S.formatCurrency(totalFinesPending) + ' accrued</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Fines Collected</span><span class="kpi-value">' + S.formatCurrency(totalFinesSettled) + '</span><span class="kpi-note">Settled returns</span></div>' +
        '</div>' +

        '<div class="dashboard-grid-2">' +
          '<div class="panel">' +
            '<div class="panel-header">' +
              '<div><h3 class="panel-title">Monthly Borrowing Statistics</h3><p class="panel-subtitle">Last 6 months circulation</p></div>' +
              '<div class="chart-legend">' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--accent-gold);"></span>Borrowed</span>' +
                '<span class="legend-item"><span class="legend-swatch" style="background:var(--status-ok);"></span>Returned</span>' +
              '</div>' +
            '</div>' +
            '<div class="panel-body">' + renderMonthlySVGChart(monthly) + '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header"><h3 class="panel-title">Collection Split</h3></div>' +
            '<div class="panel-body">' + renderAvailabilityDonut(stats) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="panel">' +
          '<div class="panel-header"><h3 class="panel-title">Volumes by Category</h3></div>' +
          '<div class="panel-body">' +
            '<div class="bar-list">' +
              catCounts.map(function (c) {
                var pct = Math.round((c.count / maxCat) * 100);
                return (
                  '<div class="bar-row">' +
                    '<div class="bar-row-head"><span>' + S.escapeHtml(c.name) + '</span><span class="mono text-muted">' + c.count + ' ' + (c.count === 1 ? 'title' : 'titles') + '</span></div>' +
                    '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>';
    } else {
      var ds = getReportDataset(activeTab);
      bodyContent =
        '<div class="panel">' +
          '<div class="panel-header">' +
            '<div><h3 class="panel-title">' + S.escapeHtml(tabs.find(function (t) { return t.id === activeTab; }).label) + ' Report</h3><p class="panel-subtitle">Generated ' + S.formatDate(S.todayISO()) + ' &middot; ' + ds.rows.length + ' rows</p></div>' +
          '</div>' +
          renderTableFromDataset(ds, 'No entries for this report', 'There are currently no matching records in the local library ledger.') +
        '</div>';
    }

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Reports &amp; Analytics</h2>' +
            '<p class="view-subtitle">' + S.escapeHtml(settings.libraryName) + ' &middot; Live figures compiled from LocalStorage</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" id="reports-csv-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
              'Export CSV' +
            '</button>' +
            '<button type="button" class="btn btn-primary" id="reports-print-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>' +
              'Print Report' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="report-tabs" role="tablist">' +
          tabs.map(function (t) {
            return '<button type="button" role="tab" aria-selected="' + (activeTab === t.id) + '" class="report-tab' + (activeTab === t.id ? ' is-active' : '') + '" data-report-tab="' + t.id + '">' + S.escapeHtml(t.label) + '</button>';
          }).join('') +
        '</div>' +

        bodyContent +
      '</section>'
    );
  }

  function bindChartTooltips(root) {
    root.querySelectorAll('[data-svg-chart]').forEach(function (chart) {
      var tooltip = chart.querySelector('.chart-tooltip');
      if (!tooltip) return;
      chart.querySelectorAll('.chart-group').forEach(function (group) {
        group.addEventListener('mouseenter', function () {
          tooltip.textContent = group.getAttribute('data-tip') || '';
          tooltip.classList.add('is-visible');
        });
        group.addEventListener('mousemove', function (e) {
          var rect = chart.getBoundingClientRect();
          var x = e.clientX - rect.left + 12;
          var y = e.clientY - rect.top - 28;
          if (x > rect.width - 210) x = rect.width - 210;
          tooltip.style.left = Math.max(8, x) + 'px';
          tooltip.style.top = Math.max(4, y) + 'px';
        });
        group.addEventListener('mouseleave', function () {
          tooltip.classList.remove('is-visible');
        });
      });
    });
  }

  function bindEvents(container) {
    bindChartTooltips(container);

    container.querySelectorAll('[data-report-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.getAttribute('data-report-tab');
        window.LibraryApp.rerenderCurrent();
      });
    });

    var printBtn = container.querySelector('#reports-print-btn');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    var csvBtn = container.querySelector('#reports-csv-btn');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        var ds = getReportDataset(activeTab);
        S.exportCSV(ds.filename + '-' + S.todayISO() + '.csv', ds.headers, ds.rows);
        window.LibraryApp.toast('Report exported to CSV.', 'success');
      });
    }
  }

  window.LibraryReports = {
    render: render,
    bindEvents: bindEvents,
    getMonthlyStats: getMonthlyStats,
    renderMonthlySVGChart: renderMonthlySVGChart,
    renderAvailabilityDonut: renderAvailabilityDonut,
    getMostBorrowedBooks: getMostBorrowedBooks,
    bindChartTooltips: bindChartTooltips,
  };
})(window);
