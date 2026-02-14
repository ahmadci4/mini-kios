// js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Cek Apakah ada Background tersimpan di LocalStorage
    const savedBg = localStorage.getItem('kios_login_bg');
    const bgElement = document.getElementById('login-bg');
    if (savedBg) {
        bgElement.style.backgroundImage = `url(${savedBg})`;
    }

    // 2. Cek Apakah ada Logo tersimpan
    const savedLogo = localStorage.getItem('kios_logo');
    const logoElement = document.getElementById('app-logo');
    if (savedLogo) {
        logoElement.src = savedLogo;
    }

    // 3. Logika Ganti Background (Upload Image)
    const btnChangeBg = document.getElementById('btn-change-bg');
    const bgInput = document.getElementById('bg-input');

    btnChangeBg.addEventListener('click', () => {
        bgInput.click();
    });

    bgInput.addEventListener('change', function() {
        if (this.files && this.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const result = e.target.result; // Base64 image string
                
                // Terapkan background
                bgElement.style.backgroundImage = `url(${result})`;
                
                // Simpan ke LocalStorage agar permanen
                try {
                    localStorage.setItem('kios_login_bg', result);
                    alert('Background berhasil diganti dan disimpan!');
                } catch (err) {
                    alert('Gambar terlalu besar untuk disimpan di memori browser. Coba gambar yang lebih kecil.');
                }
            }
            reader.readAsDataURL(this.files[0]);
        }
    });

    // 4. Logika Login Sederhana
    const loginForm = document.getElementById('login-form');
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = document.getElementById('username').value;
        const pass = document.getElementById('password').value;

        // Simulasi Login (Bisa dikembangkan nanti)
        if(user && pass) {
            // Simpan sesi login
            localStorage.setItem('kios_session', JSON.stringify({
                user: user,
                role: 'admin',
                loginTime: new Date()
            }));

            // Redirect ke halaman kasir
            window.location.href = 'pos.html'; 
        } else {
            alert('Username dan Password harus diisi!');
        }
    });
});