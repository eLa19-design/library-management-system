/* ==========================================================================
   Book Management Module (CRUD, Search, Filters, Grid/Table, Pagination)
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  var state = {
    query: '',
    category: 'all',
    availability: 'all',
    viewMode: 'grid',
    page: 1,
    pageSize: 8,
  };

  function getFilteredBooks() {
    var books = S.getBooks().slice().sort(function (a, b) {
      return String(b.addedAt || '').localeCompare(String(a.addedAt || '')) || String(b.id).localeCompare(String(a.id));
    });
    var q = state.query.trim().toLowerCase();

    return books.filter(function (book) {
      if (state.category !== 'all' && book.category !== state.category) return false;
      var avail = Number(book.availableCopies || 0);
      if (state.availability === 'available' && avail <= 0) return false;
      if (state.availability === 'unavailable' && avail > 0) return false;
      if (q) {
        var hay = [book.id, book.title, book.author, book.isbn, book.category, book.publisher, book.shelf]
          .join(' ')
          .toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var categories = S.getCategories();
    var allFiltered = getFilteredBooks();
    var totalPages = Math.max(1, Math.ceil(allFiltered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.pageSize;
    var pageItems = allFiltered.slice(start, start + state.pageSize);

    var categoryOptions = '<option value="all">All Categories</option>' +
      categories.map(function (c) {
        return '<option value="' + S.escapeHtml(c.name) + '"' + (state.category === c.name ? ' selected' : '') + '>' + S.escapeHtml(c.name) + '</option>';
      }).join('');

    var contentHTML = '';
    if (pageItems.length === 0) {
      var hasFilter = state.query || state.category !== 'all' || state.availability !== 'all';
      contentHTML =
        '<div class="panel">' +
          S.renderEmptyStateHTML(
            hasFilter ? 'No matching volumes found' : 'Your shelves are empty',
            hasFilter
              ? 'Try clearing your search terms or switching category filters to browse the catalogue.'
              : 'Begin cataloging your collection by adding your first book to the ledger.',
            hasFilter
              ? '<button type="button" class="btn btn-secondary" id="books-clear-filters-btn">Clear Filters</button>'
              : '<button type="button" class="btn btn-primary" id="books-empty-add-btn">Add First Book</button>'
          ) +
        '</div>';
    } else if (state.viewMode === 'grid') {
      contentHTML =
        '<div class="books-grid">' +
          pageItems.map(renderGridCard).join('') +
        '</div>' +
        '<div class="panel" style="margin-top:18px;">' + renderPagination(allFiltered.length, start, pageItems.length, totalPages) + '</div>';
    } else {
      contentHTML =
        '<div class="panel">' +
          '<div class="table-wrap">' +
            '<table class="ledger-table">' +
              '<thead>' +
                '<tr>' +
                  '<th>Volume</th>' +
                  '<th>ID / ISBN</th>' +
                  '<th>Category</th>' +
                  '<th>Shelf</th>' +
                  '<th class="is-num">Year</th>' +
                  '<th class="is-num">Copies</th>' +
                  '<th>Availability</th>' +
                  '<th style="text-align:right;">Actions</th>' +
                '</tr>' +
              '</thead>' +
              '<tbody>' +
                pageItems.map(renderTableRow).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
          renderPagination(allFiltered.length, start, pageItems.length, totalPages) +
        '</div>';
    }

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Book Catalogue</h2>' +
            '<p class="view-subtitle">' + allFiltered.length + ' ' + (allFiltered.length === 1 ? 'volume' : 'volumes') + ' listed in the local catalogue</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-secondary" id="books-export-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
              'Export CSV' +
            '</button>' +
            '<button type="button" class="btn btn-primary" id="books-add-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
              'Add Book' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="toolbar">' +
          '<div class="toolbar-group">' +
            '<input type="search" id="books-search" class="field-control search-input-local" placeholder="Search title, author, ISBN, or category..." value="' + S.escapeHtml(state.query) + '" aria-label="Search books" />' +
            '<select id="books-category-filter" class="field-control" aria-label="Filter by category">' + categoryOptions + '</select>' +
            '<select id="books-availability-filter" class="field-control" aria-label="Filter by availability">' +
              '<option value="all"' + (state.availability === 'all' ? ' selected' : '') + '>All Status</option>' +
              '<option value="available"' + (state.availability === 'available' ? ' selected' : '') + '>Available Only</option>' +
              '<option value="unavailable"' + (state.availability === 'unavailable' ? ' selected' : '') + '>All Borrowed</option>' +
            '</select>' +
          '</div>' +
          '<div class="segmented" role="group" aria-label="View layout">' +
            '<button type="button" class="segmented-btn' + (state.viewMode === 'grid' ? ' is-active' : '') + '" data-view-mode="grid" aria-pressed="' + (state.viewMode === 'grid') + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>' +
              'Grid' +
            '</button>' +
            '<button type="button" class="segmented-btn' + (state.viewMode === 'table' ? ' is-active' : '') + '" data-view-mode="table" aria-pressed="' + (state.viewMode === 'table') + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>' +
              'Table' +
            '</button>' +
          '</div>' +
        '</div>' +

        contentHTML +
      '</section>'
    );
  }

  function renderGridCard(book) {
    var avail = Number(book.availableCopies || 0);
    var total = Number(book.totalCopies || 0);
    var statusClass = avail > 0 ? 'is-ok' : 'is-err';
    var statusText = avail > 0 ? avail + ' of ' + total + ' available' : 'Out on loan';

    return (
      '<article class="book-card">' +
        '<button type="button" class="book-card-cover-btn" data-action="view-book" data-id="' + S.escapeHtml(book.id) + '" aria-label="View details for ' + S.escapeHtml(book.title) + '">' +
          S.renderBookCoverHTML(book, false) +
        '</button>' +
        '<div class="book-card-body">' +
          '<div class="book-card-kicker">' +
            '<span>' + S.escapeHtml(book.category) + '</span>' +
            '<span aria-hidden="true">&middot;</span>' +
            '<span>Shelf ' + S.escapeHtml(book.shelf) + '</span>' +
          '</div>' +
          '<h3 class="book-card-title">' + S.escapeHtml(book.title) + '</h3>' +
          '<p class="book-card-author">' + S.escapeHtml(book.author) + '</p>' +
          '<div class="book-card-availability">' +
            '<span class="status-label ' + statusClass + '">' + statusText + '</span>' +
            '<span class="mono text-muted">' + S.escapeHtml(book.year || '—') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="book-card-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-action="view-book" data-id="' + S.escapeHtml(book.id) + '">Details</button>' +
          '<button type="button" class="btn btn-ghost btn-sm btn-icon" title="Edit book" aria-label="Edit ' + S.escapeHtml(book.title) + '" data-action="edit-book" data-id="' + S.escapeHtml(book.id) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
          '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm btn-icon" title="Delete book" aria-label="Delete ' + S.escapeHtml(book.title) + '" data-action="delete-book" data-id="' + S.escapeHtml(book.id) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>' +
          '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderTableRow(book) {
    var avail = Number(book.availableCopies || 0);
    var total = Number(book.totalCopies || 0);
    var badge = avail > 0
      ? '<span class="ledger-status is-ok">Available</span>'
      : '<span class="ledger-status is-err">Borrowed</span>';

    return (
      '<tr>' +
        '<td>' +
          '<div class="table-book-cell">' +
            '<div class="mini-cover">' + S.renderBookCoverHTML(book, true) + '</div>' +
            '<div style="min-width:0;">' +
              '<div class="cell-primary">' + S.escapeHtml(book.title) + '</div>' +
              '<div class="cell-sub">' + S.escapeHtml(book.author) + '</div>' +
            '</div>' +
          '</div>' +
        '</td>' +
        '<td><div class="mono">' + S.escapeHtml(book.id) + '</div><div class="cell-sub mono">' + S.escapeHtml(book.isbn) + '</div></td>' +
        '<td>' + S.escapeHtml(book.category) + '</td>' +
        '<td class="mono">' + S.escapeHtml(book.shelf) + '</td>' +
        '<td class="is-num">' + S.escapeHtml(book.year || '—') + '</td>' +
        '<td class="is-num">' + avail + ' / ' + total + '</td>' +
        '<td>' + badge + '</td>' +
        '<td>' +
          '<div class="table-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="view-book" data-id="' + S.escapeHtml(book.id) + '">View</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="edit-book" data-id="' + S.escapeHtml(book.id) + '">Edit</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="delete-book" data-id="' + S.escapeHtml(book.id) + '" style="color:var(--status-err);">Delete</button>' +
          '</div>' +
        '</td>' +
      '</tr>'
    );
  }

  function renderPagination(total, start, count, totalPages) {
    var from = total === 0 ? 0 : start + 1;
    var to = start + count;
    return (
      '<div class="pagination">' +
        '<span class="pagination-info tabular-nums">Showing ' + from + '–' + to + ' of ' + total + ' volumes</span>' +
        '<div class="pagination-controls">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>Previous</button>' +
          '<span class="mono text-muted" style="padding:0 6px;">Page ' + state.page + ' / ' + totalPages + '</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? ' disabled' : '') + '>Next</button>' +
        '</div>' +
      '</div>'
    );
  }

  function bindEvents(container) {
    var addBtn = container.querySelector('#books-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openBookForm(null); });

    var emptyAddBtn = container.querySelector('#books-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.addEventListener('click', function () { openBookForm(null); });

    var clearBtn = container.querySelector('#books-clear-filters-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.query = '';
        state.category = 'all';
        state.availability = 'all';
        state.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    var exportBtn = container.querySelector('#books-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var rows = getFilteredBooks().map(function (b) {
          return [b.id, b.title, b.author, b.isbn, b.category, b.publisher, b.year, b.totalCopies, b.availableCopies, b.shelf];
        });
        S.exportCSV(
          'alderney-books-' + S.todayISO() + '.csv',
          ['Book ID', 'Title', 'Author', 'ISBN', 'Category', 'Publisher', 'Year', 'Total Copies', 'Available Copies', 'Shelf'],
          rows
        );
        window.LibraryApp.toast('Book catalogue exported to CSV.', 'success');
      });
    }

    var searchInput = container.querySelector('#books-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.query = e.target.value;
        state.page = 1;
        var pos = e.target.selectionStart;
        window.LibraryApp.rerenderCurrent();
        var next = document.querySelector('#books-search');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    var catSel = container.querySelector('#books-category-filter');
    if (catSel) {
      catSel.addEventListener('change', function (e) {
        state.category = e.target.value;
        state.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    var availSel = container.querySelector('#books-availability-filter');
    if (availSel) {
      availSel.addEventListener('change', function (e) {
        state.availability = e.target.value;
        state.page = 1;
        window.LibraryApp.rerenderCurrent();
      });
    }

    container.querySelectorAll('[data-view-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.viewMode = btn.getAttribute('data-view-mode');
        window.LibraryApp.rerenderCurrent();
      });
    });

    container.querySelectorAll('[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = parseInt(btn.getAttribute('data-page'), 10);
        if (!isNaN(next) && next >= 1) {
          state.page = next;
          window.LibraryApp.rerenderCurrent();
        }
      });
    });

    container.querySelectorAll('[data-action="view-book"]').forEach(function (btn) {
      btn.addEventListener('click', function () { openBookDetails(btn.getAttribute('data-id')); });
    });

    container.querySelectorAll('[data-action="edit-book"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var book = S.getBooks().find(function (b) { return b.id === id; });
        if (book) openBookForm(book);
      });
    });

    container.querySelectorAll('[data-action="delete-book"]').forEach(function (btn) {
      btn.addEventListener('click', function () { confirmDeleteBook(btn.getAttribute('data-id')); });
    });
  }

  function openBookDetails(bookId) {
    var book = S.getBooks().find(function (b) { return b.id === bookId; });
    if (!book) return;

    var txns = S.getTransactions().filter(function (t) { return t.bookId === bookId; });
    var members = S.getMembers();
    var activeCount = txns.filter(function (t) { return t.status !== 'Returned'; }).length;

    var historyHTML = txns.length === 0
      ? '<p class="text-muted" style="font-size:0.94rem;">No borrowing records for this volume yet.</p>'
      : '<div class="table-wrap" style="margin-top:8px;">' +
          '<table class="ledger-table">' +
            '<thead><tr><th>Member</th><th>Borrowed</th><th>Due</th><th>Status</th></tr></thead>' +
            '<tbody>' +
              txns.slice(0, 6).map(function (t) {
                var member = members.find(function (m) { return m.id === t.memberId; });
                var st = S.getDerivedStatus(t);
                var cls = st === 'Returned' ? 'is-ok' : st === 'Overdue' ? 'is-err' : 'is-warn';
                return (
                  '<tr>' +
                    '<td>' + S.escapeHtml(member ? member.name : t.memberId) + '</td>' +
                    '<td class="mono">' + S.formatDate(t.borrowDate) + '</td>' +
                    '<td class="mono">' + S.formatDate(t.dueDate) + '</td>' +
                    '<td><span class="ledger-status ' + cls + '">' + st + '</span></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';

    var body =
      '<div class="detail-split">' +
        '<div>' + S.renderBookCoverHTML(book, false) + '</div>' +
        '<div>' +
          '<div class="text-muted" style="font-size:0.9rem;">' + S.escapeHtml(book.category) + ' &middot; Shelf ' + S.escapeHtml(book.shelf) + '</div>' +
          '<h3 style="font-size:1.5rem;margin-top:4px;">' + S.escapeHtml(book.title) + '</h3>' +
          '<p class="text-secondary" style="font-size:1.05rem;font-style:italic;margin-top:2px;">by ' + S.escapeHtml(book.author) + '</p>' +
          '<dl class="detail-list">' +
            '<div><dt>Book ID</dt><dd class="mono">' + S.escapeHtml(book.id) + '</dd></div>' +
            '<div><dt>ISBN</dt><dd class="mono">' + S.escapeHtml(book.isbn) + '</dd></div>' +
            '<div><dt>Publisher</dt><dd>' + S.escapeHtml(book.publisher || '—') + '</dd></div>' +
            '<div><dt>Publication Year</dt><dd class="mono">' + S.escapeHtml(book.year || '—') + '</dd></div>' +
            '<div><dt>Copies Available</dt><dd class="mono">' + book.availableCopies + ' of ' + book.totalCopies + '</dd></div>' +
            '<div><dt>Currently Borrowed</dt><dd class="mono">' + activeCount + '</dd></div>' +
          '</dl>' +
        '</div>' +
      '</div>' +
      '<div style="margin-top:22px;padding-top:16px;border-top:1px solid var(--border-subtle);">' +
        '<h4 style="font-size:1.05rem;margin-bottom:6px;">Recent Loan Ledger</h4>' +
        historyHTML +
      '</div>';

    var footer =
      '<button type="button" class="btn btn-secondary" data-modal-close>Close</button>' +
      '<button type="button" class="btn btn-secondary" id="detail-edit-book-btn">Edit Volume</button>' +
      (Number(book.availableCopies) > 0
        ? '<button type="button" class="btn btn-primary" id="detail-borrow-book-btn">Borrow This Book</button>'
        : '<button type="button" class="btn btn-primary" disabled>No Copies Available</button>');

    window.LibraryApp.openModal({
      title: 'Volume Details',
      bodyHTML: body,
      footerHTML: footer,
      size: 'lg',
      onMount: function (dialog) {
        var editBtn = dialog.querySelector('#detail-edit-book-btn');
        if (editBtn) editBtn.addEventListener('click', function () {
          window.LibraryApp.closeModal();
          openBookForm(book);
        });
        var borrowBtn = dialog.querySelector('#detail-borrow-book-btn');
        if (borrowBtn) borrowBtn.addEventListener('click', function () {
          window.LibraryApp.closeModal();
          window.LibraryTransactions.preselectBorrowBook(book.id);
          window.LibraryApp.navigate('borrow');
        });
      },
    });
  }

  function openBookForm(existingBook) {
    var isEdit = !!existingBook;
    var books = S.getBooks();
    var categories = S.getCategories();
    var defaultId = isEdit ? existingBook.id : S.generateId('BK', books);
    var activeCover = isEdit ? (existingBook.cover || '') : S.COVER_PRESETS[0].path;

    var catOptions = categories.map(function (c) {
      var sel = (isEdit && existingBook.category === c.name) ? ' selected' : '';
      return '<option value="' + S.escapeHtml(c.name) + '"' + sel + '>' + S.escapeHtml(c.name) + '</option>';
    }).join('');

    var swatches = S.COVER_PRESETS.map(function (p) {
      return (
        '<button type="button" class="cover-swatch' + (activeCover === p.path ? ' is-selected' : '') + '" data-cover-path="' + S.escapeHtml(p.path) + '" title="' + S.escapeHtml(p.label) + '">' +
          '<img src="' + S.escapeHtml(p.path) + '" alt="' + S.escapeHtml(p.label) + '" />' +
        '</button>'
      );
    }).join('');

    var formHTML =
      '<form id="book-form" novalidate>' +
        '<div class="form-grid">' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-id">Book ID <span class="req">*</span></label>' +
            '<input class="form-input mono" id="bf-id" name="id" value="' + S.escapeHtml(defaultId) + '" ' + (isEdit ? 'readonly' : '') + ' required />' +
            '<span class="form-error" data-err="id"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-isbn">ISBN <span class="req">*</span></label>' +
            '<input class="form-input mono" id="bf-isbn" name="isbn" placeholder="978-0-14-143951-8" value="' + S.escapeHtml(isEdit ? existingBook.isbn : '') + '" required />' +
            '<span class="form-error" data-err="isbn"></span>' +
          '</div>' +
          '<div class="form-field span-2">' +
            '<label class="form-label" for="bf-title">Book Title <span class="req">*</span></label>' +
            '<input class="form-input" id="bf-title" name="title" placeholder="Enter full title" value="' + S.escapeHtml(isEdit ? existingBook.title : '') + '" required />' +
            '<span class="form-error" data-err="title"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-author">Author Name <span class="req">*</span></label>' +
            '<input class="form-input" id="bf-author" name="author" placeholder="e.g., Jane Austen" value="' + S.escapeHtml(isEdit ? existingBook.author : '') + '" required />' +
            '<span class="form-error" data-err="author"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-category">Category <span class="req">*</span></label>' +
            '<select class="form-select" id="bf-category" name="category" required>' + catOptions + '</select>' +
            '<span class="form-error" data-err="category"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-publisher">Publisher</label>' +
            '<input class="form-input" id="bf-publisher" name="publisher" placeholder="e.g., Penguin Classics" value="' + S.escapeHtml(isEdit ? existingBook.publisher : '') + '" />' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-year">Publication Year</label>' +
            '<input class="form-input mono" id="bf-year" name="year" type="number" min="100" max="2100" placeholder="1813" value="' + S.escapeHtml(isEdit ? existingBook.year : '') + '" />' +
            '<span class="form-error" data-err="year"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-total">Total Copies <span class="req">*</span></label>' +
            '<input class="form-input mono" id="bf-total" name="totalCopies" type="number" min="1" max="999" value="' + S.escapeHtml(isEdit ? existingBook.totalCopies : 1) + '" required />' +
            '<span class="form-error" data-err="totalCopies"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-available">Available Copies <span class="req">*</span></label>' +
            '<input class="form-input mono" id="bf-available" name="availableCopies" type="number" min="0" max="999" value="' + S.escapeHtml(isEdit ? existingBook.availableCopies : 1) + '" required />' +
            '<span class="form-error" data-err="availableCopies"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-shelf">Shelf Number <span class="req">*</span></label>' +
            '<input class="form-input mono" id="bf-shelf" name="shelf" placeholder="e.g., A-12" value="' + S.escapeHtml(isEdit ? existingBook.shelf : '') + '" required />' +
            '<span class="form-error" data-err="shelf"></span>' +
          '</div>' +
          '<div class="form-field">' +
            '<label class="form-label" for="bf-cover-upload">Upload Custom Cover</label>' +
            '<input class="form-input" id="bf-cover-upload" type="file" accept="image/*" style="padding:7px;" />' +
          '</div>' +
          '<div class="form-field span-2">' +
            '<label class="form-label">Select Vintage Binding or Cover Image URL</label>' +
            '<div class="cover-picker-row" id="bf-cover-swatches">' + swatches + '</div>' +
            '<input class="form-input" id="bf-cover" name="cover" placeholder="assets/images/cover_emerald_classic.jpg or leave blank for typographic cover" value="' + S.escapeHtml(activeCover) + '" style="margin-top:8px;" />' +
            '<span class="form-hint">Choose an antique cloth binding above, upload a local photo (stored offline), or leave blank for a stamped typographic cover.</span>' +
          '</div>' +
        '</div>' +
      '</form>';

    window.LibraryApp.openModal({
      title: isEdit ? 'Edit Book Record' : 'Add New Book',
      bodyHTML: formHTML,
      footerHTML:
        '<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>' +
        '<button type="submit" form="book-form" class="btn btn-primary">' + (isEdit ? 'Save Changes' : 'Add to Catalogue') + '</button>',
      onMount: function (dialog) {
        var form = dialog.querySelector('#book-form');
        var coverInput = dialog.querySelector('#bf-cover');
        var totalInput = dialog.querySelector('#bf-total');
        var availInput = dialog.querySelector('#bf-available');
        var uploadInput = dialog.querySelector('#bf-cover-upload');

        // Keep available copies in sync when adding a brand new book
        if (!isEdit) {
          totalInput.addEventListener('input', function () {
            availInput.value = totalInput.value;
          });
        }

        dialog.querySelectorAll('[data-cover-path]').forEach(function (sw) {
          sw.addEventListener('click', function () {
            var p = sw.getAttribute('data-cover-path');
            coverInput.value = p;
            dialog.querySelectorAll('[data-cover-path]').forEach(function (el) { el.classList.remove('is-selected'); });
            sw.classList.add('is-selected');
          });
        });

        uploadInput.addEventListener('change', function () {
          var file = uploadInput.files && uploadInput.files[0];
          if (!file) return;
          if (!file.type.startsWith('image/')) {
            window.LibraryApp.toast('Please choose a valid image file.', 'error');
            return;
          }
          compressImageToDataURL(file, 360, 480, function (dataUrl) {
            coverInput.value = dataUrl;
            dialog.querySelectorAll('[data-cover-path]').forEach(function (el) { el.classList.remove('is-selected'); });
            window.LibraryApp.toast('Cover image loaded for offline storage.', 'success');
          });
        });

        form.addEventListener('submit', function (e) {
          e.preventDefault();
          handleBookSave(form, isEdit, existingBook);
        });
      },
    });
  }

  function compressImageToDataURL(file, maxW, maxH, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = function () {
        window.LibraryApp.toast('Could not read the selected image.', 'error');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function setFormError(form, field, message) {
    var errEl = form.querySelector('[data-err="' + field + '"]');
    var inputEl = form.querySelector('[name="' + field + '"]');
    if (errEl) errEl.textContent = message || '';
    if (inputEl) inputEl.classList.toggle('is-invalid', Boolean(message));
  }

  function handleBookSave(form, isEdit, existingBook) {
    var fields = ['id', 'isbn', 'title', 'author', 'category', 'year', 'totalCopies', 'availableCopies', 'shelf'];
    fields.forEach(function (f) { setFormError(form, f, ''); });

    function fieldValue(name) {
      var el = form.querySelector('[name="' + name + '"]');
      return el ? String(el.value || '').trim() : '';
    }

    var id = fieldValue('id');
    var isbn = fieldValue('isbn');
    var title = fieldValue('title');
    var author = fieldValue('author');
    var category = fieldValue('category');
    var publisher = fieldValue('publisher');
    var yearVal = fieldValue('year');
    var totalCopies = parseInt(fieldValue('totalCopies'), 10);
    var availableCopies = parseInt(fieldValue('availableCopies'), 10);
    var shelf = fieldValue('shelf');
    var cover = fieldValue('cover');

    var books = S.getBooks();
    var valid = true;

    if (!id) { setFormError(form, 'id', 'Book ID is required.'); valid = false; }
    else if (!isEdit && books.some(function (b) { return b.id.toLowerCase() === id.toLowerCase(); })) {
      setFormError(form, 'id', 'This Book ID already exists.'); valid = false;
    }

    if (!isbn) { setFormError(form, 'isbn', 'ISBN is required.'); valid = false; }
    if (!title) { setFormError(form, 'title', 'Book title is required.'); valid = false; }
    if (!author) { setFormError(form, 'author', 'Author name is required.'); valid = false; }
    if (!category) { setFormError(form, 'category', 'Select a category.'); valid = false; }
    if (!shelf) { setFormError(form, 'shelf', 'Shelf number is required.'); valid = false; }

    var year = yearVal ? parseInt(yearVal, 10) : '';
    if (yearVal && (isNaN(year) || year < 100 || year > 2100)) {
      setFormError(form, 'year', 'Enter a valid year (100–2100).'); valid = false;
    }

    if (isNaN(totalCopies) || totalCopies < 1) {
      setFormError(form, 'totalCopies', 'Must be at least 1 copy.'); valid = false;
    }
    if (isNaN(availableCopies) || availableCopies < 0) {
      setFormError(form, 'availableCopies', 'Cannot be negative.'); valid = false;
    } else if (!isNaN(totalCopies) && availableCopies > totalCopies) {
      setFormError(form, 'availableCopies', 'Cannot exceed total copies.'); valid = false;
    }

    if (!valid) return;

    var record = {
      id: id,
      title: title,
      author: author,
      isbn: isbn,
      category: category,
      publisher: publisher,
      year: year,
      totalCopies: totalCopies,
      availableCopies: availableCopies,
      shelf: shelf,
      cover: cover,
      addedAt: isEdit ? existingBook.addedAt : S.todayISO(),
    };

    if (isEdit) {
      var idx = books.findIndex(function (b) { return b.id === existingBook.id; });
      if (idx !== -1) books[idx] = record;
      if (!S.saveBooks(books)) {
        window.LibraryApp.toast('Storage quota exceeded while saving book.', 'error');
        return;
      }
      S.logActivity('Updated book "' + record.title + '" (' + record.id + ').', 'book');
      window.LibraryApp.toast('Book updated successfully.', 'success');
    } else {
      books.unshift(record);
      if (!S.saveBooks(books)) {
        window.LibraryApp.toast('Storage quota exceeded. Try a smaller cover image.', 'error');
        return;
      }
      S.logActivity('Added "' + record.title + '" to ' + record.category + ' shelf ' + record.shelf + '.', 'book');
      window.LibraryApp.toast('Added "' + record.title + '" to the catalogue.', 'success');
    }

    window.LibraryApp.closeModal();
    window.LibraryApp.refreshChrome();
    window.LibraryApp.rerenderCurrent();
  }

  function confirmDeleteBook(bookId) {
    var books = S.getBooks();
    var book = books.find(function (b) { return b.id === bookId; });
    if (!book) return;

    var activeLoans = S.getTransactions().filter(function (t) {
      return t.bookId === bookId && t.status !== 'Returned';
    });

    if (activeLoans.length > 0) {
      window.LibraryApp.toast('Cannot delete "' + book.title + '" while ' + activeLoans.length + ' copy/copies are borrowed.', 'warning');
      return;
    }

    window.LibraryApp.confirm({
      title: 'Delete Book',
      message: 'Remove "' + book.title + '" (' + book.id + ') permanently from the catalogue? This cannot be undone.',
      confirmLabel: 'Delete Book',
      onConfirm: function () {
        var next = S.getBooks().filter(function (b) { return b.id !== bookId; });
        S.saveBooks(next);
        S.logActivity('Removed "' + book.title + '" (' + book.id + ') from catalogue.', 'delete');
        window.LibraryApp.toast('Book deleted from catalogue.', 'success');
        window.LibraryApp.refreshChrome();
        window.LibraryApp.rerenderCurrent();
      },
    });
  }

  function filterByCategory(categoryName) {
    state.category = categoryName || 'all';
    state.availability = 'all';
    state.query = '';
    state.page = 1;
  }

  window.LibraryBooks = {
    render: render,
    bindEvents: bindEvents,
    openBookForm: openBookForm,
    openBookDetails: openBookDetails,
    filterByCategory: filterByCategory,
  };
})(window);