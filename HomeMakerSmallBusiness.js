
document.addEventListener('DOMContentLoaded', function(){



  // ============================================
  // GLOBAL VARIABLES
  // ============================================
  
  var descriptionInput = document.getElementById('description');
  var amountInput = document.getElementById('amount');
  var categorySelect = document.getElementById('expenseCategory');
  var addBtn = document.getElementById('addBtn');
  var clearAllBtn = document.getElementById('clearBtn');
  var listContainer = document.getElementById('list');
  var totalSpan = document.getElementById('total');
  var themeToggle = document.getElementById('themeToggle');
  var newCategoryInput = document.getElementById('newCategoryName');
  var addCategoryBtn = document.getElementById('addCategoryBtn');
  var categoryListDiv = document.getElementById('categoryList');
  
  console.log("=== APPLICATION STARTED ===");
  
  var editingItemDom = null;
  var activeFilter = 'all';
  
  var defaultCategories = ['Tution', 'Small Business'];
  var allCategories = ['Tution', 'Small Business'];
  
  var categoryIcons = {
    'Tution': '📚',
    'Small Business': '👩🏻‍💼',
    'Food': '🍔',
    'Transport': '🚗',
    'Rent': '🏠',
    'Medical': '💊',
    'Need': '🛒',
    'Bills': '⚡',
    'Others': '📦'
  };

  // ============================================
  // FORMAT CURRENCY (negative shows minus sign)
  // ============================================
  function formatCurrency(value) {
    var num = Number(value);
    if (num < 0) {
      return '-Rs ' + Math.abs(num).toFixed(2);
    } else {
      return '+Rs ' + num.toFixed(2);
    }
  }

  // ============================================
  // HELPER: Compute current balance (total nettotal)
  // ============================================
  function computeCurrentTotal() {
    var allRows = document.querySelectorAll('#list .transaction-item');
    var total = 0;
    for (var i = 0; i < allRows.length; i++) {
      var amt = parseFloat(allRows[i].getAttribute('data-amount'));
      if (!isNaN(amt)) total = total + amt;
    }
    return total;
  }

  // ============================================
  // BALANCE ALERT VALIDATION (NEW REQUIREMENT)
  // Returns true if transaction is safe or user confirms, false if blocked.
  // Parameters: newAmount (number), editingRow (null or row DOM element being edited)
  // ============================================
  function validateBalanceAndWarn(newAmount, editingRow) {
    // Only check for expense (negative amount)
    if (newAmount >= 0) return true;
    
    // Calculate current balance before this transaction is applied
    var currentBalance = computeCurrentTotal();
    var originalAmount = 0;
    
    // If we are editing an existing transaction, we must exclude its current amount from the balance
    // because it's going to be replaced.
    if (editingRow !== null) {
      var oldAmount = parseFloat(editingRow.getAttribute('data-amount'));
      if (!isNaN(oldAmount)) {
        // Remove old amount from current balance to get "balance without this transaction"
        currentBalance = currentBalance - oldAmount;
        originalAmount = oldAmount;
        console.log("Editing mode: old amount =", oldAmount, "Adjusted base balance =", currentBalance);
      }
    }
    
    console.log("Balance check - New expense amount:", newAmount, "Current available balance (before tx):", currentBalance);
    
    // Expense condition: if spending more than available balance when balance is non-negative
    // Traditional overspending alert: expense magnitude > currentBalance AND currentBalance >= 0
    var expenseMagnitude = Math.abs(newAmount);
    if (currentBalance >= 0 && expenseMagnitude > currentBalance) {
      var warningMsg = "⚠️ Warning: This expense of " + formatCurrency(newAmount) + 
                       " exceeds your current net balance of " + formatCurrency(currentBalance) + 
                       ".\n\nDo you still want to add this transaction? (Your balance will become negative.)";
      console.log("Balance exceeds warning triggered.");
      // Ask user confirmation
      var userConfirmed = confirm(warningMsg);
      if (!userConfirmed) {
        console.log("User cancelled the overspending transaction.");
        return false;
      } else {
        console.log("User allowed overspending.");
        return true;
      }
    }
    
    // If balance is already negative, allow without alert (or you can add optional alert, but not needed)
    return true;
  }

  // ============================================
  // CATEGORY MANAGEMENT FUNCTIONS
  // ============================================
  function getCategoryIcon(cat) {
    return categoryIcons[cat] || '📌';
  }

  function refreshCategoryDropdown() {
    categorySelect.innerHTML = '';
    for (var i = 0; i < allCategories.length; i++) {
      var cat = allCategories[i];
      var option = document.createElement('option');
      var icon = getCategoryIcon(cat);
      option.value = cat;
      option.textContent = icon + ' ' + cat;
      categorySelect.appendChild(option);
    }
  }

  function refreshCategoryList() {
    categoryListDiv.innerHTML = '';
    for (var i = 0; i < allCategories.length; i++) {
      var cat = allCategories[i];
      var catTag = document.createElement('div');
      catTag.className = 'category-tag';
      var icon = getCategoryIcon(cat);
      catTag.innerHTML = icon + ' ' + cat;
      var isDefault = defaultCategories.indexOf(cat) !== -1;
      if (!isDefault) {
        var removeBtn = document.createElement('button');
        removeBtn.className = 'remove-cat';
        removeBtn.textContent = '✕';
        removeBtn.setAttribute('data-category', cat);
        removeBtn.onclick = (function(categoryName) {
          return function() { removeCategory(categoryName); };
        })(cat);
        catTag.appendChild(removeBtn);
      } else {
        catTag.classList.add('disabled');
        var lockIcon = document.createElement('span');
        lockIcon.textContent = ' 🔒';
        lockIcon.style.fontSize = '0.8rem';
        catTag.appendChild(lockIcon);
      }
      categoryListDiv.appendChild(catTag);
    }
  }

  function addNewCategory() {
    var newCat = newCategoryInput.value.trim();
    if (newCat === "") {
      alert("Please enter a category name");
      return;
    }
    for (var i = 0; i < allCategories.length; i++) {
      if (allCategories[i].toLowerCase() === newCat.toLowerCase()) {
        alert("Category already exists!");
        return;
      }
    }
    allCategories.push(newCat);
    categoryIcons[newCat] = '📁';
    saveCategoriesToStorage();
    refreshCategoryDropdown();
    refreshCategoryList();
    newCategoryInput.value = "";
    alert("Category '" + newCat + "' added successfully!");
  }

  function removeCategory(categoryName) {
    if (defaultCategories.indexOf(categoryName) !== -1) {
      alert("Cannot delete default category: " + categoryName);
      return;
    }
    var rows = document.querySelectorAll('#list .transaction-item');
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].getAttribute('data-category') === categoryName) {
        alert("Cannot delete category '" + categoryName + "' because it is used in existing transactions.");
        return;
      }
    }
    var newCategories = [];
    for (var i = 0; i < allCategories.length; i++) {
      if (allCategories[i] !== categoryName) newCategories.push(allCategories[i]);
    }
    allCategories = newCategories;
    delete categoryIcons[categoryName];
    saveCategoriesToStorage();
    refreshCategoryDropdown();
    refreshCategoryList();
    if (categorySelect.value === categoryName) categorySelect.value = allCategories[0];
    alert("Category '" + categoryName + "' deleted successfully!");
  }

  function saveCategoriesToStorage() {
    localStorage.setItem('finwise_categories', JSON.stringify(allCategories));
    localStorage.setItem('finwise_category_icons', JSON.stringify(categoryIcons));
  }

  function loadCategoriesFromStorage() {
    var storedCategories = localStorage.getItem('finwise_categories');
    var storedIcons = localStorage.getItem('finwise_category_icons');
    if (storedCategories) {
      try {
        var loadedCats = JSON.parse(storedCategories);
        for (var i = 0; i < defaultCategories.length; i++) {
          var exists = false;
          for (var j = 0; j < loadedCats.length; j++) {
            if (loadedCats[j] === defaultCategories[i]) { exists = true; break; }
          }
          if (!exists) loadedCats.unshift(defaultCategories[i]);
        }
        allCategories = loadedCats;
      } catch(e) { console.log("Error parsing categories", e); }
    }
    if (storedIcons) {
      try {
        var loadedIcons = JSON.parse(storedIcons);
        for (var key in loadedIcons) categoryIcons[key] = loadedIcons[key];
      } catch(e) {}
    }
  }

  // ============================================
  // CREATE TRANSACTION ROW (with formatCurrency fix)
  // ============================================
  function createTransactionRow(desc, amtNum, category) {
    var rowDiv = document.createElement('div');
    rowDiv.className = 'transaction-item';
    
    var leftDiv = document.createElement('div');
    leftDiv.className = 'tx-left';
    
    var categorySpan = document.createElement('span');
    categorySpan.className = 'category-badge';
    var icon = getCategoryIcon(category);
    categorySpan.textContent = icon + ' ' + category;
    
    var descSpan = document.createElement('span');
    descSpan.className = 'tx-desc';
    descSpan.textContent = desc;
    
    leftDiv.appendChild(categorySpan);
    leftDiv.appendChild(descSpan);
    
    var amountSpan = document.createElement('span');
    amountSpan.className = 'tx-amount';
    if (amtNum >= 0) amountSpan.classList.add('positive');
    else amountSpan.classList.add('negative');
    amountSpan.textContent = formatCurrency(amtNum);
    
    var actionDiv = document.createElement('div');
    actionDiv.className = 'action-btns';
    
    var editBtn = document.createElement('button');
    editBtn.textContent = '✏️ Edit';
    editBtn.className = 'edit-btn';
    var deleteBtn = document.createElement('button');
    deleteBtn.textContent = '🗑 Delete';
    deleteBtn.className = 'delete-btn';
    
    actionDiv.appendChild(editBtn);
    actionDiv.appendChild(deleteBtn);
    
    rowDiv.appendChild(leftDiv);
    rowDiv.appendChild(amountSpan);
    rowDiv.appendChild(actionDiv);
    
    rowDiv.setAttribute('data-amount', amtNum);
    rowDiv.setAttribute('data-desc', desc);
    rowDiv.setAttribute('data-category', category);
    
    editBtn.onclick = function(e) {
      e.stopPropagation();
      startEditing(rowDiv);
    };
    
    deleteBtn.onclick = function(e) {
      e.stopPropagation();
      rowDiv.remove();
      saveToLocalStorage();
      updateTotal();
      applyCurrentFilter();
    };
    
    return rowDiv;
  }

  function startEditing(rowElement) {
    var desc = rowElement.getAttribute('data-desc');
    var amount = rowElement.getAttribute('data-amount');
    var category = rowElement.getAttribute('data-category');
    descriptionInput.value = desc;
    amountInput.value = amount;
    categorySelect.value = category;
    editingItemDom = rowElement;
    rowElement.style.opacity = '0.7';
    setTimeout(function() {
      if (editingItemDom === rowElement) rowElement.style.opacity = '';
    }, 800);
  }

  // ============================================
  // ADD / UPDATE WITH BALANCE ALERT INTEGRATION
  // ============================================
  function addOrUpdateTransaction() {
    var desc = descriptionInput.value.trim();
    var amountRaw = amountInput.value.trim();
    var category = categorySelect.value;
    
    if (desc === "") {
      alert("Please enter a description");
      return;
    }
    if (amountRaw === "") {
      alert("Please enter an amount");
      return;
    }
    var amountNum = Number(amountRaw);
    if (isNaN(amountNum)) {
      alert("Amount must be a valid number");
      return;
    }
    
    // --- NEW BALANCE VALIDATION (with alert for overspending) ---
    var isValid = validateBalanceAndWarn(amountNum, editingItemDom);
    if (!isValid) {
      console.log("Transaction blocked due to balance alert.");
      return; // Stop the transaction
    }
    
    // Proceed with add or update
    if (editingItemDom !== null) {
      // Update existing transaction
      editingItemDom.setAttribute('data-amount', amountNum);
      editingItemDom.setAttribute('data-desc', desc);
      editingItemDom.setAttribute('data-category', category);
      var leftDiv = editingItemDom.querySelector('.tx-left');
      var categoryBadge = leftDiv.querySelector('.category-badge');
      var icon = getCategoryIcon(category);
      categoryBadge.textContent = icon + ' ' + category;
      var descSpan = leftDiv.querySelector('.tx-desc');
      descSpan.textContent = desc;
      var amountSpan = editingItemDom.querySelector('.tx-amount');
      amountSpan.textContent = formatCurrency(amountNum);
      amountSpan.classList.remove('positive', 'negative');
      if (amountNum >= 0) amountSpan.classList.add('positive');
      else amountSpan.classList.add('negative');
      editingItemDom = null;
    } else {
      // Add new transaction
      var newRow = createTransactionRow(desc, amountNum, category);
      listContainer.appendChild(newRow);
    }
    
    // Clear form & save
    descriptionInput.value = "";
    amountInput.value = "";
    categorySelect.value = allCategories[0];
    saveToLocalStorage();
    updateTotal();
    applyCurrentFilter();
    console.log("Transaction saved successfully with balance validation.");
  }

  // ============================================
  // UTILITIES
  // ============================================
  function updateTotal() {
    var totalVal = computeCurrentTotal();
    totalSpan.textContent = 'Rs ' + totalVal.toFixed(2);
  }

  function applyCurrentFilter() {
    var rows = document.querySelectorAll('#list .transaction-item');
    for (var i = 0; i < rows.length; i++) {
      var amountVal = parseFloat(rows[i].getAttribute('data-amount'));
      if (activeFilter === 'all') rows[i].style.display = 'flex';
      else if (activeFilter === 'income') rows[i].style.display = amountVal > 0 ? 'flex' : 'none';
      else if (activeFilter === 'expense') rows[i].style.display = amountVal < 0 ? 'flex' : 'none';
    }
  }

  function setFilter(type) {
    activeFilter = type;
    var filterBtns = document.querySelectorAll('.filter-btn');
    for (var i = 0; i < filterBtns.length; i++) {
      var btnType = filterBtns[i].getAttribute('data-filter');
      if (btnType === type) filterBtns[i].classList.add('active');
      else filterBtns[i].classList.remove('active');
    }
    applyCurrentFilter();
  }

  function handleClearAll() {
    if (confirm("⚠️ Delete ALL transactions? This action cannot be undone.")) {
      listContainer.innerHTML = '';
      editingItemDom = null;
      saveToLocalStorage();
      updateTotal();
      setFilter(activeFilter);
    }
  }

  function saveToLocalStorage() {
    var rows = document.querySelectorAll('#list .transaction-item');
    var transactions = [];
    for (var i = 0; i < rows.length; i++) {
      transactions.push({
        desc: rows[i].getAttribute('data-desc'),
        amount: parseFloat(rows[i].getAttribute('data-amount')),
        category: rows[i].getAttribute('data-category')
      });
    }
    localStorage.setItem('finwise_data', JSON.stringify(transactions));
  }

  function loadFromStorage() {
    var stored = localStorage.getItem('finwise_data');
    if (stored) {
      try {
        var transactions = JSON.parse(stored);
        for (var i = 0; i < transactions.length; i++) {
          var tx = transactions[i];
          if (tx.desc && typeof tx.amount === 'number' && tx.category) {
            var newRow = createTransactionRow(tx.desc, tx.amount, tx.category);
            listContainer.appendChild(newRow);
          }
        }
      } catch(e) { console.log("Error loading transactions", e); }
    }
    updateTotal();
    setFilter('all');
  }

  // ============================================
  // THEME FUNCTIONS
  // ============================================
  function initTheme() {
    var savedTheme = localStorage.getItem('finwise_theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('dark');
      themeToggle.innerHTML = '☀️ Light mode';
    } else {
      document.body.classList.remove('dark');
      themeToggle.innerHTML = '🌙 Dark mode';
    }
  }

  function toggleTheme() {
    document.body.classList.toggle('dark');
    var isDark = document.body.classList.contains('dark');
    localStorage.setItem('finwise_theme', isDark ? 'dark' : 'light');
    themeToggle.innerHTML = isDark ? '☀️ Light mode' : '🌙 Dark mode';
    updateTotal();
  }

  function attachGlobalEvents() {
    addBtn.onclick = function() { addOrUpdateTransaction(); };
    clearAllBtn.onclick = function() { handleClearAll(); };
    themeToggle.onclick = function() { toggleTheme(); };
    addCategoryBtn.onclick = function() { addNewCategory(); };
    newCategoryInput.onkeypress = function(e) { if (e.key === 'Enter') addNewCategory(); };
    var filterBtns = document.querySelectorAll('.filter-btn');
    for (var i = 0; i < filterBtns.length; i++) {
      filterBtns[i].onclick = function() {
        var filterType = this.getAttribute('data-filter');
        if (filterType === 'all') setFilter('all');
        else if (filterType === 'income') setFilter('income');
        else if (filterType === 'expense') setFilter('expense');
      };
    }
  }

  // ============================================
  // INITIALIZATION
  // ============================================
  window.onload = function() {
    console.log("Initializing app with balance alert feature");
    loadCategoriesFromStorage();
    refreshCategoryDropdown();
    refreshCategoryList();
    loadFromStorage();
    attachGlobalEvents();
    initTheme();
    console.log("Application ready - Overspending alert active");
  };
})