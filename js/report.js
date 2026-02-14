<!DOCTYPE html>
<html lang="id">
<head>
    <title>Laporan</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <div class="pos-header">
        <h1>📊 Laporan</h1>
        <a href="pos.html" class="btn-nav">X</a>
    </div>

    <div class="pos-container" style="margin-top:20px;">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:20px;">
            
            <div class="glass-card">
                <h3 style="color:var(--secondary); border-bottom:1px solid #eee; padding-bottom:10px;">
                    <i class="fas fa-shopping-basket"></i> Stok Menipis (Wajib Beli)
                </h3>
                <table class="table-cart">
                    <thead><tr><th>Barang</th><th>Sisa</th></tr></thead>
                    <tbody id="todo-body"></tbody>
                </table>
            </div>

            <div class="glass-card">
                <h3 style="color:var(--gold); border-bottom:1px solid #eee; padding-bottom:10px;">
                    <i class="fas fa-book"></i> Daftar Hutang
                </h3>
                <table class="table-cart">
                    <thead><tr><th>Tanggal</th><th>Nama</th><th>Total</th></tr></thead>
                    <tbody id="debt-body"></tbody>
                </table>
            </div>

        </div>
    </div>

    <script src="js/data.js"></script>
    <script src="js/app.js"></script>
    <script>
        // Render Report Khusus
        const history = JSON.parse(localStorage.getItem('kios_history')) || [];
        const products = JSON.parse(localStorage.getItem('kios_products')) || defaultProducts;

        // 1. Stok Menipis (<5)
        const low = products.filter(p => p.stock <= 5);
        document.getElementById('todo-body').innerHTML = low.map(p => 
            `<tr><td>${p.name}</td><td style="color:red; font-weight:bold;">${p.stock}</td></tr>`
        ).join('') || '<tr><td colspan="2">Stok Aman</td></tr>';

        // 2. Hutang
        const debts = history.filter(t => t.type === 'HUTANG');
        document.getElementById('debt-body').innerHTML = debts.map(d => 
            `<tr>
                <td>${new Date(d.date).toLocaleDateString()}</td>
                <td>${d.customer}</td>
                <td style="color:orange">Rp ${Math.abs(d.kembali).toLocaleString()}</td>
            </tr>`
        ).join('') || '<tr><td colspan="3">Tidak ada hutang</td></tr>';
    </script>
</body>
</html>