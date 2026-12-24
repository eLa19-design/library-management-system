/* ==========================================================================
   Transactions Module: Borrow Books, Return Books & Transaction History
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  var borrowDraft = {
    memberId: '',
    bookId: '',
    borrowDate: '',
    dueDate: '',
    notes: '',
  };

  var returnFilter = {
    query: '',
    onlyOverdue: false,
  };

  var historyState = {
    query: '',
    status: 'all',
    sortKey: 'borrowDate',
    sortDir: 'desc',
    page: 1,
    pageSize: 10,
  };

  function preselectBorrowBook(bookId) {
    borrowDraft.bookId = bookId || '';
  }

  function preselectBorrowMember(memberId) {
    borrowDraft.memberId = memberId || '';
  }

  function setHistoryStatusFilter(status) {
    historyState.status = status || 'all';
    historyState.page = 1;
  }

  /* ------------------------------------------------------------------------
     BORROW BOOKS VIEW
     ------------------------------------------------------------------------ */
  function renderBorrow() {
    var settings = S.getSettings();
    var books = S.getBooks().slice().sort(function (a, b) { return a.title.localeCompare(b.title); });
    var members = S.getMembers().slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    var activeMembers = members.filter(function (m) { return m.status === 'Active'; });
    var availBooks = books.filter(function (b) { return Number(b.availableCopies || 0) > 0; });

    if (!borrowDraft.borrowDate) borrowDraft.borrowDate = S.todayISO();
    if (!borrowDraft.dueDate) borrowDraft.dueDate = S.addDaysISO(borrowDraft.borrowDate, settings.defaultLoanDays || 14);

    var memberOptions = '<option value="">Choose a library member...</option>' +
      members.map(function (m) {
        var disabled = m.status !== 'Active' ? ' disabled' : '';
        var note = m.status !== 'Active' ? ' (' + m.status + ')' : '';
        var sel = borrowDraft.memberId === m.id ? ' selected' : '';
        return '<option value="' + S.escapeHtml(m.id) + '"' + sel + disabled + '>' + S.escapeHtml(m.name) + ' — ' + S.escapeHtml(m.id) + note + '</option>';
      }).join('');

    var bookOptions = '<option value="">Choose an available book...</option>' +
      books.map(function (b) {
        var avail = Number(b.availableCopies || 0);
        var disabled = avail <= 0 ? ' disabled' : '';
        var sel = borrowDraft.bookId === b.id ? ' selected' : '';
        var suffix = avail > 0 ? ' (' + avail + ' available)' : ' (No copies available)';
        return '<option value="' + S.escapeHtml(b.id) + '"' + sel + disabled + '>' + S.escapeHtml(b.title) + ' — ' + S.escapeHtml(b.author) + suffix + '</option>';
      }).join('');

    var selectedBook = books.find(function (b) { return b.id === borrowDraft.bookId; });
    var selectedMember = members.find(function (m) { return m.id === borrowDraft.memberId; });
    var loanDays = Math.max(0, S.daysBetweenISO(borrowDraft.borrowDate, borrowDraft.dueDate));
    var txns = S.getTransactions();
    var memberActiveLoans = selectedMember
      ? txns.filter(function (t) { return t.memberId === selectedMember.id && t.status !== 'Returned'; }).length
      : 0;

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Borrow Books</h2>' +
            '<p class="view-subtitle">Issue an available volume to an active member &middot; ' + availBooks.length + ' titles currently on shelf</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" data-nav-go="return">Go to Return Books</button>' +
          '</div>' +
        '</div>' +

        '<div class="borrow-layout">' +
          '<div class="panel">' +
            '<div class="panel-header">' +
              '<div>' +
                '<h3 class="panel-title">Issue Loan Slip</h3>' +
                '<p class="panel-subtitle">Late fees accrue at ' + S.formatCurrency(settings.dailyFine) + ' per overdue day</p>' +
              '</div>' +
            '</div>' +
            '<div class="panel-body">' +
              (activeMembers.length === 0
                ? '<div class="summary-strip" style="margin-bottom:16px;border-color:var(--status-warn);"><div>No active members found. Register or activate a member before issuing loans.</div></div>'
                : '') +
              '<form id="borrow-form" novalidate>' +
                '<div class="form-grid">' +
                  '<div class="form-field span-2">' +
                    '<label class="form-label" for="br-member">Member <span class="req">*</span></label>' +
                    '<select class="form-select" id="br-member" name="memberId" required>' + memberOptions + '</select>' +
                    '<span class="form-error" data-err="memberId"></span>' +
                  '</div>' +
                  '<div class="form-field span-2">' +
                    '<label class="form-label" for="br-book">Book Volume <span class="req">*</span></label>' +
                    '<select class="form-select" id="br-book" name="bookId" required>' + bookOptions + '</select>' +
                    '<span class="form-error" data-err="bookId"></span>' +
                  '</div>' +
                  '<div class="form-field">' +
                    '<label class="form-label" for="br-date">Borrowing Date <span class="req">*</span></label>' +
                    '<input class="form-input mono" type="date" id="br-date" name="borrowDate" value="' + S.escapeHtml(borrowDraft.borrowDate) + '" required />' +
                    '<span class="form-error" data-err="borrowDate"></span>' +
                  '</div>' +
                  '<div class="form-field">' +
                    '<label class="form-label" for="br-due">Due Date <span class="req">*</span></label>' +
                    '<input class="form-input mono" type="date" id="br-due" name="dueDate" value="' + S.escapeHtml(borrowDraft.dueDate) + '" required />' +
                    '<span class="form-error" data-err="dueDate"></span>' +
                  '</div>' +
                  '<div class="form-field span-2">' +
                    '<label class="form-label" for="br-notes">Circulation Notes</label>' +
                    '<textarea class="form-textarea" id="br-notes" name="notes" placeholder="Optional condition note or reminder...">' + S.escapeHtml(borrowDraft.notes) + '</textarea>' +
                  '</div>' +
                '</div>' +
                '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">' +
                  '<button type="button" class="btn btn-secondary" id="borrow-reset-btn">Reset Form</button>' +
                  '<button type="submit" class="btn btn-primary">Confirm Issue</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="panel">' +
            '<div class="panel-header">' +
              '<h3 class="panel-title">Loan Summary</h3>' +
            '</div>' +
            '<div class="panel-body">' +
              '<div class="summary-strip" style="grid-template-columns:1fr;gap:12px;">' +
                '<div class="summary-item">' +
                  '<span class="summary-item-label">Selected Patron</span>' +
                  '<span style="font-weight:600;">' + (selectedMember ? S.escapeHtml(selectedMember.name) + ' (' + memberActiveLoans + ' active loan' + (memberActiveLoans === 1 ? '' : 's') + ')' : 'Not yet selected') + '</span>' +
                '</div>' +
                '<div class="summary-item">' +
                  '<span class="summary-item-label">Loan Duration</span>' +
                  '<span class="summary-item-value tabular-nums">' + loanDays + ' ' + (loanDays === 1 ? 'day' : 'days') + '</span>' +
                '</div>' +
                '<div class="summary-item">' +
                  '<span class="summary-item-label">Daily Late Fee</span>' +
                  '<span class="summary-item-value tabular-nums">' + S.formatCurrency(settings.dailyFine) + ' / day</span>' +
                '</div>' +
              '</div>' +
              (selectedBook
                ? '<div style="display:flex;gap:14px;align-items:flex-start;margin-top:18px;padding-top:18px;border-top:1px solid var(--border-subtle);">' +
                    '<div style="width:76px;flex-shrink:0;">' + S.renderBookCoverHTML(selectedBook, true) + '</div>' +
                    '<div style="min-width:0;">' +
                      '<div class="text-muted" style="font-size:0.84rem;">' + S.escapeHtml(selectedBook.category) + ' &middot; Shelf ' + S.escapeHtml(selectedBook.shelf) + '</div>' +
                      '<h4 style="font-size:1.1rem;margin-top:2px;">' + S.escapeHtml(selectedBook.title) + '</h4>' +
                      '<p class="text-secondary" style="font-style:italic;font-size:0.95rem;">' + S.escapeHtml(selectedBook.author) + '</p>' +
                      '<p class="mono" style="margin-top:8px;color:' + (selectedBook.availableCopies > 0 ? 'var(--status-ok)' : 'var(--status-err)') + ';">' + selectedBook.availableCopies + ' of ' + selectedBook.totalCopies + ' copies available</p>' +
                    '</div>' +
                  '</div>'
                : '<p class="text-muted" style="margin-top:16px;font-size:0.94rem;">Select a volume from the list to inspect shelf location and remaining copy count.</p>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function bindBorrowEvents(container) {
    container.querySelectorAll('[data-nav-go]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.LibraryApp.navigate(btn.getAttribute('data-nav-go')); });
    });

    var memberSel = container.querySelector('#br-member');
    var bookSel = container.querySelector('#br-book');
    var dateInp = container.querySelector('#br-date');
    var dueInp = container.querySelector('#br-due');
    var notesInp = container.querySelector('#br-notes');
    var resetBtn = container.querySelector('#borrow-reset-btn');
    var form = container.querySelector('#borrow-form');

    if (memberSel) memberSel.addEventListener('change', function (e) {
      borrowDraft.memberId = e.target.value;
      window.LibraryApp.rerenderCurrent();
    });
    if (bookSel) bookSel.addEventListener('change', function (e) {
      borrowDraft.bookId = e.target.value;
      window.LibraryApp.rerenderCurrent();
    });
    if (dateInp) dateInp.addEventListener('change', function (e) {
      borrowDraft.borrowDate = e.target.value;
      var defDays = S.getSettings().defaultLoanDays || 14;
      if (borrowDraft.borrowDate && (!borrowDraft.dueDate || borrowDraft.dueDate < borrowDraft.borrowDate)) {
        borrowDraft.dueDate = S.addDaysISO(borrowDraft.borrowDate, defDays);
      }
      window.LibraryApp.rerenderCurrent();
    });
    if (dueInp) dueInp.addEventListener('change', function (e) {
      borrowDraft.dueDate = e.target.value;
      window.LibraryApp.rerenderCurrent();
    });
    if (notesInp) notesInp.addEventListener('input', function (e) {
      borrowDraft.notes = e.target.value;
    });

    if (resetBtn) resetBtn.addEventListener('click', function () {
      var settings = S.getSettings();
      borrowDraft = {
        memberId: '',
        bookId: '',
        borrowDate: S.todayISO(),
        dueDate: S.addDaysISO(S.todayISO(), settings.defaultLoanDays || 14),
        notes: '',
      };
      window.LibraryApp.rerenderCurrent();
    });

    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitBorrow(form);
    });
  }

  function submitBorrow(form) {
    ['memberId', 'bookId', 'borrowDate', 'dueDate'].forEach(function (f) {
      var el = form.querySelector('[data-err="' + f + '"]');
      if (el) el.textContent = '';
    });

    var memberId = form.memberId.value;
    var bookId = form.bookId.value;
    var borrowDate = form.borrowDate.value;
    var dueDate = form.dueDate.value;
    var notes = form.notes.value.trim();

    var books = S.getBooks();
    var members = S.getMembers();
    var txns = S.getTransactions();

    var member = members.find(function (m) { return m.id === memberId; });
    var book = books.find(function (b) { return b.id === bookId; });

    var valid = true;
    if (!member) {
      form.querySelector('[data-err="memberId"]').textContent = 'Select a registered member.';
      valid = false;
    } else if (member.status !== 'Active') {
      form.querySelector('[data-err="memberId"]').textContent = 'Only active members may borrow books.';
      valid = false;
    }

    if (!book) {
      form.querySelector('[data-err="bookId"]').textContent = 'Select an available book.';
      valid = false;
    } else if (Number(book.availableCopies || 0) <= 0) {
      form.querySelector('[data-err="bookId"]').textContent = 'No copies of this book are currently available.';
      valid = false;
    }

    if (!borrowDate) {
      form.querySelector('[data-err="borrowDate"]').textContent = 'Select a borrowing date.';
      valid = false;
    }
    if (!dueDate) {
      form.querySelector('[data-err="dueDate"]').textContent = 'Select a due date.';
      valid = false;
    } else if (borrowDate && dueDate < borrowDate) {
      form.querySelector('[data-err="dueDate"]').textContent = 'Due date cannot be earlier than borrowing date.';
      valid = false;
    }

    if (!valid) return;

    // Prevent borrowing duplicate active copy of exact same book by same member
    var duplicate = txns.some(function (t) {
      return t.memberId === memberId && t.bookId === bookId && t.status !== 'Returned';
    });
    if (duplicate) {
      window.LibraryApp.toast(member.name + ' already has an active loan for "' + book.title + '".', 'warning');
      return;
    }

    var txn = {
      id: S.generateId('TXN', txns),
      bookId: book.id,
      memberId: member.id,
      borrowDate: borrowDate,
      dueDate: dueDate,
      returnDate: '',
      lateFee: 0,
      status: 'Borrowed',
      notes: notes,
    };

    book.availableCopies = Math.max(0, Number(book.availableCopies) - 1);
    txns.unshift(txn);
    S.saveBooks(books);
    S.saveTransactions(txns);
    S.logActivity(member.name + ' borrowed "' + book.title + '" (due ' + S.formatDate(dueDate) + ').', 'borrow');

    var settings = S.getSettings();
    borrowDraft = {
      memberId: '',
      bookId: '',
      borrowDate: S.todayISO(),
      dueDate: S.addDaysISO(S.todayISO(), settings.defaultLoanDays || 14),
      notes: '',
    };

    window.LibraryApp.toast('Issued "' + book.title + '" to ' + member.name + '.', 'success');
    window.LibraryApp.refreshChrome();
    window.LibraryApp.rerenderCurrent();
  }

  /* ------------------------------------------------------------------------
     RETURN BOOKS VIEW
     ------------------------------------------------------------------------ */
  function renderReturn() {
    var books = S.getBooks();
    var members = S.getMembers();
    var settings = S.getSettings();

    var active = S.getTransactions().filter(function (t) { return t.status !== 'Returned'; });
    var overdueCount = active.filter(S.isTransactionOverdue).length;
    var totalPendingFees = active.reduce(function (s, t) { return s + S.calculateLateFee(t); }, 0);

    var q = returnFilter.query.trim().toLowerCase();
    var filtered = active.filter(function (t) {
      if (returnFilter.onlyOverdue && !S.isTransactionOverdue(t)) return false;
      if (q) {
        var book = books.find(function (b) { return b.id === t.bookId; });
        var member = members.find(function (m) { return m.id === t.memberId; });
        var hay = [t.id, t.bookId, t.memberId, book ? book.title : '', book ? book.author : '', member ? member.name : ''].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return String(a.dueDate).localeCompare(String(b.dueDate));
    });

    var bodyHTML = '';
    if (filtered.length === 0) {
      bodyHTML = S.renderEmptyStateHTML(
        returnFilter.onlyOverdue ? 'No overdue books' : 'All volumes are on the shelves',
        returnFilter.onlyOverdue
          ? 'Every active loan is currently within its return window.'
          : 'No books match your search, or all issued copies have been returned.',
        returnFilter.onlyOverdue
          ? '<button type="button" class="btn btn-secondary" id="return-show-all-btn">Show All Active Loans</button>'
          : '<button type="button" class="btn btn-primary" data-nav-go="borrow">Issue a Book</button>'
      );
    } else {
      bodyHTML =
        '<div class="table-wrap">' +
          '<table class="ledger-table">' +
            '<thead>' +
              '<tr>' +
                '<th>Loan ID</th>' +
                '<th>Book</th>' +
                '<th>Member</th>' +
                '<th>Borrowed</th>' +
                '<th>Due Date</th>' +
                '<th class="is-num">Overdue Days</th>' +
                '<th class="is-num">Est. Fine</th>' +
                '<th>Status</th>' +
                '<th style="text-align:right;">Action</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              filtered.map(function (t) {
                var book = books.find(function (b) { return b.id === t.bookId; });
                var member = members.find(function (m) { return m.id === t.memberId; });
                var overdueDays = S.getOverdueDays(t);
                var fine = S.calculateLateFee(t);
                var isOver = overdueDays > 0;
                return (
                  '<tr class="' + (isOver ? 'is-overdue' : '') + '">' +
                    '<td class="mono">' + S.escapeHtml(t.id) + '</td>' +
                    '<td>' +
                      '<div class="cell-primary">' + S.escapeHtml(book ? book.title : t.bookId) + '</div>' +
                      '<div class="cell-sub">' + S.escapeHtml(book ? book.author : '') + '</div>' +
                    '</td>' +
                    '<td>' +
                      '<div>' + S.escapeHtml(member ? member.name : t.memberId) + '</div>' +
                      '<div class="cell-sub mono">' + S.escapeHtml(t.memberId) + '</div>' +
                    '</td>' +
                    '<td class="mono">' + S.formatDate(t.borrowDate) + '</td>' +
                    '<td class="mono">' + S.formatDate(t.dueDate) + '</td>' +
                    '<td class="is-num" style="color:' + (isOver ? 'var(--status-err)' : 'var(--ink-muted)') + ';">' + (isOver ? overdueDays + 'd' : '0d') + '</td>' +
                    '<td class="is-num" style="color:' + (fine > 0 ? 'var(--status-err)' : 'inherit') + ';font-weight:' + (fine > 0 ? '600' : '400') + ';">' + S.formatCurrency(fine) + '</td>' +
                    '<td><span class="ledger-status ' + (isOver ? 'is-err' : 'is-warn') + '">' + (isOver ? 'Overdue' : 'Borrowed') + '</span></td>' +
                    '<td style="text-align:right;">' +
                      '<button type="button" class="btn btn-primary btn-sm" data-action="return-loan" data-id="' + S.escapeHtml(t.id) + '">Return Book</button>' +
                    '</td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';
    }

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Return Books</h2>' +
            '<p class="view-subtitle">' + active.length + ' active ' + (active.length === 1 ? 'loan' : 'loans') + ' &middot; ' + overdueCount + ' overdue &middot; Late fee rate ' + S.formatCurrency(settings.dailyFine) + ' / day</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" data-nav-go="borrow">Issue Another Book</button>' +
          '</div>' +
        '</div>' +

        '<div class="summary-strip" style="margin-bottom:18px;">' +
          '<div class="summary-item"><span class="summary-item-label">Active Loans</span><span class="summary-item-value tabular-nums">' + active.length + '</span></div>' +
          '<div class="summary-item"><span class="summary-item-label">Overdue Loans</span><span class="summary-item-value tabular-nums" style="color:' + (overdueCount > 0 ? 'var(--status-err)' : 'inherit') + ';">' + overdueCount + '</span></div>' +
          '<div class="summary-item"><span class="summary-item-label">Accrued Late Fees</span><span class="summary-item-value tabular-nums" style="color:' + (totalPendingFees > 0 ? 'var(--status-err)' : 'inherit') + ';">' + S.formatCurrency(totalPendingFees) + '</span></div>' +
          '<div class="summary-item"><span class="summary-item-label">Daily Fine Rate</span><span class="summary-item-value tabular-nums">' + S.formatCurrency(settings.dailyFine) + '</span></div>' +
        '</div>' +

        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            '<input type="search" id="return-search" class="field-control search-input-local" placeholder="Search loan ID, book, or member..." value="' + S.escapeHtml(returnFilter.query) + '" aria-label="Search active loans" />' +
          '</div>' +
          '<div class="segmented" role="group" aria-label="Filter active loans">' +
            '<button type="button" class="segmented-btn' + (!returnFilter.onlyOverdue ? ' is-active' : '') + '" data-ret-filter="all">All Active</button>' +
            '<button type="button" class="segmented-btn' + (returnFilter.onlyOverdue ? ' is-active' : '') + '" data-ret-filter="overdue">Overdue (' + overdueCount + ')</button>' +
          '</div>' +
        '</div>' +

        '<div class="panel">' + bodyHTML + '</div>' +
      '</section>'
    );
  }

  function bindReturnEvents(container) {
    container.querySelectorAll('[data-nav-go]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.LibraryApp.navigate(btn.getAttribute('data-nav-go')); });
    });

    var search = container.querySelector('#return-search');
    if (search) {
      search.addEventListener('input', function (e) {
        returnFilter.query = e.target.value;
        var pos = e.target.selectionStart;
        window.LibraryApp.rerenderCurrent();
        var next = document.querySelector('#return-search');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    container.querySelectorAll('[data-ret-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        returnFilter.onlyOverdue = btn.getAttribute('data-ret-filter') === 'overdue';
        window.LibraryApp.rerenderCurrent();
      });
    });

    var showAllBtn = container.querySelector('#return-show-all-btn');
    if (showAllBtn) {
      showAllBtn.addEventListener('click', function () {
        returnFilter.onlyOverdue = false;
        returnFilter.query = '';
        window.LibraryApp.rerenderCurrent();
      });
    }

    container.querySelectorAll('[data-action="return-loan"]').forEach(function (btn) {
      btn.addEventListener('click', function () { openReturnModal(btn.getAttribute('data-id')); });
    });
  }

  function openReturnModal(txnId) {
    var txn = S.getTransactions().find(function (t) { return t.id === txnId; });
    if (!txn) return;
    var book = S.getBooks().find(function (b) { return b.id === txn.bookId; });
    var member = S.getMembers().find(function (m) { return m.id === txn.memberId; });
    var defaultReturn = S.todayISO();

    function buildCalcHTML(retDate) {
      var daysLate = S.getOverdueDays(Object.assign({}, txn, { status: 'Borrowed', returnDate: '' }), retDate);
      var fee = S.calculateLateFee(txn, retDate);
      return (
        '<div class="summary-strip" style="margin-top:14px;">' +
          '<div class="summary-item"><span class="summary-item-label">Days Overdue</span><span class="summary-item-value tabular-nums" style="color:' + (daysLate > 0 ? 'var(--status-err)' : 'var(--status-ok)') + ';">' + daysLate + '</span></div>' +
          '<div class="summary-item"><span class="summary-item-label">Calculated Late Fee</span><span class="summary-item-value tabular-nums" style="color:' + (fee > 0 ? 'var(--status-err)' : 'inherit') + ';">' + S.formatCurrency(fee) + '</span></div>' +
        '</div>'
      );
    }

    var body =
      '<form id="return-confirm-form">' +
        '<p style="margin-bottom:12px;">Returning <strong>' + S.escapeHtml(book ? book.title : txn.bookId) + '</strong> borrowed by <strong>' + S.escapeHtml(member ? member.name : txn.memberId) + '</strong>.</p>' +
        '<div class="text-muted mono" style="font-size:0.84rem;margin-bottom:14px;">Loan ' + S.escapeHtml(txn.id) + ' &middot; Due ' + S.formatDate(txn.dueDate) + '</div>' +
        '<div class="form-grid">' +
          '<div class="form-field">' +
            '<label class="form-label" for="rm-date">Return Date <span class="req">*</span></label>' +
            '<input class="form-input mono" type="date" id="rm-date" name="returnDate" value="' + defaultReturn + '" required />' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="rm-notes">Desk Note</label>' +
            '<input class="form-input" id="rm-notes" name="notes" placeholder="Condition on return..." value="' + S.escapeHtml(txn.notes || '') + '" />' +
          '</div>' +
        '</div>' +
        '<div id="rm-calc-preview">' + buildCalcHTML(defaultReturn) + '</div>' +
      '</form>';

    window.LibraryApp.openModal({
      title: 'Confirm Book Return',
      bodyHTML: body,
      footerHTML:
        '<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>' +
        '<button type="submit" form="return-confirm-form" class="btn btn-primary">Complete Return</button>',
      onMount: function (dialog) {
        var dateInput = dialog.querySelector('#rm-date');
        var preview = dialog.querySelector('#rm-calc-preview');
        dateInput.addEventListener('change', function () {
          preview.innerHTML = buildCalcHTML(dateInput.value || S.todayISO());
        });

        var form = dialog.querySelector('#return-confirm-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var returnDate = dateInput.value || S.todayISO();
          var fee = S.calculateLateFee(txn, returnDate);

          var allTxns = S.getTransactions();
          var tIdx = allTxns.findIndex(function (x) { return x.id === txnId; });
          if (tIdx !== -1) {
            allTxns[tIdx].status = 'Returned';
            allTxns[tIdx].returnDate = returnDate;
            allTxns[tIdx].lateFee = fee;
            allTxns[tIdx].notes = form.notes.value.trim();
            S.saveTransactions(allTxns);
          }

          var allBooks = S.getBooks();
          var bIdx = allBooks.findIndex(function (x) { return x.id === txn.bookId; });
          if (bIdx !== -1) {
            allBooks[bIdx].availableCopies = Math.min(
              Number(allBooks[bIdx].totalCopies || 1),
              Number(allBooks[bIdx].availableCopies || 0) + 1
            );
            S.saveBooks(allBooks);
          }

          var feeNote = fee > 0 ? ' (late fee: ' + S.formatCurrency(fee) + ')' : '';
          S.logActivity((member ? member.name : txn.memberId) + ' returned "' + (book ? book.title : txn.bookId) + '"' + feeNote + '.', 'return');
          window.LibraryApp.toast('Book returned successfully' + feeNote + '.', 'success');
          window.LibraryApp.closeModal();
          window.LibraryApp.refreshChrome();
          window.LibraryApp.rerenderCurrent();
        });
      },
    });
  }

  /* ------------------------------------------------------------------------
     TRANSACTION HISTORY VIEW
     ------------------------------------------------------------------------ */
  function getFilteredHistory() {
    var books = S.getBooks();
    var members = S.getMembers();
    var txns = S.getTransactions().map(function (t) {
      var book = books.find(function (b) { return b.id === t.bookId; });
      var member = members.find(function (m) { return m.id === t.memberId; });
      var derivedStatus = S.getDerivedStatus(t);
      var fee = derivedStatus === 'Returned' ? Number(t.lateFee || 0) : S.calculateLateFee(t);
      return Object.assign({}, t, {
        _bookTitle: book ? book.title : t.bookId,
        _memberName: member ? member.name : t.memberId,
        _status: derivedStatus,
        _fee: fee,
      });
    });

    var q = historyState.query.trim().toLowerCase();
    var filtered = txns.filter(function (t) {
      if (historyState.status !== 'all' && t._status !== historyState.status) return false;
      if (q) {
        var hay = [t.id, t.bookId, t._bookTitle, t.memberId, t._memberName, t._status].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var dir = historyState.sortDir === 'asc' ? 1 : -1;
    var key = historyState.sortKey;
    filtered.sort(function (a, b) {
      var av = a[key];
      var bv = b[key];
      if (key === '_fee') return (Number(av || 0) - Number(bv || 0)) * dir;
      return String(av || '').localeCompare(String(bv || '')) * dir;
    });

    return filtered;
  }

  function renderHistory() {
    var filtered = getFilteredHistory();
    var totalPages = Math.max(1, Math.ceil(filtered.length / historyState.pageSize));
    if (historyState.page > totalPages) historyState.page = totalPages;
    var start = (historyState.page - 1) * historyState.pageSize;
    var items = filtered.slice(start, start + historyState.pageSize);

    function sortIndicator(k) {
      if (historyState.sortKey !== k) return '';
      return historyState.sortDir === 'asc' ? ' &#8593;' : ' &#8595;';
    }

    var tableHTML = items.length === 0
      ? S.renderEmptyStateHTML(
          'No matching transactions',
          'Adjust your filters or search query to inspect earlier ledger entries.',
          '<button type="button" class="btn btn-secondary" id="txn-clear-btn">Clear Filters</button>'
        )
      : '<div class="table-wrap">' +
          '<table class="ledger-table">' +
            '<thead>' +
              '<tr>' +
                '<th><button type="button" class="sort-btn" data-sort="id">ID' + sortIndicator('id') + '</button></th>' +
                '<th><button type="button" class="sort-btn" data-sort="_bookTitle">Book' + sortIndicator('_bookTitle') + '</button></th>' +
                '<th><button type="button" class="sort-btn" data-sort="_memberName">Member' + sortIndicator('_memberName') + '</button></th>' +
                '<th><button type="button" class="sort-btn" data-sort="borrowDate">Borrowed' + sortIndicator('borrowDate') + '</button></th>' +
                '<th><button type="button" class="sort-btn" data-sort="dueDate">Due Date' + sortIndicator('dueDate') + '</button></th>' +
                '<th><button type="button" class="sort-btn" data-sort="returnDate">Returned' + sortIndicator('returnDate') + '</button></th>' +
                '<th class="is-num"><button type="button" class="sort-btn" data-sort="_fee">Late Fee' + sortIndicator('_fee') + '</button></th>' +
                '<th><button type="button" class="sort-btn" data-sort="_status">Status' + sortIndicator('_status') + '</button></th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              items.map(function (t) {
                var cls = t._status === 'Returned' ? 'is-ok' : t._status === 'Overdue' ? 'is-err' : 'is-warn';
                return (
                  '<tr class="' + (t._status === 'Overdue' ? 'is-overdue' : '') + '">' +
                    '<td class="mono">' + S.escapeHtml(t.id) + '</td>' +
                    '<td><div class="cell-primary">' + S.escapeHtml(t._bookTitle) + '</div><div class="cell-sub mono">' + S.escapeHtml(t.bookId) + '</div></td>' +
                    '<td><div>' + S.escapeHtml(t._memberName) + '</div><div class="cell-sub mono">' + S.escapeHtml(t.memberId) + '</div></td>' +
                    '<td class="mono">' + S.formatDate(t.borrowDate) + '</td>' +
                    '<td class="mono">' + S.formatDate(t.dueDate) + '</td>' +
                    '<td class="mono">' + (t.returnDate ? S.formatDate(t.returnDate) : '—') + '</td>' +
                    '<td class="is-num" style="color:' + (t._fee > 0 ? 'var(--status-err)' : 'inherit') + ';">' + S.formatCurrency(t._fee) + '</td>' +
                    '<td><span class="ledger-status ' + cls + '">' + t._status + '</span></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="pagination">' +
          '<span class="pagination-info tabular-nums">Showing ' + (start + 1) + '–' + (start + items.length) + ' of ' + filtered.length + ' transactions</span>' +
          '<div class="pagination-controls">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-page="' + (historyState.page - 1) + '"' + (historyState.page <= 1 ? ' disabled' : '') + '>Previous</button>' +
            '<span class="mono text-muted" style="padding:0 6px;">Page ' + historyState.page + ' / ' + totalPages + '</span>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-page="' + (historyState.page + 1) + '"' + (historyState.page >= totalPages ? ' disabled' : '') + '>Next</button>' +
          '</div>' +
        '</div>';

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Transaction History</h2>' +
            '<p class="view-subtitle">Complete borrowing and return ledger (' + filtered.length + ' records)</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" id="txn-export-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
              'Export CSV' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            '<input type="search" id="txn-search" class="field-control search-input-local" placeholder="Search ID, book title, or member..." value="' + S.escapeHtml(historyState.query) + '" aria-label="Search transactions" />' +
            '<select id="txn-status-filter" class="field-control" aria-label="Filter by status">' +
              '<option value="all"' + (historyState.status === 'all' ? ' selected' : '') + '>All Statuses</option>' +
              '<option value="Borrowed"' + (historyState.status === 'Borrowed' ? ' selected' : '') + '>Borrowed</option>' +
              '<option value="Returned"' + (historyState.status === 'Returned' ? ' selected' : '') + '>Returned</option>' +
              '<option value="Overdue"' + (historyState.status === 'Overdue' ? ' selected' : '') + '>Overdue</option>' +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="panel">' + tableHTML + '</div>' +
      '</section>'
    );
  }

  function bindHistoryEvents(container) {
    var search = container.querySelector('#txn-search');
    if (search) {
      search.addEventListener('input', function (e) {
        historyState.query = e.target.value;
        historyState.page = 1;
        var pos = e.target.selectionStart;
        window.LibraryApp.rerenderCurrent();
        var next = document.querySelector('#txn-search');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    var statusSel = container.querySelector('#txn-status-filter');
    if (statusSel) {
      statusSel.addEventListener('change', function (e) {
        historyState.status = e.target.value;
        historyState.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    var clearBtn = container.querySelector('#txn-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        historyState.query = '';
        historyState.status = 'all';
        historyState.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    var exportBtn = container.querySelector('#txn-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var rows = getFilteredHistory().map(function (t) {
          return [t.id, t.bookId, t._bookTitle, t.memberId, t._memberName, t.borrowDate, t.dueDate, t.returnDate || '', t._fee.toFixed(2), t._status];
        });
        S.exportCSV(
          'alderney-transactions-' + S.todayISO() + '.csv',
          ['Transaction ID', 'Book ID', 'Book Title', 'Member ID', 'Member Name', 'Borrow Date', 'Due Date', 'Return Date', 'Late Fee', 'Status'],
          rows
        );
        window.LibraryApp.toast('Transaction ledger exported to CSV.', 'success');
      });
    }

    container.querySelectorAll('[data-sort]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-sort');
        if (historyState.sortKey === key) {
          historyState.sortDir = historyState.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          historyState.sortKey = key;
          historyState.sortDir = 'asc';
        }
        window.LibraryApp.rerenderCurrent();
      });
    });

    container.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = parseInt(btn.getAttribute('data-page'), 10);
        if (!isNaN(next) && next >= 1) {
          historyState.page = next;
          window.LibraryApp.rerenderCurrent();
        }
      });
    });
  }

  window.LibraryTransactions = {
    renderBorrow: renderBorrow,
    bindBorrowEvents: bindBorrowEvents,
    renderReturn: renderReturn,
    bindReturnEvents: bindReturnEvents,
    renderHistory: renderHistory,
    bindHistoryEvents: bindHistoryEvents,
    preselectBorrowBook: preselectBorrowBook,
    preselectBorrowMember: preselectBorrowMember,
    setHistoryStatusFilter: setHistoryStatusFilter,
    openReturnModal: openReturnModal,
  };
})(window);
