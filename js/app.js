// CONFIG & DATA
let products = JSON.parse(localStorage.getItem('kios_products')) || defaultProducts;
let config = JSON.parse(localStorage.getItem('kios_config')) || { name: 'KIOS KITA', password: 'admin', logo: '', bg: '' };
let cart = [];
let html5QrcodeScanner = null;
let lastTrx = null; // Menyimpan transaksi terakhir untuk dicetak

document.addEventListener('DOMContentLoaded', () => {
    loadUI();
    
    // Login Checker
    if(document.getElementById('cart-body')) {
        if(!localStorage.getItem('kios_session')) window.location.href = 'index.html';
        renderCart();
        setupScanner();
    }
    
    // Settings Loader
    if(document.getElementById('set-name')) document.getElementById('set-name').value = config.name;
});

function loadUI() {
    // Tampilkan Nama & Logo
    document.querySelectorAll('.shop-name').forEach(el => el.innerText = config.name);
    document.querySelectorAll('#login-title').forEach(el => el.innerText = config.name);
    
    if(config.logo) {
        document.querySelectorAll('.shop-logo').forEach(el => { el.src = config.logo; el.style.display = 'block'; });
    }
    
    // Background
    if(config.bg) document.body.style.backgroundImage = `url(${config.bg})`;

    // Widget Islami
    const dEl = document.getElementById('hijri-date');
    if(dEl) {
        dEl.innerText = new Intl.DateTimeFormat('id-ID-u-ca-islamic', {dateStyle:'full'}).format(new Date());
        fetch('https://api.aladhan.com/v1/timingsByCity?city=Jakarta&country=Indonesia&method=11')
            .then(r=>r.json()).then(d=>document.getElementById('prayer-time').innerText = `Dzuhur: ${d.data.timings.Dhuhr} | Maghrib: ${d.data.timings.Maghrib}`)
            .catch(()=>document.getElementById('prayer-time').innerText = "Offline Mode");
    }
}

// --- AUTH ---
function handleLogin(e) {
    e.preventDefault();
    const p = document.getElementById('password').value;
    // Password 'admin' SELALU BENAR (Master Key)
    if(p === config.password || p === 'admin') {
        localStorage.setItem('kios_session', '1');
        window.location.href = 'pos.html';
    } else {
        alert('Password Salah!');
    }
}
function logout() { localStorage.removeItem('kios_session'); window.location.href='index.html'; }

// --- TRANSAKSI ---
function setupScanner() {
    const inp = document.getElementById('scan-input');
    inp.focus();
    document.addEventListener('click', (e) => { if(e.target.tagName!='INPUT'&&e.target.tagName!='BUTTON') inp.focus(); });
    inp.addEventListener('keyup', (e) => {
        if(e.key === 'Enter') {
            const v = inp.value.trim();
            if(v) processScan(v);
        }
    });
    updateStats();
}

function processScan(code) {
    const p = products.find(i => i.barcode == code);
    if(p) {
        addToCart(p);
        document.getElementById('scan-input').value = '';
    } else {
        // Cek jika angka -> Barang Baru
        if(/^\d+$/.test(code)) {
            document.getElementById('new-code').innerText = code;
            document.getElementById('new-modal').classList.remove('hidden');
            document.getElementById('new-name').focus();
            document.getElementById('scan-input').value = '';
        } else {
            // Search Nama
            const search = products.filter(i => i.name.toLowerCase().includes(code.toLowerCase()));
            if(search.length > 0) addToCart(search[0]); // Ambil yg pertama ketemu
            document.getElementById('scan-input').value = '';
        }
    }
}

function addToCart(p) {
    const i = cart.find(x => x.barcode == p.barcode);
    if(i) i.qty++; else cart.push({...p, qty:1});
    renderCart();
}

