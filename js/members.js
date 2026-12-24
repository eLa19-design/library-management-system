/* ==========================================================================
   Member Management Module (CRUD, Search, Details, Borrowing History)
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  var state = {
    query: '',
    status: 'all',
    page: 1,
    pageSize: 8,
  };

  function getFilteredMembers() {
    var members = S.getMembers().slice().sort(function (a, b) {
      return String(b.joinedDate || '').localeCompare(String(a.joinedDate || '')) || String(b.id).localeCompare(String(a.id));
    });
    var q = state.query.trim().toLowerCase();

    return members.filter(function (m) {
      if (state.status !== 'all' && m.status !== state.status) return false;
      if (q) {
        var hay = [m.id, m.name, m.email, m.phone, m.address, m.status].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var filtered = getFilteredMembers();
    var txns = S.getTransactions();
    var totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.pageSize;
    var items = filtered.slice(start, start + state.pageSize);

    var tableContent = '';
    if (items.length === 0) {
      var hasFilter = state.query || state.status !== 'all';
      tableContent = S.renderEmptyStateHTML(
        hasFilter ? 'No matching members' : 'No library members yet',
        hasFilter
          ? 'Adjust your search query or membership status filter to view more patrons.'
          : 'Register your first member to begin issuing books and tracking borrowing history.',
        hasFilter
          ? '<button type="button" class="btn btn-secondary" id="members-clear-btn">Clear Filters</button>'
          : '<button type="button" class="btn btn-primary" id="members-empty-add-btn">Register Member</button>'
      );
    } else {
      tableContent =
        '<div class="table-wrap">' +
          '<table class="ledger-table">' +
            '<thead>' +
              '<tr>' +
                '<th>Member</th>' +
                '<th>Member ID</th>' +
                '<th>Contact</th>' +
                '<th>Joined</th>' +
                '<th class="is-num">Active Loans</th>' +
                '<th>Status</th>' +
                '<th style="text-align:right;">Actions</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              items.map(function (m) {
                var activeLoans = txns.filter(function (t) { return t.memberId === m.id && t.status !== 'Returned'; });
                var overdue = activeLoans.filter(S.isTransactionOverdue).length;
                var cls = m.status === 'Active' ? 'is-ok' : m.status === 'Suspended' ? 'is-err' : 'is-warn';
                return (
                  '<tr class="' + (overdue > 0 ? 'is-overdue' : '') + '">' +
                    '<td>' +
                      '<div class="cell-primary">' + S.escapeHtml(m.name) + '</div>' +
                      '<div class="cell-sub">' + S.escapeHtml(m.address || '—') + '</div>' +
                    '</td>' +
                    '<td class="mono">' + S.escapeHtml(m.id) + '</td>' +
                    '<td>' +
                      '<div>' + S.escapeHtml(m.email) + '</div>' +
                      '<div class="cell-sub mono">' + S.escapeHtml(m.phone || '—') + '</div>' +
                    '</td>' +
                    '<td class="mono">' + S.formatDate(m.joinedDate) + '</td>' +
                    '<td class="is-num">' + activeLoans.length + (overdue > 0 ? ' <span style="color:var(--status-err);">(' + overdue + ' late)</span>' : '') + '</td>' +
                    '<td><span class="ledger-status ' + cls + '">' + S.escapeHtml(m.status) + '</span></td>' +
                    '<td>' +
                      '<div class="table-actions">' +
                        '<button type="button" class="btn btn-ghost btn-sm" data-action="view-member" data-id="' + S.escapeHtml(m.id) + '">Details</button>' +
                        '<button type="button" class="btn btn-ghost btn-sm" data-action="edit-member" data-id="' + S.escapeHtml(m.id) + '">Edit</button>' +
                        '<button type="button" class="btn btn-ghost btn-sm" data-action="delete-member" data-id="' + S.escapeHtml(m.id) + '" style="color:var(--status-err);">Delete</button>' +
                      '</div>' +
                    '</td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="pagination">' +
          '<span class="pagination-info tabular-nums">Showing ' + (start + 1) + '–' + (start + items.length) + ' of ' + filtered.length + ' members</span>' +
          '<div class="pagination-controls">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>Previous</button>' +
            '<span class="mono text-muted" style="padding:0 6px;">Page ' + state.page + ' / ' + totalPages + '</span>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? ' disabled' : '') + '>Next</button>' +
          '</div>' +
        '</div>';
    }

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Member Registry</h2>' +
            '<p class="view-subtitle">' + filtered.length + ' registered ' + (filtered.length === 1 ? 'patron' : 'patrons') + ' in the library ledger</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" id="members-export-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
              'Export CSV' +
            '</button>' +
            '<button type="button" class="btn btn-primary" id="members-add-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
              'Add Member' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            '<input type="search" id="members-search" class="field-control search-input-local" placeholder="Search by name, ID, email, or phone..." value="' + S.escapeHtml(state.query) + '" aria-label="Search members" />' +
            '<select id="members-status-filter" class="field-control" aria-label="Filter by status">' +
              '<option value="all"' + (state.status === 'all' ? ' selected' : '') + '>All Statuses</option>' +
              '<option value="Active"' + (state.status === 'Active' ? ' selected' : '') + '>Active</option>' +
              '<option value="Inactive"' + (state.status === 'Inactive' ? ' selected' : '') + '>Inactive</option>' +
              '<option value="Suspended"' + (state.status === 'Suspended' ? ' selected' : '') + '>Suspended</option>' +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="panel">' + tableContent + '</div>' +
      '</section>'
    );
  }

  function bindEvents(container) {
    var addBtn = container.querySelector('#members-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openMemberForm(null); });

    var emptyAddBtn = container.querySelector('#members-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', function () { openMemberForm(null); });

    var clearBtn = container.querySelector('#members-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.query = '';
        state.status = 'all';
        state.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    var exportBtn = container.querySelector('#members-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var rows = getFilteredMembers().map(function (m) {
          return [m.id, m.name, m.email, m.phone, m.address, m.joinedDate, m.status];
        });
        S.exportCSV(
          'alderney-members-' + S.todayISO() + '.csv',
          ['Member ID', 'Full Name', 'Email', 'Phone', 'Address', 'Membership Date', 'Status'],
          rows
        );
        window.LibraryApp.toast('Member registry exported to CSV.', 'success');
      });
    }

    var search = container.querySelector('#members-search');
    if (search) {
      search.addEventListener('input', function (e) {
        state.query = e.target.value;
        state.page = 1;
        var pos = e.target.selectionStart;
        window.LibraryApp.rerenderCurrent();
        var next = document.querySelector('#members-search');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    var statusSel = container.querySelector('#members-status-filter');
    if (statusSel) {
      statusSel.addEventListener('change', function (e) {
        state.status = e.target.value;
        state.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    container.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = parseInt(btn.getAttribute('data-page'), 10);
        if (!isNaN(next) && next >= 1) {
          state.page = next;
          window.LibraryApp.rerenderCurrent();
        }
      });
    });

    container.querySelectorAll('[data-action="view-member"]').forEach(function (btn) {
      btn.addEventListener('click', function () { openMemberDetails(btn.getAttribute('data-id')); });
    });

    container.querySelectorAll('[data-action="edit-member"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var member = S.getMembers().find(function (m) { return m.id === id; });
        if (member) openMemberForm(member);
      });
    });

    container.querySelectorAll('[data-action="delete-member"]').forEach(function (btn) {
      btn.addEventListener('click', function () { confirmDeleteMember(btn.getAttribute('data-id')); });
    });
  }

  function openMemberDetails(memberId) {
    var member = S.getMembers().find(function (m) { return m.id === memberId; });
    if (!member) return;

    var books = S.getBooks();
    var txns = S.getTransactions()
      .filter(function (t) { return t.memberId === memberId; })
      .sort(function (a, b) { return String(b.borrowDate).localeCompare(String(a.borrowDate)); });

    var activeLoans = txns.filter(function (t) { return t.status !== 'Returned'; });
    var totalFinesPaid = txns.reduce(function (sum, t) {
      return sum + (t.status === 'Returned' ? Number(t.lateFee || 0) : 0);
    }, 0);
    var pendingFines = activeLoans.reduce(function (sum, t) {
      return sum + S.calculateLateFee(t);
    }, 0);

    var cls = member.status === 'Active' ? 'is-ok' : member.status === 'Suspended' ? 'is-err' : 'is-warn';

    var historyHTML = txns.length === 0
      ? '<p class="text-muted">This member has not borrowed any books yet.</p>'
      : '<div class="table-wrap">' +
          '<table class="ledger-table">' +
            '<thead>' +
              '<tr><th>Book</th><th>Borrowed</th><th>Due</th><th>Returned</th><th class="is-num">Late Fee</th><th>Status</th></tr>' +
            '</thead>' +
            '<tbody>' +
              txns.map(function (t) {
                var book = books.find(function (b) { return b.id === t.bookId; });
                var st = S.getDerivedStatus(t);
                var sCls = st === 'Returned' ? 'is-ok' : st === 'Overdue' ? 'is-err' : 'is-warn';
                var fee = st === 'Returned' ? Number(t.lateFee || 0) : S.calculateLateFee(t);
                return (
                  '<tr>' +
                    '<td class="cell-primary">' + S.escapeHtml(book ? book.title : t.bookId) + '</td>' +
                    '<td class="mono">' + S.formatDate(t.borrowDate) + '</td>' +
                    '<td class="mono">' + S.formatDate(t.dueDate) + '</td>' +
                    '<td class="mono">' + (t.returnDate ? S.formatDate(t.returnDate) : '—') + '</td>' +
                    '<td class="is-num">' + S.formatCurrency(fee) + '</td>' +
                    '<td><span class="ledger-status ' + sCls + '">' + st + '</span></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';

    var body =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">' +
        '<div>' +
          '<h3 style="font-size:1.45rem;">' + S.escapeHtml(member.name) + '</h3>' +
          '<div class="text-muted mono" style="margin-top:2px;">' + S.escapeHtml(member.id) + ' &middot; Joined ' + S.formatDate(member.joinedDate) + '</div>' +
        '</div>' +
        '<span class="ledger-status ' + cls + '">' + S.escapeHtml(member.status) + '</span>' +
      '</div>' +
      '<dl class="detail-list">' +
        '<div><dt>Email</dt><dd>' + S.escapeHtml(member.email) + '</dd></div>' +
        '<div><dt>Phone</dt><dd class="mono">' + S.escapeHtml(member.phone || '—') + '</dd></div>' +
        '<div style="grid-column:span 2;"><dt>Address</dt><dd>' + S.escapeHtml(member.address || '—') + '</dd></div>' +
      '</dl>' +
      '<div class="summary-strip" style="margin-top:18px;">' +
        '<div class="summary-item"><span class="summary-item-label">Total Loans</span><span class="summary-item-value tabular-nums">' + txns.length + '</span></div>' +
        '<div class="summary-item"><span class="summary-item-label">Active Loans</span><span class="summary-item-value tabular-nums">' + activeLoans.length + '</span></div>' +
        '<div class="summary-item"><span class="summary-item-label">Pending Fines</span><span class="summary-item-value tabular-nums" style="color:' + (pendingFines > 0 ? 'var(--status-err)' : 'inherit') + ';">' + S.formatCurrency(pendingFines) + '</span></div>' +
        '<div class="summary-item"><span class="summary-item-label">Fines Settled</span><span class="summary-item-value tabular-nums">' + S.formatCurrency(totalFinesPaid) + '</span></div>' +
      '</div>' +
      '<div style="margin-top:20px;">' +
        '<h4 style="font-size:1.05rem;margin-bottom:8px;">Borrowing History</h4>' +
        historyHTML +
      '</div>';

    var footer =
      '<button type="button" class="btn btn-secondary" data-modal-close>Close</button>' +
      '<button type="button" class="btn btn-secondary" id="md-edit-btn">Edit Member</button>' +
      (member.status === 'Active'
        ? '<button type="button" class="btn btn-primary" id="md-borrow-btn">Issue a Book</button>'
        : '');

    window.LibraryApp.openModal({
      title: 'Member Profile',
      bodyHTML: body,
      footerHTML: footer,
      size: 'lg',
      onMount: function (dialog) {
        var editBtn = dialog.querySelector('#md-edit-btn');
        if (editBtn) editBtn.addEventListener('click', function () {
          window.LibraryApp.closeModal();
          openMemberForm(member);
        });
        var borrowBtn = dialog.querySelector('#md-borrow-btn');
        if (borrowBtn) borrowBtn.addEventListener('click', function () {
          window.LibraryApp.closeModal();
          window.LibraryTransactions.preselectBorrowMember(member.id);
          window.LibraryApp.navigate('borrow');
        });
      },
    });
  }

  function openMemberForm(existing) {
    var isEdit = !!existing;
    var members = S.getMembers();
    var defaultId = isEdit ? existing.id : S.generateId('MEM', members);
    var status = isEdit ? existing.status : 'Active';

    var formHTML =
      '<form id="member-form" novalidate>' +
        '<div class="form-grid">' +
          '<div class="form-field">' +
            '<label class="form-label" for="mf-id">Member ID <span class="req">*</span></label>' +
            '<input class="form-input mono" id="mf-id" name="id" value="' + S.escapeHtml(defaultId) + '" ' + (isEdit ? 'readonly' : '') + ' required />' +
            '<span class="form-error" data-err="id"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="mf-status">Membership Status</label>' +
            '<select class="form-select" id="mf-status" name="status">' +
              '<option value="Active"' + (status === 'Active' ? ' selected' : '') + '>Active</option>' +
              '<option value="Inactive"' + (status === 'Inactive' ? ' selected' : '') + '>Inactive</option>' +
              '<option value="Suspended"' + (status === 'Suspended' ? ' selected' : '') + '>Suspended</option>' +
            '</select>' +
          '</div>' +
          '<div class="form-field span-2">' +
            '<label class="form-label" for="mf-name">Full Name <span class="req">*</span></label>' +
            '<input class="form-input" id="mf-name" name="name" placeholder="e.g., Eleanor Ashford" value="' + S.escapeHtml(isEdit ? existing.name : '') + '" required />' +
            '<span class="form-error" data-err="name"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="mf-email">Email Address <span class="req">*</span></label>' +
            '<input class="form-input" id="mf-email" name="email" type="email" placeholder="patron@example.org" value="' + S.escapeHtml(isEdit ? existing.email : '') + '" required />' +
            '<span class="form-error" data-err="email"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="mf-phone">Phone Number <span class="req">*</span></label>' +
            '<input class="form-input mono" id="mf-phone" name="phone" placeholder="+44 1865 000000" value="' + S.escapeHtml(isEdit ? existing.phone : '') + '" required />' +
            '<span class="form-error" data-err="phone"></span>' +
          '</div>' +
          '<div class="form-field span-2">' +
            '<label class="form-label" for="mf-address">Mailing Address</label>' +
            '<input class="form-input" id="mf-address" name="address" placeholder="Street, City" value="' + S.escapeHtml(isEdit ? existing.address : '') + '" />' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="mf-joined">Membership Date <span class="req">*</span></label>' +
            '<input class="form-input mono" id="mf-joined" name="joinedDate" type="date" value="' + S.escapeHtml(isEdit ? existing.joinedDate : S.todayISO()) + '" required />' +
            '<span class="form-error" data-err="joinedDate"></span>' +
          '</div>' +
        '</div>' +
      '</form>';

    window.LibraryApp.openModal({
      title: isEdit ? 'Edit Member Details' : 'Register New Member',
      bodyHTML: formHTML,
      footerHTML:
        '<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>' +
        '<button type="submit" form="member-form" class="btn btn-primary">' + (isEdit ? 'Save Changes' : 'Register Member') + '</button>',
      onMount: function (dialog) {
        var form = dialog.querySelector('#member-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          handleMemberSave(form, isEdit, existing);
        });
      },
    });
  }

  function setErr(form, field, msg) {
    var el = form.querySelector('[data-err="' + field + '"]');
    var inp = form.querySelector('[name="' + field + '"]');
    if (el) el.textContent = msg || '';
    if (inp) inp.classList.toggle('is-invalid', Boolean(msg));
  }

  function handleMemberSave(form, isEdit, existing) {
    ['id', 'name', 'email', 'phone', 'joinedDate'].forEach(function (f) { setErr(form, f, ''); });

    var id = form.id.value.trim();
    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var phone = form.phone.value.trim();
    var address = form.address.value.trim();
    var joinedDate = form.joinedDate.value.trim();
    var status = form.status.value;

    var members = S.getMembers();
    var valid = true;

    if (!id) { setErr(form, 'id', 'Member ID is required.'); valid = false; }
    else if (!isEdit && members.some(function (m) { return m.id.toLowerCase() === id.toLowerCase(); })) {
      setErr(form, 'id', 'This Member ID is already registered.'); valid = false;
    }

    if (!name) { setErr(form, 'name', 'Full name is required.'); valid = false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErr(form, 'email', 'Enter a valid email address.'); valid = false;
    }
    if (!phone) { setErr(form, 'phone', 'Phone number is required.'); valid = false; }
    if (!joinedDate) { setErr(form, 'joinedDate', 'Select a membership date.'); valid = false; }

    if (!valid) return;

    var record = { id: id, name: name, email: email, phone: phone, address: address, joinedDate: joinedDate, status: status };

    if (isEdit) {
      var idx = members.findIndex(function (m) { return m.id === existing.id; });
      if (idx !== -1) members[idx] = record;
      S.saveMembers(members);
      S.logActivity('Updated member profile for ' + record.name + ' (' + record.id + ').', 'member');
      window.LibraryApp.toast('Member record updated.', 'success');
    } else {
      members.unshift(record);
      S.saveMembers(members);
      S.logActivity('Registered new member ' + record.name + ' (' + record.id + ').', 'member');
      window.LibraryApp.toast('Member ' + record.name + ' registered.', 'success');
    }

    window.LibraryApp.closeModal();
    window.LibraryApp.refreshChrome();
    window.LibraryApp.rerenderCurrent();
  }

  function confirmDeleteMember(memberId) {
    var member = S.getMembers().find(function (m) { return m.id === memberId; });
    if (!member) return;

    var activeLoans = S.getTransactions().filter(function (t) {
      return t.memberId === memberId && t.status !== 'Returned';
    });
    if (activeLoans.length > 0) {
      window.LibraryApp.toast('Cannot delete ' + member.name + ' while they have ' + activeLoans.length + ' active loan(s).', 'warning');
      return;
    }

    window.LibraryApp.confirm({
      title: 'Delete Member',
      message: 'Remove ' + member.name + ' (' + member.id + ') from the member registry? Past returned transactions will remain in history.',
      confirmLabel: 'Delete Member',
      onConfirm: function () {
        S.saveMembers(S.getMembers().filter(function (m) { return m.id !== memberId; }));
        S.logActivity('Deleted member ' + member.name + ' (' + member.id + ').', 'delete');
        window.LibraryApp.toast('Member removed from registry.', 'success');
        window.LibraryApp.refreshChrome();
        window.LibraryApp.rerenderCurrent();
      },
    });
  }

  window.LibraryMembers = {
    render: render,
    bindEvents: bindEvents,
    openMemberForm: openMemberForm,
    openMemberDetails: openMemberDetails,
  };
})(window);
