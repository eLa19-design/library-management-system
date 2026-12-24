/* ==========================================================================
   Settings Module (Library Details, Currency, Fine Rate, Theme, Backup/Reset)
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  function render() {
    var settings = S.getSettings();
    var stats = S.getStats();

    var currencies = [
      { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
      { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
      { code: 'EUR', symbol: '€', label: 'Euro (€)' },
      { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka (৳)' },
      { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
      { code: 'CAD', symbol: 'CA$', label: 'Canadian Dollar (CA$)' },
    ];

    var currencyOptions = currencies.map(function (c) {
      return '<option value="' + c.code + '" data-symbol="' + S.escapeHtml(c.symbol) + '"' + (settings.currencyCode === c.code ? ' selected' : '') + '>' + S.escapeHtml(c.label) + '</option>';
    }).join('');

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Settings</h2>' +
            '<p class="view-subtitle">Configure library identity, late fee rules, appearance, and local JSON backups</p>' +
          '</div>' +
        '</div>' +

        '<div class="settings-stack">' +
          '<form id="settings-form" class="panel" novalidate>' +
            '<div class="panel-header">' +
              '<div><h3 class="panel-title">Library Profile &amp; Circulation Rules</h3><p class="panel-subtitle">Stored locally in your browser</p></div>' +
              '<button type="submit" class="btn btn-primary btn-sm">Save Settings</button>' +
            '</div>' +
            '<div class="panel-body">' +
              '<div class="form-grid">' +
                '<div class="form-field span-2">' +
                  '<label class="form-label" for="st-name">Library Name <span class="req">*</span></label>' +
                  '<input class="form-input" id="st-name" name="libraryName" value="' + S.escapeHtml(settings.libraryName) + '" required />' +
                '</div>' +
                '<div class="form-field span-2">' +
                  '<label class="form-label" for="st-address">Library Address</label>' +
                  '<input class="form-input" id="st-address" name="address" value="' + S.escapeHtml(settings.address) + '" />' +
                '</div>' +
                '<div class="form-field">' +
                  '<label class="form-label" for="st-librarian">Head Librarian Name</label>' +
                  '<input class="form-input" id="st-librarian" name="librarianName" value="' + S.escapeHtml(settings.librarianName) + '" />' +
                '</div>' +
                '<div class="form-field">' +
                  '<label class="form-label" for="st-phone">Contact Phone</label>' +
                  '<input class="form-input mono" id="st-phone" name="phone" value="' + S.escapeHtml(settings.phone) + '" />' +
                '</div>' +
                '<div class="form-field span-2">' +
                  '<label class="form-label" for="st-email">Contact Email</label>' +
                  '<input class="form-input" id="st-email" name="email" type="email" value="' + S.escapeHtml(settings.email) + '" />' +
                '</div>' +
                '<div class="form-field">' +
                  '<label class="form-label" for="st-currency">Currency</label>' +
                  '<select class="form-select" id="st-currency" name="currencyCode">' + currencyOptions + '</select>' +
                '</div>' +
                '<div class="form-field">' +
                  '<label class="form-label" for="st-fine">Daily Late Fee</label>' +
                  '<input class="form-input mono" id="st-fine" name="dailyFine" type="number" min="0" step="0.5" value="' + S.escapeHtml(settings.dailyFine) + '" />' +
                  '<span class="form-hint">Charged per overdue day on returned &amp; active loans.</span>' +
                '</div>' +
                '<div class="form-field">' +
                  '<label class="form-label" for="st-days">Default Loan Period (days)</label>' +
                  '<input class="form-input mono" id="st-days" name="defaultLoanDays" type="number" min="1" max="120" value="' + S.escapeHtml(settings.defaultLoanDays) + '" />' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</form>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<div><h3 class="panel-title">Theme Preferences</h3><p class="panel-subtitle">Choose between sunlit parchment and candlelight dark study</p></div>' +
            '</div>' +
            '<div class="panel-body">' +
              '<div class="theme-choice-grid">' +
                '<button type="button" class="theme-choice' + (settings.theme === 'light' ? ' is-selected' : '') + '" data-theme-pick="light">' +
                  '<span class="theme-choice-title">Parchment Light</span>' +
                  '<span class="theme-choice-desc">Warm archival paper, deep mahogany sidebar, and dark espresso ink.</span>' +
                '</button>' +
                '<button type="button" class="theme-choice' + (settings.theme === 'dark' ? ' is-selected' : '') + '" data-theme-pick="dark">' +
                  '<span class="theme-choice-title">Candlelight Dark</span>' +
                  '<span class="theme-choice-desc">Rich walnut leather surfaces with warm ivory serif type and brass highlights.</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<div><h3 class="panel-title">LocalStorage Backup &amp; Restore</h3><p class="panel-subtitle">' + stats.totalTitles + ' books &middot; ' + stats.totalMembers + ' members &middot; ' + stats.totalTransactions + ' transactions stored locally</p></div>' +
            '</div>' +
            '<div class="panel-body" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">' +
              '<button type="button" class="btn btn-secondary" id="settings-backup-btn">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
                'Download JSON Backup' +
              '</button>' +
              '<label class="btn btn-secondary" style="cursor:pointer;">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>' +
                'Restore From JSON' +
                '<input type="file" id="settings-restore-input" accept="application/json,.json" hidden />' +
              '</label>' +
            '</div>' +
          '</div>' +

          '<div class="panel danger-zone">' +
            '<div class="panel-header">' +
              '<div><h3 class="panel-title" style="color:var(--status-err);">Reset Library Data</h3><p class="panel-subtitle">Irreversible local storage actions</p></div>' +
            '</div>' +
            '<div class="panel-body" style="display:flex;flex-direction:column;gap:16px;">' +
              '<div class="danger-zone-row">' +
                '<div><strong>Reload Demo Collection</strong><p class="text-muted" style="font-size:0.9rem;">Replaces current data with the initial vintage sample books, members, and transactions.</p></div>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="settings-reseed-btn">Restore Demo Data</button>' +
              '</div>' +
              '<div class="danger-zone-row" style="padding-top:14px;border-top:1px solid var(--border-subtle);">' +
                '<div><strong>Clear All Application Data</strong><p class="text-muted" style="font-size:0.9rem;">Erases all books, members, transactions, and activity logs from browser LocalStorage.</p></div>' +
                '<button type="button" class="btn btn-danger-outline btn-sm" id="settings-clear-btn">Clear All Data</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function bindEvents(container) {
    var form = container.querySelector('#settings-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var current = S.getSettings();
        var name = form.libraryName.value.trim();
        if (!name) {
          window.LibraryApp.toast('Library name cannot be empty.', 'error');
          return;
        }
        var sel = form.currencyCode;
        var opt = sel.options[sel.selectedIndex];
        var symbol = opt ? (opt.getAttribute('data-symbol') || '$') : '$';
        var fine = parseFloat(form.dailyFine.value);
        var loanDays = parseInt(form.defaultLoanDays.value, 10);

        S.saveSettings(Object.assign({}, current, {
          libraryName: name,
          address: form.address.value.trim(),
          librarianName: form.librarianName.value.trim() || 'Head Librarian',
          phone: form.phone.value.trim(),
          email: form.email.value.trim(),
          currencyCode: sel.value,
          currency: symbol,
          dailyFine: isNaN(fine) || fine < 0 ? 5 : fine,
          defaultLoanDays: isNaN(loanDays) || loanDays < 1 ? 14 : loanDays,
        }));
        S.logActivity('Updated library settings and late fee policy.', 'settings');
        window.LibraryApp.refreshChrome();
        window.LibraryApp.toast('Settings saved to LocalStorage.', 'success');
      });
    }

    container.querySelectorAll('[data-theme-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var theme = btn.getAttribute('data-theme-pick');
        window.LibraryApp.setTheme(theme);
        window.LibraryApp.rerenderCurrent();
      });
    });

    var backupBtn = container.querySelector('#settings-backup-btn');
    if (backupBtn) {
      backupBtn.addEventListener('click', function () {
        var json = S.exportAllJSON();
        S.downloadFile('alderney-library-backup-' + S.todayISO() + '.json', json, 'application/json');
        S.logActivity('Exported JSON backup archive.', 'settings');
        window.LibraryApp.toast('JSON backup downloaded.', 'success');
      });
    }

    var restoreInput = container.querySelector('#settings-restore-input');
    if (restoreInput) {
      restoreInput.addEventListener('change', function () {
        var file = restoreInput.files && restoreInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var content = ev.target.result;
          window.LibraryApp.confirm({
            title: 'Restore JSON Backup',
            message: 'Replace current LocalStorage records with the contents of "' + file.name + '"?',
            confirmLabel: 'Restore Backup',
            onConfirm: function () {
              try {
                var summary = S.importAllJSON(content);
                window.LibraryApp.applyThemeFromSettings();
                window.LibraryApp.refreshChrome();
                window.LibraryApp.rerenderCurrent();
                window.LibraryApp.toast(
                  'Restored ' + summary.books + ' books, ' + summary.members + ' members, and ' + summary.transactions + ' transactions.',
                  'success'
                );
              } catch (err) {
                window.LibraryApp.toast(err.message || 'Could not restore backup file.', 'error');
              }
            },
          });
        };
        reader.readAsText(file);
        restoreInput.value = '';
      });
    }

    var reseedBtn = container.querySelector('#settings-reseed-btn');
    if (reseedBtn) {
      reseedBtn.addEventListener('click', function () {
        window.LibraryApp.confirm({
          title: 'Restore Demo Data',
          message: 'This will overwrite your current books, members, and transactions with the default sample collection. Consider downloading a backup first.',
          confirmLabel: 'Restore Demo',
          onConfirm: function () {
            S.clearAllData(true);
            window.LibraryApp.applyThemeFromSettings();
            window.LibraryApp.refreshChrome();
            window.LibraryApp.rerenderCurrent();
            window.LibraryApp.toast('Default demo library restored.', 'success');
          },
        });
      });
    }

    var clearBtn = container.querySelector('#settings-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        window.LibraryApp.confirm({
          title: 'Clear All Application Data',
          message: 'This permanently deletes every book, member, transaction, and activity log from LocalStorage. Are you certain?',
          confirmLabel: 'Delete Everything',
          onConfirm: function () {
            S.clearAllData(false);
            window.LibraryApp.applyThemeFromSettings();
            window.LibraryApp.refreshChrome();
            window.LibraryApp.rerenderCurrent();
            window.LibraryApp.toast('All library records cleared.', 'warning');
          },
        });
      });
    }
  }

  window.LibrarySettings = {
    render: render,
    bindEvents: bindEvents,
  };
})(window);