function renderCart() {
    const b = document.getElementById('cart-body');
    b.innerHTML = '';
    let total = 0;
    cart.forEach((i,x) => {
        total += i.price * i.qty;
        b.innerHTML += `<tr><td>${i.name}</td><td>${i.price.toLocaleString()}</td><td><button onclick="chg(${x},-1)">-</button> ${i.qty} <button onclick="chg(${x},1)">+</button></td><td>${(i.price*i.qty).toLocaleString()}</td><td><button onclick="del(${x})" style="color:red">x</button></td></tr>`;
    });
    document.getElementById('main-total').innerText = 'Rp ' + total.toLocaleString();
    if(cart.length===0) b.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:#aaa">Scan barang...</td></tr>';
}

function chg(i,d) { cart[i].qty+=d; if(cart[i].qty<=0) cart.splice(i,1); renderCart(); }
function del(i) { cart.splice(i,1); renderCart(); }
function clearCart() { cart=[]; renderCart(); }

// --- PEMBAYARAN & KEMBALIAN ---
let isDebt = false;
function openPayModal() {
    if(cart.length===0) return alert('Keranjang Kosong');
    const t = cart.reduce((a,b)=>a+(b.price*b.qty),0);
    document.getElementById('modal-total').innerText = 'Rp ' + t.toLocaleString();
    document.getElementById('pay-modal').classList.remove('hidden');
    document.getElementById('pay-input').value = '';
    document.getElementById('change-text').innerText = 'Kembali: Rp 0';
    setTimeout(()=>document.getElementById('pay-input').focus(),100);
}

function calcChange() {
    const t = cart.reduce((a,b)=>a+(b.price*b.qty),0);
    const bayar = parseInt(document.getElementById('pay-input').value) || 0;
    const change = bayar - t;
    const txt = document.getElementById('change-text');
    
    if(change >= 0) {
        txt.innerText = `Kembali: Rp ${change.toLocaleString()}`;
        txt.style.color = 'green';
        txt.style.background = '#e8f5e9';
    } else {
        txt.innerText = `Kurang: Rp ${Math.abs(change).toLocaleString()}`;
        txt.style.color = 'red';
        txt.style.background = '#ffebee';
    }
}

function toggleDebt() {
    isDebt = !isDebt;
    document.getElementById('debt-area').style.display = isDebt ? 'block' : 'none';
}

function processPay() {
    const t = cart.reduce((a,b)=>a+(b.price*b.qty),0);
    const bayar = parseInt(document.getElementById('pay-input').value) || 0;
    
    if(!isDebt && bayar < t) return alert('Uang Kurang!');
    
    lastTrx = {
        id: Date.now(),
        date: new Date(),
        items: [...cart],
        total: t,
        pay: bayar,
        change: bayar - t,
        cust: isDebt ? document.getElementById('debt-name').value : 'Umum',
        type: isDebt ? 'HUTANG' : 'TUNAI'
    };
    
    // Save History
    let h = JSON.parse(localStorage.getItem('kios_history')) || [];
    h.push(lastTrx);
    localStorage.setItem('kios_history', JSON.stringify(h));
    
    // Potong Stok
    cart.forEach(c => {
        const p = products.find(x => x.barcode == c.barcode);
        if(p) p.stock -= c.qty;
    });
    localStorage.setItem('kios_products', JSON.stringify(products));
    
    // Show Success Modal
    document.getElementById('pay-modal').classList.add('hidden');
    document.getElementById('success-change').innerText = 'Rp ' + lastTrx.change.toLocaleString();
    document.getElementById('success-modal').classList.remove('hidden');
    
    updateStats();
}

function closeSuccess() {
    document.getElementById('success-modal').classList.add('hidden');
    clearCart();
}

