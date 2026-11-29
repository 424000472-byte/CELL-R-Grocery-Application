document.addEventListener('DOMContentLoaded', function () {
    const posRoot = document.getElementById('posTerminal');
    if (!posRoot) return;

    const checkoutUrl = posRoot.dataset.checkoutUrl;
    const cart = {};
    let paymentMethod = 'Cash';
    let isNewCustomer = false;

    const searchInput = document.getElementById('posSearch');
    const categorySelect = document.getElementById('posCategory');
    const productItems = document.querySelectorAll('.product-item');
    const cartContainer = document.getElementById('cartContainer');
    const cartCountLabel = document.getElementById('cartCountLabel');
    const discountInput = document.getElementById('discountInput');
    const tenderedInput = document.getElementById('tenderedInput');
    const errorAlert = document.getElementById('posErrorAlert');

    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    function filterProducts() {
        const term = searchInput.value.trim().toLowerCase();
        const cat = categorySelect.value;
        productItems.forEach(item => {
            const name = item.dataset.name;
            const barcode = item.dataset.barcode;
            const itemCat = item.dataset.category;
            const matchesTerm = !term || name.includes(term) || barcode.includes(term);
            const matchesCat = !cat || itemCat === cat;
            item.style.display = (matchesTerm && matchesCat) ? '' : 'none';
        });
    }

    searchInput.addEventListener('input', filterProducts);
    categorySelect.addEventListener('change', filterProducts);

    searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const term = searchInput.value.trim().toLowerCase();
            if (!term) return;
            for (const item of productItems) {
                if (item.dataset.barcode === term) {
                    addItemToCart(item);
                    searchInput.value = '';
                    filterProducts();
                    return;
                }
            }
        }
    });

    function addItemToCart(el) {
        const id = el.dataset.id;
        const title = el.dataset.title;
        const price = parseFloat(el.dataset.price);
        const stock = parseInt(el.dataset.stock, 10);

        if (cart[id]) {
            if (cart[id].quantity < stock) {
                cart[id].quantity += 1;
            }
        } else {
            cart[id] = { id: id, name: title, price: price, stock: stock, quantity: 1 };
        }
        renderCart();
    }

    productItems.forEach(item => {
        item.addEventListener('click', () => addItemToCart(item));
    });

    function renderCart() {
        const keys = Object.keys(cart);
        let totalUnits = 0;
        let subtotal = 0;

        if (keys.length === 0) {
            cartContainer.innerHTML = '<div class="text-center text-muted py-4 small">Cart is empty. Click a product on the left to start.</div>';
            cartCountLabel.textContent = '0 items';
        } else {
            let html = '';
            keys.forEach(id => {
                const item = cart[id];
                const lineTotal = item.price * item.quantity;
                totalUnits += item.quantity;
                subtotal += lineTotal;
                html += `
                    <div class="cart-row">
                        <div class="flex-grow-1">
                            <div class="fw-bold small">${item.name}</div>
                            <div class="text-muted cart-item-unit-price">₱${item.price.toFixed(2)} each</div>
                        </div>
                        <div class="d-flex align-items-center gap-1">
                            <button type="button" class="qty-btn" data-action="dec" data-id="${id}">-</button>
                            <span class="fw-bold small px-1">${item.quantity}</span>
                            <button type="button" class="qty-btn" data-action="inc" data-id="${id}">+</button>
                        </div>
                        <div class="fw-bold small text-end cart-item-total">₱${lineTotal.toFixed(2)}</div>
                    </div>
                `;
            });
            cartContainer.innerHTML = html;
            cartCountLabel.textContent = totalUnits + (totalUnits === 1 ? ' item' : ' items');
        }

        updateTotals(subtotal);
    }

    cartContainer.addEventListener('click', function (e) {
        const btn = e.target.closest('.qty-btn');
        if (!btn) return;
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        if (!cart[id]) return;

        if (action === 'inc' && cart[id].quantity < cart[id].stock) {
            cart[id].quantity += 1;
        } else if (action === 'dec') {
            cart[id].quantity -= 1;
            if (cart[id].quantity <= 0) delete cart[id];
        }
        renderCart();
    });

    function getCurrentTotals() {
        let subtotal = 0;
        Object.values(cart).forEach(item => {
            subtotal += item.price * item.quantity;
        });
        const discount = Math.max(0, parseFloat(discountInput.value) || 0);
        const total = Math.max(0, subtotal - discount);
        const tendered = Math.max(0, parseFloat(tenderedInput.value) || 0);
        const change = Math.max(0, tendered - total);
        return { subtotal, discount, total, tendered, change };
    }

    function updateTotals(precomputedSubtotal) {
        const { subtotal, discount, total, change } = getCurrentTotals();
        const sub = precomputedSubtotal !== undefined ? precomputedSubtotal : subtotal;
        document.getElementById('subtotalDisplay').textContent = '₱' + sub.toFixed(2);
        document.getElementById('discountDisplay').textContent = '- ₱' + discount.toFixed(2);
        document.getElementById('totalDisplay').textContent = '₱' + total.toFixed(2);
        document.getElementById('changeDisplay').textContent = '₱' + change.toFixed(2);
    }

    discountInput.addEventListener('input', () => updateTotals());
    tenderedInput.addEventListener('input', () => updateTotals());

    document.getElementById('clearCartBtn').addEventListener('click', () => {
        Object.keys(cart).forEach(k => delete cart[k]);
        discountInput.value = '0';
        tenderedInput.value = '';
        errorAlert.classList.add('d-none');
        renderCart();
    });

    document.querySelectorAll('.pay-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.pay-toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            paymentMethod = btn.dataset.method;

            const isUtang = paymentMethod === 'Utang';
            document.getElementById('customerLabel').textContent = isUtang ? 'Customer (Required for Utang)' : 'Customer (Optional)';
            document.getElementById('tenderedGroup').style.display = isUtang ? 'none' : '';
            document.getElementById('quickCashRow').style.display = isUtang ? 'none' : '';
            document.getElementById('changeRow').style.display = isUtang ? 'none' : '';
        });
    });

    document.getElementById('toggleNewCustomerBtn').addEventListener('click', function () {
        isNewCustomer = !isNewCustomer;
        document.getElementById('newCustomerFields').classList.toggle('d-none', !isNewCustomer);
        document.getElementById('customerSelect').classList.toggle('d-none', isNewCustomer);
        this.textContent = isNewCustomer ? 'Select Existing' : '+ New Customer';
    });

    document.querySelectorAll('.quick-cash-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = btn.dataset.cash;
            if (val === 'exact') {
                tenderedInput.value = getCurrentTotals().total.toFixed(2);
            } else {
                tenderedInput.value = parseFloat(val).toFixed(2);
            }
            updateTotals();
        });
    });

    document.getElementById('checkoutBtn').addEventListener('click', async function () {
        errorAlert.classList.add('d-none');
        const items = Object.values(cart).map(i => ({ id: i.id, quantity: i.quantity }));
        if (items.length === 0) {
            errorAlert.textContent = 'Please add at least one product to the bill.';
            errorAlert.classList.remove('d-none');
            return;
        }

        const payload = {
            items: items,
            payment_method: paymentMethod,
            discount: parseFloat(discountInput.value) || 0,
            amount_tendered: parseFloat(tenderedInput.value) || 0,
            customer_id: isNewCustomer ? null : (document.getElementById('customerSelect').value || null),
            new_customer_name: isNewCustomer ? document.getElementById('newCustomerName').value.trim() : '',
            new_customer_contact: isNewCustomer ? document.getElementById('newCustomerContact').value.trim() : ''
        };

        this.disabled = true;
        try {
            const response = await fetch(checkoutUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (data.success) {
                document.getElementById('receiptSaleId').textContent = 'Transaction #' + data.sale_id;
                document.getElementById('receiptTotal').textContent = '₱' + parseFloat(data.total_amount).toFixed(2);
                document.getElementById('receiptChange').textContent = '₱' + parseFloat(data.change_given).toFixed(2);
                const modal = new bootstrap.Modal(document.getElementById('receiptModal'));
                modal.show();
            } else {
                errorAlert.textContent = data.error || 'Checkout failed.';
                errorAlert.classList.remove('d-none');
            }
        } catch (err) {
            errorAlert.textContent = 'Network error while completing checkout.';
            errorAlert.classList.remove('d-none');
        } finally {
            this.disabled = false;
        }
    });
});