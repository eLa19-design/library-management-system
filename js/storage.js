/* ==========================================================================
   Centralized LocalStorage Database Manager
   Keys:
     library_books
     library_members
     library_transactions
     library_categories
     library_settings
     library_activities
   ========================================================================== */

(function (window) {
  'use strict';

  var KEYS = {
    books: 'library_books',
    members: 'library_members',
    transactions: 'library_transactions',
    categories: 'library_categories',
    settings: 'library_settings',
    activities: 'library_activities',
  };

  var COVER_PRESETS = [
    { id: 'emerald', label: 'Emerald Cloth', path: 'assets/images/cover_emerald_classic.jpg', light: false },
    { id: 'oxblood', label: 'Oxblood Leather', path: 'assets/images/cover_oxblood_history.jpg', light: false },
    { id: 'navy', label: 'Midnight Linen', path: 'assets/images/cover_navy_science.jpg', light: false },
    { id: 'umber', label: 'Umber Morocco', path: 'assets/images/cover_umber_mystery.jpg', light: false },
    { id: 'parchment', label: 'Aged Vellum', path: 'assets/images/cover_parchment_poetry.jpg', light: true },
  ];

  function isoDaysAgo(days) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }

  function isoDaysAhead(days) {
    return isoDaysAgo(-days);
  }

  function isoNowMinusHours(hours) {
    var d = new Date(Date.now() - hours * 3600 * 1000);
    return d.toISOString();
  }

  function defaultSettings() {
    return {
      libraryName: 'Alderney Library',
      address: '14 St. Giles Passage, Oxford OX1 3JS',
      email: 'desk@alderneylibrary.org',
      phone: '+44 1865 550192',
      librarianName: 'Arthur Pendelton',
      currency: '$',
      currencyCode: 'USD',
      dailyFine: 5,
      defaultLoanDays: 14,
      theme: 'light',
      sidebarCollapsed: false,
    };
  }

  function defaultCategories() {
    return [
      { id: 'CAT-001', name: 'Fiction', description: 'Novels, short stories, and timeless narrative works.' },
      { id: 'CAT-002', name: 'History', description: 'Chronicles, world affairs, and archival studies.' },
      { id: 'CAT-003', name: 'Science', description: 'Natural philosophy, physics, astronomy, and biology.' },
      { id: 'CAT-004', name: 'Literature', description: 'Poetry, essays, dramatic plays, and literary criticism.' },
      { id: 'CAT-005', name: 'Mystery', description: 'Detective fiction, suspense, and classic whodunits.' },
      { id: 'CAT-006', name: 'Biography', description: 'Memoirs, correspondence, and historical lives.' },
      { id: 'CAT-007', name: 'Technology', description: 'Engineering, computing, and mechanical craft.' },
      { id: 'CAT-008', name: 'Philosophy', description: 'Ethics, logic, political thought, and classic treatises.' },
    ];
  }

  function defaultBooks() {
    return [
      {
        id: 'BK-1001',
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        isbn: '978-0-14-143951-8',
        category: 'Fiction',
        publisher: 'T. Egerton, Whitehall',
        year: 1813,
        totalCopies: 5,
        availableCopies: 3,
        shelf: 'A-12',
        cover: 'assets/images/cover_emerald_classic.jpg',
        addedAt: isoDaysAgo(120),
      },
      {
        id: 'BK-1002',
        title: 'The Decline and Fall of the Roman Empire',
        author: 'Edward Gibbon',
        isbn: '978-0-14-043393-7',
        category: 'History',
        publisher: 'Strahan & Cadell',
        year: 1776,
        totalCopies: 3,
        availableCopies: 2,
        shelf: 'H-04',
        cover: 'assets/images/cover_oxblood_history.jpg',
        addedAt: isoDaysAgo(110),
      },
      {
        id: 'BK-1003',
        title: 'On the Origin of Species',
        author: 'Charles Darwin',
        isbn: '978-0-14-043205-3',
        category: 'Science',
        publisher: 'John Murray',
        year: 1859,
        totalCopies: 4,
        availableCopies: 2,
        shelf: 'S-07',
        cover: 'assets/images/cover_navy_science.jpg',
        addedAt: isoDaysAgo(95),
      },
      {
        id: 'BK-1004',
        title: 'The Hound of the Baskervilles',
        author: 'Arthur Conan Doyle',
        isbn: '978-0-14-043786-7',
        category: 'Mystery',
        publisher: 'George Newnes',
        year: 1902,
        totalCopies: 4,
        availableCopies: 2,
        shelf: 'M-03',
        cover: 'assets/images/cover_umber_mystery.jpg',
        addedAt: isoDaysAgo(82),
      },
      {
        id: 'BK-1005',
        title: 'Leaves of Grass',
        author: 'Walt Whitman',
        isbn: '978-0-14-042199-6',
        category: 'Literature',
        publisher: 'Rome Brothers',
        year: 1855,
        totalCopies: 3,
        availableCopies: 3,
        shelf: 'L-09',
        cover: 'assets/images/cover_parchment_poetry.jpg',
        addedAt: isoDaysAgo(74),
      },
      {
        id: 'BK-1006',
        title: 'Meditations',
        author: 'Marcus Aurelius',
        isbn: '978-0-14-044933-4',
        category: 'Philosophy',
        publisher: 'Penguin Classics',
        year: 180,
        totalCopies: 5,
        availableCopies: 4,
        shelf: 'P-02',
        cover: 'assets/images/cover_emerald_classic.jpg',
        addedAt: isoDaysAgo(60),
      },
      {
        id: 'BK-1007',
        title: 'The Life of Samuel Johnson',
        author: 'James Boswell',
        isbn: '978-0-14-043116-2',
        category: 'Biography',
        publisher: 'Charles Dilly',
        year: 1791,
        totalCopies: 2,
        availableCopies: 1,
        shelf: 'B-05',
        cover: 'assets/images/cover_oxblood_history.jpg',
        addedAt: isoDaysAgo(48),
      },
      {
        id: 'BK-1008',
        title: 'The Analytical Engine',
        author: 'Ada Lovelace',
        isbn: '978-0-19-853864-6',
        category: 'Technology',
        publisher: 'Taylor & Francis',
        year: 1843,
        totalCopies: 3,
        availableCopies: 2,
        shelf: 'T-01',
        cover: 'assets/images/cover_navy_science.jpg',
        addedAt: isoDaysAgo(34),
      },
      {
        id: 'BK-1009',
        title: 'Jane Eyre',
        author: 'Charlotte Bronte',
        isbn: '978-0-14-144114-6',
        category: 'Fiction',
        publisher: 'Smith, Elder & Co.',
        year: 1847,
        totalCopies: 4,
        availableCopies: 3,
        shelf: 'A-15',
        cover: 'assets/images/cover_parchment_poetry.jpg',
        addedAt: isoDaysAgo(21),
      },
      {
        id: 'BK-1010',
        title: 'And Then There Were None',
        author: 'Agatha Christie',
        isbn: '978-0-06-207348-8',
        category: 'Mystery',
        publisher: 'Collins Crime Club',
        year: 1939,
        totalCopies: 3,
        availableCopies: 0,
        shelf: 'M-11',
        cover: 'assets/images/cover_umber_mystery.jpg',
        addedAt: isoDaysAgo(14),
      },
      {
        id: 'BK-1011',
        title: 'Principia Mathematica',
        author: 'Isaac Newton',
        isbn: '978-0-52-008817-7',
        category: 'Science',
        publisher: 'Royal Society',
        year: 1687,
        totalCopies: 2,
        availableCopies: 2,
        shelf: 'S-01',
        cover: 'assets/images/cover_navy_science.jpg',
        addedAt: isoDaysAgo(9),
      },
      {
        id: 'BK-1012',
        title: 'Selected Essays of Montaigne',
        author: 'Michel de Montaigne',
        isbn: '978-0-14-044604-3',
        category: 'Literature',
        publisher: 'Simon Millanges',
        year: 1580,
        totalCopies: 3,
        availableCopies: 3,
        shelf: 'L-04',
        cover: 'assets/images/cover_parchment_poetry.jpg',
        addedAt: isoDaysAgo(5),
      },
    ];
  }

  function defaultMembers() {
    return [
      {
        id: 'MEM-101',
        name: 'Eleanor Ashford',
        email: 'e.ashford@oxfordmail.uk',
        phone: '+44 1865 441203',
        address: '22 Broad Street, Oxford',
        joinedDate: isoDaysAgo(320),
        status: 'Active',
      },
      {
        id: 'MEM-102',
        name: 'Henry Whitaker',
        email: 'h.whitaker@cambridgepost.uk',
        phone: '+44 1223 309811',
        address: '9 King’s Parade, Cambridge',
        joinedDate: isoDaysAgo(280),
        status: 'Active',
      },
      {
        id: 'MEM-103',
        name: 'Clara Beaumont',
        email: 'clara.b@thamespress.uk',
        phone: '+44 20 7946 0218',
        address: '41 Bloomsbury Square, London',
        joinedDate: isoDaysAgo(240),
        status: 'Active',
      },
      {
        id: 'MEM-104',
        name: 'Thomas Aldridge',
        email: 't.aldridge@yorkarchive.uk',
        phone: '+44 1904 612480',
        address: '7 Minster Yard, York',
        joinedDate: isoDaysAgo(195),
        status: 'Active',
      },
      {
        id: 'MEM-105',
        name: 'Beatrice Holloway',
        email: 'b.holloway@bathletters.uk',
        phone: '+44 1225 460721',
        address: '18 Royal Crescent, Bath',
        joinedDate: isoDaysAgo(160),
        status: 'Active',
      },
      {
        id: 'MEM-106',
        name: 'Julian Pembroke',
        email: 'j.pembroke@edinburghreview.uk',
        phone: '+44 131 496 0482',
        address: '5 Charlotte Square, Edinburgh',
        joinedDate: isoDaysAgo(112),
        status: 'Active',
      },
      {
        id: 'MEM-107',
        name: 'Margaret Finch',
        email: 'm.finch@winchester.uk',
        phone: '+44 1962 841105',
        address: '30 High Street, Winchester',
        joinedDate: isoDaysAgo(84),
        status: 'Inactive',
      },
      {
        id: 'MEM-108',
        name: 'Sebastian Thorne',
        email: 's.thorne@durhamcollege.uk',
        phone: '+44 191 334 0019',
        address: '12 Palace Green, Durham',
        joinedDate: isoDaysAgo(40),
        status: 'Active',
      },
    ];
  }

  function defaultTransactions() {
    return [
      // Historical returned transactions across past months (for Monthly Borrowing Chart)
      {
        id: 'TXN-2001',
        bookId: 'BK-1001',
        memberId: 'MEM-101',
        borrowDate: isoDaysAgo(140),
        dueDate: isoDaysAgo(126),
        returnDate: isoDaysAgo(129),
        lateFee: 0,
        status: 'Returned',
        notes: 'Returned in fine condition.',
      },
      {
        id: 'TXN-2002',
        bookId: 'BK-1003',
        memberId: 'MEM-102',
        borrowDate: isoDaysAgo(122),
        dueDate: isoDaysAgo(108),
        returnDate: isoDaysAgo(106),
        lateFee: 10,
        status: 'Returned',
        notes: '2 days overdue; fee collected at desk.',
      },
      {
        id: 'TXN-2003',
        bookId: 'BK-1004',
        memberId: 'MEM-103',
        borrowDate: isoDaysAgo(98),
        dueDate: isoDaysAgo(84),
        returnDate: isoDaysAgo(86),
        lateFee: 0,
        status: 'Returned',
        notes: '',
      },
      {
        id: 'TXN-2004',
        bookId: 'BK-1001',
        memberId: 'MEM-105',
        borrowDate: isoDaysAgo(88),
        dueDate: isoDaysAgo(74),
        returnDate: isoDaysAgo(74),
        lateFee: 0,
        status: 'Returned',
        notes: '',
      },
      {
        id: 'TXN-2005',
        bookId: 'BK-1002',
        memberId: 'MEM-104',
        borrowDate: isoDaysAgo(66),
        dueDate: isoDaysAgo(52),
        returnDate: isoDaysAgo(50),
        lateFee: 10,
        status: 'Returned',
        notes: 'Late return settled in cash.',
      },
      {
        id: 'TXN-2006',
        bookId: 'BK-1006',
        memberId: 'MEM-101',
        borrowDate: isoDaysAgo(52),
        dueDate: isoDaysAgo(38),
        returnDate: isoDaysAgo(41),
        lateFee: 0,
        status: 'Returned',
        notes: '',
      },
      {
        id: 'TXN-2007',
        bookId: 'BK-1008',
        memberId: 'MEM-106',
        borrowDate: isoDaysAgo(37),
        dueDate: isoDaysAgo(23),
        returnDate: isoDaysAgo(24),
        lateFee: 0,
        status: 'Returned',
        notes: '',
      },
      // Active borrowed & overdue transactions matching book availableCopies counts
      {
        id: 'TXN-2008',
        bookId: 'BK-1001',
        memberId: 'MEM-101',
        borrowDate: isoDaysAgo(21),
        dueDate: isoDaysAgo(7),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: 'Reminder note placed on ledger.',
      },
      {
        id: 'TXN-2009',
        bookId: 'BK-1001',
        memberId: 'MEM-103',
        borrowDate: isoDaysAgo(6),
        dueDate: isoDaysAhead(8),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2010',
        bookId: 'BK-1002',
        memberId: 'MEM-104',
        borrowDate: isoDaysAgo(12),
        dueDate: isoDaysAhead(2),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2011',
        bookId: 'BK-1003',
        memberId: 'MEM-102',
        borrowDate: isoDaysAgo(19),
        dueDate: isoDaysAgo(5),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2012',
        bookId: 'BK-1003',
        memberId: 'MEM-108',
        borrowDate: isoDaysAgo(3),
        dueDate: isoDaysAhead(11),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2013',
        bookId: 'BK-1004',
        memberId: 'MEM-105',
        borrowDate: isoDaysAgo(8),
        dueDate: isoDaysAhead(6),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2014',
        bookId: 'BK-1004',
        memberId: 'MEM-106',
        borrowDate: isoDaysAgo(5),
        dueDate: isoDaysAhead(9),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2015',
        bookId: 'BK-1006',
        memberId: 'MEM-108',
        borrowDate: isoDaysAgo(4),
        dueDate: isoDaysAhead(10),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2016',
        bookId: 'BK-1007',
        memberId: 'MEM-104',
        borrowDate: isoDaysAgo(13),
        dueDate: isoDaysAhead(1),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2017',
        bookId: 'BK-1008',
        memberId: 'MEM-102',
        borrowDate: isoDaysAgo(7),
        dueDate: isoDaysAhead(7),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2018',
        bookId: 'BK-1009',
        memberId: 'MEM-103',
        borrowDate: isoDaysAgo(10),
        dueDate: isoDaysAhead(4),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2019',
        bookId: 'BK-1010',
        memberId: 'MEM-101',
        borrowDate: isoDaysAgo(18),
        dueDate: isoDaysAgo(4),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2020',
        bookId: 'BK-1010',
        memberId: 'MEM-105',
        borrowDate: isoDaysAgo(9),
        dueDate: isoDaysAhead(5),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
      {
        id: 'TXN-2021',
        bookId: 'BK-1010',
        memberId: 'MEM-106',
        borrowDate: isoDaysAgo(2),
        dueDate: isoDaysAhead(12),
        returnDate: '',
        lateFee: 0,
        status: 'Borrowed',
        notes: '',
      },
    ];
  }

  function defaultActivities() {
    return [
      { id: 'ACT-1', message: 'Julian Pembroke borrowed "And Then There Were None".', type: 'borrow', timestamp: isoNowMinusHours(6) },
      { id: 'ACT-2', message: 'Added "Selected Essays of Montaigne" to Literature shelf L-04.', type: 'book', timestamp: isoNowMinusHours(28) },
      { id: 'ACT-3', message: 'Sebastian Thorne borrowed "On the Origin of Species".', type: 'borrow', timestamp: isoNowMinusHours(52) },
      { id: 'ACT-4', message: 'Clara Beaumont borrowed "Pride and Prejudice".', type: 'borrow', timestamp: isoNowMinusHours(110) },
      { id: 'ACT-5', message: 'Julian Pembroke returned "The Analytical Engine".', type: 'return', timestamp: isoNowMinusHours(160) },
      { id: 'ACT-6', message: 'Registered new member Sebastian Thorne (MEM-108).', type: 'member', timestamp: isoNowMinusHours(220) },
    ];
  }

  function safeRead(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null) return null;
      var parsed = JSON.parse(raw);
      return parsed;
    } catch (err) {
      console.warn('Corrupted LocalStorage key recovered:', key, err);
      return fallback !== undefined ? fallback : null;
    }
  }

  function safeWrite(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('LocalStorage write failed:', key, err);
      return false;
    }
  }

  function init() {
    var hasBooks = safeRead(KEYS.books);
    var hasMembers = safeRead(KEYS.members);
    var hasTransactions = safeRead(KEYS.transactions);
    var hasCategories = safeRead(KEYS.categories);
    var hasSettings = safeRead(KEYS.settings);
    var hasActivities = safeRead(KEYS.activities);

    // Seed demo data ONLY when a key is completely absent (never overwrite user data)
    if (!Array.isArray(hasCategories)) safeWrite(KEYS.categories, defaultCategories());
    if (!Array.isArray(hasBooks)) safeWrite(KEYS.books, defaultBooks());
    if (!Array.isArray(hasMembers)) safeWrite(KEYS.members, defaultMembers());
    if (!Array.isArray(hasTransactions)) safeWrite(KEYS.transactions, defaultTransactions());
    if (!hasSettings || typeof hasSettings !== 'object' || Array.isArray(hasSettings)) {
      safeWrite(KEYS.settings, defaultSettings());
    } else {
      // Backfill any missing setting properties without overwriting existing values
      var merged = Object.assign({}, defaultSettings(), hasSettings);
      safeWrite(KEYS.settings, merged);
    }
    if (!Array.isArray(hasActivities)) safeWrite(KEYS.activities, defaultActivities());
  }

  function getArray(key) {
    var data = safeRead(key);
    return Array.isArray(data) ? data : [];
  }

  function getBooks() {
    return getArray(KEYS.books);
  }

  function saveBooks(books) {
    return safeWrite(KEYS.books, books);
  }

  function getMembers() {
    return getArray(KEYS.members);
  }

  function saveMembers(members) {
    return safeWrite(KEYS.members, members);
  }

  function getTransactions() {
    return getArray(KEYS.transactions);
  }

  function saveTransactions(transactions) {
    return safeWrite(KEYS.transactions, transactions);
  }

  function getCategories() {
    return getArray(KEYS.categories);
  }

  function saveCategories(categories) {
    return safeWrite(KEYS.categories, categories);
  }

  function getSettings() {
    var s = safeRead(KEYS.settings);
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      var def = defaultSettings();
      safeWrite(KEYS.settings, def);
      return def;
    }
    return Object.assign({}, defaultSettings(), s);
  }

  function saveSettings(settings) {
    return safeWrite(KEYS.settings, Object.assign({}, defaultSettings(), settings));
  }

  function getActivities() {
    return getArray(KEYS.activities);
  }

  function saveActivities(activities) {
    return safeWrite(KEYS.activities, activities);
  }

  function logActivity(message, type) {
    var list = getActivities();
    var entry = {
      id: generateId('ACT', list),
      message: String(message || ''),
      type: type || 'info',
      timestamp: new Date().toISOString(),
    };
    list.unshift(entry);
    if (list.length > 80) list = list.slice(0, 80);
    saveActivities(list);
    return entry;
  }

  function generateId(prefix, existingList) {
    var list = Array.isArray(existingList) ? existingList : [];
    var used = {};
    var maxNum = prefix === 'BK' ? 1000 : prefix === 'TXN' ? 2000 : prefix === 'MEM' ? 100 : 0;

    list.forEach(function (item) {
      if (!item || !item.id) return;
      used[String(item.id).toUpperCase()] = true;
      var m = String(item.id).match(/^([A-Z]+)-(\d+)$/);
      if (m && m[1] === prefix) {
        var n = parseInt(m[2], 10);
        if (n > maxNum) maxNum = n;
      }
    });

    var candidate;
    var pad = prefix === 'ACT' ? 1 : prefix === 'TXN' || prefix === 'BK' ? 4 : 3;
    do {
      maxNum += 1;
      candidate = prefix + '-' + String(maxNum).padStart(pad, '0');
    } while (used[candidate.toUpperCase()]);
    return candidate;
  }

  function todayISO() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function addDaysISO(dateISO, days) {
    var parts = String(dateISO || todayISO()).split('-');
    var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    d.setDate(d.getDate() + Number(days || 0));
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function daysBetweenISO(startISO, endISO) {
    if (!startISO || !endISO) return 0;
    var a = String(startISO).split('-');
    var b = String(endISO).split('-');
    var da = new Date(parseInt(a[0], 10), parseInt(a[1], 10) - 1, parseInt(a[2], 10));
    var db = new Date(parseInt(b[0], 10), parseInt(b[1], 10) - 1, parseInt(b[2], 10));
    return Math.round((db.getTime() - da.getTime()) / (1000 * 60 * 60 * 24));
  }

  function getOverdueDays(transaction, referenceISO) {
    if (!transaction || !transaction.dueDate) return 0;
    var compareDate = transaction.status === 'Returned' && transaction.returnDate
      ? transaction.returnDate
      : (referenceISO || todayISO());
    var diff = daysBetweenISO(transaction.dueDate, compareDate);
    return diff > 0 ? diff : 0;
  }

  function isTransactionOverdue(transaction) {
    if (!transaction || transaction.status === 'Returned') return false;
    return getOverdueDays(transaction) > 0;
  }

  function calculateLateFee(transaction, returnDateISO) {
    if (!transaction) return 0;
    if (transaction.status === 'Returned' && !returnDateISO) {
      return Number(transaction.lateFee || 0);
    }
    var settings = getSettings();
    var dailyFine = Math.max(0, Number(settings.dailyFine || 0));
    var overdueDays = getOverdueDays(
      Object.assign({}, transaction, { status: 'Borrowed', returnDate: '' }),
      returnDateISO || todayISO()
    );
    return Math.round(overdueDays * dailyFine * 100) / 100;
  }

  function getDerivedStatus(transaction) {
    if (!transaction) return 'Unknown';
    if (transaction.status === 'Returned') return 'Returned';
    return isTransactionOverdue(transaction) ? 'Overdue' : 'Borrowed';
  }

  function formatCurrency(amount) {
    var settings = getSettings();
    var symbol = settings.currency || '$';
    var num = Number(amount || 0);
    return symbol + num.toFixed(2);
  }

  function formatDate(dateISO) {
    if (!dateISO) return '—';
    var parts = String(dateISO).slice(0, 10).split('-');
    if (parts.length !== 3) return dateISO;
    var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    if (isNaN(d.getTime())) return dateISO;
    return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatRelativeTime(isoString) {
    if (!isoString) return '';
    var ts = new Date(isoString).getTime();
    if (isNaN(ts)) return '';
    var diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Just now';
    var diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + 'm ago';
    var diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return diffHr + 'h ago';
    var diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return diffDay + 'd ago';
    return formatDate(isoString.slice(0, 10));
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function exportAllJSON() {
    var payload = {
      exportedAt: new Date().toISOString(),
      application: 'Alderney Library Management System',
      version: 1,
      data: {
        library_books: getBooks(),
        library_members: getMembers(),
        library_transactions: getTransactions(),
        library_categories: getCategories(),
        library_settings: getSettings(),
        library_activities: getActivities(),
      },
    };
    return JSON.stringify(payload, null, 2);
  }

  function importAllJSON(rawText) {
    var parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (err) {
      throw new Error('The selected file is not valid JSON.');
    }

    var source = parsed && parsed.data ? parsed.data : parsed;
    if (!source || typeof source !== 'object') {
      throw new Error('Backup structure is missing library records.');
    }

    var books = source.library_books;
    var members = source.library_members;
    var transactions = source.library_transactions;
    var categories = source.library_categories;
    var settings = source.library_settings;
    var activities = source.library_activities;

    if (!Array.isArray(books) || !Array.isArray(members) || !Array.isArray(transactions) || !Array.isArray(categories)) {
      throw new Error('Backup must contain valid books, members, transactions, and categories arrays.');
    }

    saveBooks(books);
    saveMembers(members);
    saveTransactions(transactions);
    saveCategories(categories);
    if (settings && typeof settings === 'object' && !Array.isArray(settings)) {
      saveSettings(settings);
    }
    if (Array.isArray(activities)) {
      saveActivities(activities);
    }

    return {
      books: books.length,
      members: members.length,
      transactions: transactions.length,
      categories: categories.length,
    };
  }

  function clearAllData(reseedDemo) {
    Object.keys(KEYS).forEach(function (k) {
      window.localStorage.removeItem(KEYS[k]);
    });
    if (reseedDemo) {
      init();
    } else {
      safeWrite(KEYS.books, []);
      safeWrite(KEYS.members, []);
      safeWrite(KEYS.transactions, []);
      safeWrite(KEYS.categories, defaultCategories());
      safeWrite(KEYS.settings, defaultSettings());
      safeWrite(KEYS.activities, []);
    }
  }

  function downloadFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function exportCSV(filename, headers, rows) {
    function csvCell(val) {
      var str = String(val === null || val === undefined ? '' : val);
      if (/[",\n\r]/.test(str)) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    }
    var lines = [headers.map(csvCell).join(',')];
    rows.forEach(function (row) {
      lines.push(row.map(csvCell).join(','));
    });
    downloadFile(filename, lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  function renderBookCoverHTML(book, compact) {
    var title = escapeHtml(book ? book.title : 'Untitled');
    var author = escapeHtml(book ? book.author : 'Unknown Author');
    var cover = book && book.cover ? String(book.cover).trim() : '';
    var preset = COVER_PRESETS.find(function (p) { return p.path === cover; });
    var lightClass = preset && preset.light ? ' is-light-cover' : '';

    if (cover) {
      return (
        '<div class="book-cover-frame">' +
          '<img src="' + escapeHtml(cover) + '" alt="Cover of ' + title + '" referrerpolicy="no-referrer" loading="lazy" ' +
          'onerror="this.style.display=\'none\';var fb=this.nextElementSibling;if(fb)fb.style.display=\'flex\';" />' +
          '<div class="book-cover-typo" style="display:none;">' +
            '<span class="cover-title-text">' + title + '</span>' +
            '<span class="cover-author-text">' + author + '</span>' +
          '</div>' +
          (!compact
            ? '<div class="book-cover-overlay' + lightClass + '">' +
                '<span class="cover-title-text">' + title + '</span>' +
                '<span class="cover-author-text">' + author + '</span>' +
              '</div>'
            : '') +
        '</div>'
      );
    }

    return (
      '<div class="book-cover-frame">' +
        '<div class="book-cover-typo">' +
          '<span class="cover-title-text">' + title + '</span>' +
          '<span class="cover-author-text">' + author + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  function renderEmptyStateHTML(title, message, actionHTML) {
    return (
      '<div class="empty-state">' +
        '<svg class="empty-state-art" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
          '<rect x="10" y="14" width="12" height="36" rx="1.5" />' +
          '<rect x="24" y="10" width="13" height="40" rx="1.5" />' +
          '<path d="M40 16l10-3 6 34-10 3z" />' +
          '<path d="M6 52h52" stroke-width="2" />' +
        '</svg>' +
        '<h3>' + escapeHtml(title) + '</h3>' +
        '<p>' + escapeHtml(message) + '</p>' +
        (actionHTML ? '<div style="margin-top:8px;">' + actionHTML + '</div>' : '') +
      '</div>'
    );
  }

  function getStats() {
    var books = getBooks();
    var members = getMembers();
    var transactions = getTransactions();

    var totalTitles = books.length;
    var totalCopies = 0;
    var availableCopies = 0;
    books.forEach(function (b) {
      totalCopies += Math.max(0, Number(b.totalCopies || 0));
      availableCopies += Math.max(0, Number(b.availableCopies || 0));
    });

    var activeLoans = transactions.filter(function (t) { return t.status !== 'Returned'; });
    var overdueLoans = activeLoans.filter(isTransactionOverdue);
    var borrowedCopies = Math.max(0, totalCopies - availableCopies);
    var activeMembers = members.filter(function (m) { return m.status === 'Active'; }).length;

    return {
      totalTitles: totalTitles,
      totalCopies: totalCopies,
      availableCopies: availableCopies,
      borrowedCopies: borrowedCopies,
      activeLoanCount: activeLoans.length,
      overdueCount: overdueLoans.length,
      totalMembers: members.length,
      activeMembers: activeMembers,
      totalTransactions: transactions.length,
      overdueLoans: overdueLoans,
    };
  }

  init();

  window.LibraryStorage = {
    KEYS: KEYS,
    COVER_PRESETS: COVER_PRESETS,
    init: init,
    getBooks: getBooks,
    saveBooks: saveBooks,
    getMembers: getMembers,
    saveMembers: saveMembers,
    getTransactions: getTransactions,
    saveTransactions: saveTransactions,
    getCategories: getCategories,
    saveCategories: saveCategories,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getActivities: getActivities,
    saveActivities: saveActivities,
    logActivity: logActivity,
    generateId: generateId,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    daysBetweenISO: daysBetweenISO,
    getOverdueDays: getOverdueDays,
    isTransactionOverdue: isTransactionOverdue,
    calculateLateFee: calculateLateFee,
    getDerivedStatus: getDerivedStatus,
    formatCurrency: formatCurrency,
    formatDate: formatDate,
    formatRelativeTime: formatRelativeTime,
    escapeHtml: escapeHtml,
    exportAllJSON: exportAllJSON,
    importAllJSON: importAllJSON,
    clearAllData: clearAllData,
    downloadFile: downloadFile,
    exportCSV: exportCSV,
    renderBookCoverHTML: renderBookCoverHTML,
    renderEmptyStateHTML: renderEmptyStateHTML,
    getStats: getStats,
  };
})(window);
