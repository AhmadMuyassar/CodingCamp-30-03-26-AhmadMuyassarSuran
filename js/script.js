// Muat data dari Local Storage
let transactions = JSON.parse(localStorage.getItem('expenses')) || [];
let chart = null;

const form = document.getElementById('expense-form');
const themeBtn = document.getElementById('theme-toggle');
const sortSelect = document.getElementById('sort-options');

// Format Rupiah dengan pemisah titik ribuan
function formatRupiah(angka) {
    return 'Rp' + Math.round(angka).toLocaleString('id-ID');
}

// Toggle Tema Gelap/Terang
themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    themeBtn.textContent = document.body.classList.contains('dark-mode') ? '☀️ Mode' : '🌙 Mode';
});

// Tambah Transaksi
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const newItem = {
        id: Date.now(),
        name: document.getElementById('item-name').value,
        amount: parseFloat(document.getElementById('amount').value),
        category: document.getElementById('category').value
    };
    transactions.push(newItem);
    updateApp();
    form.reset();
});

function updateApp() {
    localStorage.setItem('expenses', JSON.stringify(transactions));

    let sortedData = [...transactions];
    if (sortSelect.value === 'amount') sortedData.sort((a, b) => b.amount - a.amount);
    if (sortSelect.value === 'category') sortedData.sort((a, b) => a.category.localeCompare(b.category));
    if (sortSelect.value === 'date') sortedData.reverse();

    renderList(sortedData);
    renderChart(sortedData);
    renderMonthlySummary();
}

function renderList(data) {
    const list = document.getElementById('transaction-list');
    const totalEl = document.getElementById('total-balance');
    list.innerHTML = '';

    const labelMap = { Food: 'Makanan', Transport: 'Transportasi', Fun: 'Hiburan' };
    let total = 0;
    data.forEach(item => {
        total += item.amount;
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `
            <span>${item.name} <em class="kategori-label">(${labelMap[item.category] || item.category})</em></span>
            <span>${formatRupiah(item.amount)} <button onclick="hapus(${item.id})">x</button></span>
        `;
        list.appendChild(div);
    });
    totalEl.innerText = formatRupiah(total);
}

// Grafik Pie dengan persentase
function renderChart(data) {
    const ctx = document.getElementById('expense-chart').getContext('2d');
    const categories = { Food: 0, Transport: 0, Fun: 0 };
    const labelMap = { Food: 'Makanan', Transport: 'Transportasi', Fun: 'Hiburan' };
    data.forEach(item => { categories[item.category] += item.amount; });

    const total = Object.values(categories).reduce((a, b) => a + b, 0);

    if (chart) chart.destroy();
    chart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(categories).map(k => labelMap[k]),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: ['#006400', '#d4af37', '#2ecc71'],
                borderColor: ['#ffffff', '#ffffff', '#ffffff'],
                borderWidth: 2
            }]
        },
        options: {
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const nilai = context.parsed;
                            const persen = total > 0 ? ((nilai / total) * 100).toFixed(1) : 0;
                            return ` ${context.label}: ${formatRupiah(nilai)} (${persen}%)`;
                        }
                    }
                },
                datalabels: {
                    display: false
                },
                legend: {
                    position: 'bottom',
                    labels: { padding: 16, font: { size: 12 } }
                }
            }
        },
        plugins: [{
            id: 'persentaseLabel',
            afterDatasetsDraw(chart) {
                const { ctx, data } = chart;
                const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                chart.getDatasetMeta(0).data.forEach((arc, i) => {
                    const nilai = data.datasets[0].data[i];
                    if (nilai === 0 || total === 0) return;
                    const persen = ((nilai / total) * 100).toFixed(1) + '%';
                    const { x, y } = arc.getCenterPoint();
                    ctx.save();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 12px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(persen, x, y);
                    ctx.restore();
                });
            }
        }]
    });
}

function hapus(id) {
    transactions = transactions.filter(t => t.id !== id);
    updateApp();
}

// Ringkasan Bulanan
function renderMonthlySummary() {
    const container = document.getElementById('monthly-summary');
    if (!container) return;

    const labelMap = { Food: 'Makanan', Transport: 'Transportasi', Fun: 'Hiburan' };
    const bulanMap = {
        0:'Januari',1:'Februari',2:'Maret',3:'April',4:'Mei',5:'Juni',
        6:'Juli',7:'Agustus',8:'September',9:'Oktober',10:'November',11:'Desember'
    };

    // Kelompokkan transaksi per bulan-tahun
    const ringkasan = {};
    transactions.forEach(item => {
        const tgl = new Date(item.id); // id = Date.now()
        const kunci = `${tgl.getFullYear()}-${tgl.getMonth()}`;
        if (!ringkasan[kunci]) {
            ringkasan[kunci] = {
                label: `${bulanMap[tgl.getMonth()]} ${tgl.getFullYear()}`,
                total: 0,
                kategori: { Food: 0, Transport: 0, Fun: 0 }
            };
        }
        ringkasan[kunci].total += item.amount;
        ringkasan[kunci].kategori[item.category] += item.amount;
    });

    const kunciUrut = Object.keys(ringkasan).sort().reverse();

    if (kunciUrut.length === 0) {
        container.innerHTML = '<p class="kosong-info">Belum ada data transaksi.</p>';
        return;
    }

    container.innerHTML = kunciUrut.map(k => {
        const b = ringkasan[k];
        const detailKat = Object.entries(b.kategori)
            .filter(([, v]) => v > 0)
            .map(([kat, v]) => `<span class="kat-badge">${labelMap[kat]}: ${formatRupiah(v)}</span>`)
            .join('');
        return `
            <div class="monthly-item">
                <div class="monthly-header">
                    <strong>${b.label}</strong>
                    <span class="monthly-total">${formatRupiah(b.total)}</span>
                </div>
                <div class="monthly-detail">${detailKat}</div>
            </div>
        `;
    }).join('');
}

sortSelect.addEventListener('change', updateApp);
updateApp();
