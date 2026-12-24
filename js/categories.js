/* ==========================================================================
   Categories Management Module (Add, Edit, Delete, View Books by Category)
   ========================================================================== */

(function (window) {
  'use strict';

  var S = window.LibraryStorage;

  function render() {
    var categories = S.getCategories();
    var books = S.getBooks();

    var gridHTML = '';
    if (categories.length === 0) {
      gridHTML =
        '<div class="panel">' +
          S.renderEmptyStateHTML(
            'No categories defined',
            'Create categories such as Fiction, History, or Science to organize your collection.',
            '<button type="button" class="btn btn-primary" id="cat-empty-add-btn">Add First Category</button>'
          ) +
        '</div>';
    } else {
      gridHTML =
        '<div class="categories-grid">' +
          categories.map(function (cat) {
            var catBooks = books.filter(function (b) { return b.category === cat.name; });
            var totalCopies = catBooks.reduce(function (s, b) { return s + Number(b.totalCopies || 0); }, 0);
            var availCopies = catBooks.reduce(function (s, b) { return s + Number(b.availableCopies || 0); }, 0);
            return (
              '<article class="category-card">' +
                '<div class="category-head">' +
                  '<h3 class="category-name">' + S.escapeHtml(cat.name) + '</h3>' +
                  '<span class="mono text-muted">' + catBooks.length + ' ' + (catBooks.length === 1 ? 'title' : 'titles') + '</span>' +
                '</div>' +
                '<p class="category-desc">' + S.escapeHtml(cat.description || 'Curated subject shelf.') + '</p>' +
                '<div class="category-meta">' +
                  '<span class="tabular-nums">' + availCopies + ' / ' + totalCopies + ' copies available</span>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:6px;">' +
                  '<button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-action="browse-cat" data-name="' + S.escapeHtml(cat.name) + '">View Books</button>' +
                  '<button type="button" class="btn btn-ghost btn-sm" data-action="edit-cat" data-id="' + S.escapeHtml(cat.id) + '">Edit</button>' +
                  '<button type="button" class="btn btn-ghost btn-sm" data-action="delete-cat" data-id="' + S.escapeHtml(cat.id) + '" style="color:var(--status-err);">Delete</button>' +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>';
    }

    return (
      '<section class="view-enter">' +
        '<div class="view-header">' +
          '<div class="view-header-copy">' +
            '<h2 class="view-title">Categories</h2>' +
            '<p class="view-subtitle">' + categories.length + ' curated reading subjects across the library shelves</p>' +
          '</div>' +
          '<div class="view-actions">' +
            '<button type="button" class="btn btn-primary" id="cat-add-btn">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
              'Add Category' +
            '</button>' +
          '</div>' +
        '</div>' +
        gridHTML +
      '</section>'
    );
  }

  function bindEvents(container) {
    var addBtn = container.querySelector('#cat-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openCategoryForm(null); });

    var emptyAdd = container.querySelector('#cat-empty-add-btn');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openCategoryForm(null); });

    container.querySelectorAll('[data-action="browse-cat"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.LibraryBooks.filterByCategory(btn.getAttribute('data-name'));
        window.LibraryApp.navigate('books');
      });
    });

    container.querySelectorAll('[data-action="edit-cat"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var cat = S.getCategories().find(function (c) { return c.id === id; });
        if (cat) openCategoryForm(cat);
      });
    });

    container.querySelectorAll('[data-action="delete-cat"]').forEach(function (btn) {
      btn.addEventListener('click', function () { confirmDeleteCategory(btn.getAttribute('data-id')); });
    });
  }

  function openCategoryForm(existing) {
    var isEdit = !!existing;
    var categories = S.getCategories();
    var defaultId = isEdit ? existing.id : S.generateId('CAT', categories);

    var body =
      '<form id="category-form" novalidate>' +
        '<div class="form-grid">' +
          '<div class="form-field span-2">' +
            '<label class="form-label" for="cf-name">Category Name <span class="req">*</span></label>' +
            '<input class="form-input" id="cf-name" name="name" placeholder="e.g., Classics" value="' + S.escapeHtml(isEdit ? existing.name : '') + '" required />' +
            '<span class="form-error" data-err="name"></span>' +
          '</div>' +
          '<div class="form-field span-2">' +
            '<label class="form-label" for="cf-desc">Description</label>' +
            '<textarea class="form-textarea" id="cf-desc" name="description" placeholder="Brief note describing books in this subject...">' + S.escapeHtml(isEdit ? existing.description : '') + '</textarea>' +
          '</div>' +
        '</div>' +
      '</form>';

    window.LibraryApp.openModal({
      title: isEdit ? 'Edit Category' : 'Add Category',
      bodyHTML: body,
      footerHTML:
        '<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>' +
        '<button type="submit" form="category-form" class="btn btn-primary">' + (isEdit ? 'Save Changes' : 'Add Category') + '</button>',
      onMount: function (dialog) {
        var form = dialog.querySelector('#category-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var name = form.name.value.trim();
          var desc = form.description.value.trim();
          var errEl = form.querySelector('[data-err="name"]');
          errEl.textContent = '';

          if (!name) {
            errEl.textContent = 'Category name is required.';
            return;
          }

          var list = S.getCategories();
          var dup = list.some(function (c) {
            return c.name.toLowerCase() === name.toLowerCase() && (!isEdit || c.id !== existing.id);
          });
          if (dup) {
            errEl.textContent = 'A category with that name already exists.';
            return;
          }

          if (isEdit) {
            var oldName = existing.name;
            var idx = list.findIndex(function (c) { return c.id === existing.id; });
            if (idx !== -1) list[idx] = { id: existing.id, name: name, description: desc };
            S.saveCategories(list);

            // Cascade rename to books in this category so links stay intact
            if (oldName !== name) {
              var books = S.getBooks().map(function (b) {
                return b.category === oldName ? Object.assign({}, b, { category: name }) : b;
              });
              S.saveBooks(books);
            }
            S.logActivity('Renamed category "' + oldName + '" to "' + name + '".', 'category');
            window.LibraryApp.toast('Category updated.', 'success');
          } else {
            list.push({ id: defaultId, name: name, description: desc });
            S.saveCategories(list);
            S.logActivity('Created category "' + name + '".', 'category');
            window.LibraryApp.toast('Category "' + name + '" added.', 'success');
          }

          window.LibraryApp.closeModal();
          window.LibraryApp.rerenderCurrent();
        });
      },
    });
  }

  function confirmDeleteCategory(id) {
    var categories = S.getCategories();
    var cat = categories.find(function (c) { return c.id === id; });
    if (!cat) return;

    var count = S.getBooks().filter(function (b) { return b.category === cat.name; }).length;
    if (count > 0) {
      window.LibraryApp.toast(
        'Cannot delete "' + cat.name + '" because ' + count + ' book(s) use it. Reassign those books first.',
        'warning'
      );
      return;
    }

    window.LibraryApp.confirm({
      title: 'Delete Category',
      message: 'Remove the "' + cat.name + '" category permanently?',
      confirmLabel: 'Delete Category',
      onConfirm: function () {
        S.saveCategories(S.getCategories().filter(function (c) { return c.id !== id; }));
        S.logActivity('Deleted category "' + cat.name + '".', 'delete');
        window.LibraryApp.toast('Category deleted.', 'success');
        window.LibraryApp.rerenderCurrent();
      },
    });
  }

  window.LibraryCategories = {
    render: render,
    bindEvents: bindEvents,
  };
})(window);