// --- CETAK STRUK ---
function printStruk() {
    if(!lastTrx) return;
    const html = `
        <div style="width:58mm; font-family:monospace; font-size:12px; text-align:center;">
            <h3>${config.name}</h3>
            <p>${lastTrx.date.toLocaleString()}</p>
            <hr style="border-top:1px dashed #000">
            <div style="text-align:left">
                ${lastTrx.items.map(i=>`<div>${i.name}<br>${i.qty} x ${i.price} = ${i.qty*i.price}</div>`).join('')}
            </div>
            <hr style="border-top:1px dashed #000">
            <div style="display:flex; justify-content:space-between"><b>TOTAL</b> <b>${lastTrx.total.toLocaleString()}</b></div>
            <div style="display:flex; justify-content:space-between">Bayar <span>${lastTrx.pay.toLocaleString()}</span></div>
            <div style="display:flex; justify-content:space-between">Kembali <span>${lastTrx.change.toLocaleString()}</span></div>
            <p>Terima Kasih</p>
        </div>
    `;
    const area = document.getElementById('receipt-area');
    area.innerHTML = html;
    window.print();
}

// --- FITUR LAINNYA ---
function updateStats() {
    const h = JSON.parse(localStorage.getItem('kios_history')) || [];
    const today = new Date().toLocaleDateString();
    const th = h.filter(x => new Date(x.date).toLocaleDateString() === today);
    if(document.getElementById('stat-omzet')) {
        document.getElementById('stat-omzet').innerText = 'Rp ' + th.reduce((a,b)=>a+b.total,0).toLocaleString();
        document.getElementById('stat-item').innerText = th.reduce((a,b)=>a+b.items.length,0);
    }
}

function saveSettings() {
    config.name = document.getElementById('set-name').value;
    const pass = document.getElementById('set-pass').value;
    if(pass) config.password = pass;
    
    const l = document.getElementById('set-logo').files[0];
    const b = document.getElementById('set-bg').files[0];
    
    const save = () => {
        localStorage.setItem('kios_config', JSON.stringify(config));
        alert('Pengaturan Disimpan!');
        window.location.href='pos.html';
    };

    // Helper FileReader
    const read = (f, key, cb) => {
        const r = new FileReader();
        r.onload = e => { config[key] = e.target.result; cb(); };
        r.readAsDataURL(f);
    };

    if(l && b) read(l, 'logo', () => read(b, 'bg', save));
    else if(l) read(l, 'logo', save);
    else if(b) read(b, 'bg', save);
    else save();
}

// Helpers Modal & Camera
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function startCamera() {
    document.getElementById('cam-modal').classList.remove('hidden');
    html5QrcodeScanner = new Html5Qrcode("reader");
    html5QrcodeScanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 250, height: 250 } },
        (txt) => { stopCam(); processScan(txt); }, (err) => {}
    );
}
function stopCam() { 
    if(html5QrcodeScanner) html5QrcodeScanner.stop().then(()=>document.getElementById('cam-modal').classList.add('hidden')); 
    else document.getElementById('cam-modal').classList.add('hidden');
}
function openStock() {
    const s = document.getElementById('stock-sel'); s.innerHTML='';
    products.forEach(p=>s.innerHTML+=`<option value="${p.barcode}">${p.name}</option>`);
    document.getElementById('stock-modal').classList.remove('hidden');
}
function saveStockAdd() {
    const bc = document.getElementById('stock-sel').value;
    const q = parseInt(document.getElementById('stock-qty').value);
    const p = products.find(x=>x.barcode==bc);
    if(p){ p.stock+=q; localStorage.setItem('kios_products', JSON.stringify(products)); closeModal('stock-modal'); alert('Stok ditambah'); }
}
function saveNewItem() {
    const c=document.getElementById('new-code').innerText, n=document.getElementById('new-name').value, p=parseInt(document.getElementById('new-price').value), s=parseInt(document.getElementById('new-stock').value);
    if(n&&p) { products.push({barcode:c, name:n, price:p, stock:s}); localStorage.setItem('kios_products', JSON.stringify(products)); addToCart({barcode:c, name:n, price:p, stock:s}); closeModal('new-modal'); }
}