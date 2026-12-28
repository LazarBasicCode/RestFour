const formEndpoint = document.getElementById('f');
const editEndpointModal = document.getElementById('editEndpointBulk');
const editEndpointCost = document.getElementById('endpointCost');
const endpointAccess = document.getElementById('endpointAccess');
const accessDropdown = document.getElementById('endpointAccessDropdown');
const endpointFeedback = document.querySelector('[data-endpoint-feedback]');
const editEndpointFeedback = document.querySelector('[data-endpoint-edit-feedback]');
const selectedCountLabel = document.querySelector('[data-endpoint-selected-count]');
const selectedRows = () =>
    [...formEndpoint.querySelectorAll('[name=paths]:checked')].map((checkbox) => checkbox.closest('tr'));

let sedangMenyimpan = false;

function sinkronTombolStatus() {
    const dipilih = selectedRows();
    formEndpoint.querySelectorAll('[data-bulk-status]').forEach((button) => {
        button.disabled =
            sedangMenyimpan ||
            !dipilih.length ||
            dipilih.every((row) => row.dataset.status === button.dataset.bulkStatus);
    });
    formEndpoint.querySelectorAll('[data-row-status-action]').forEach((button) => {
        button.disabled =
            sedangMenyimpan ||
            button.closest('tr').dataset.status === button.dataset.rowStatusAction;
    });
    const editButton = formEndpoint.querySelector('[data-edit-bulk]');
    editButton.disabled = sedangMenyimpan || !dipilih.length;
    document.querySelector('[data-edit-endpoint-submit]').disabled = sedangMenyimpan || !dipilih.length;
}

function tampilkanPesan(pesan) {
    endpointFeedback.textContent = pesan;
    endpointFeedback.hidden = false;
}

function perbaruiStatus(row, item) {
    row.dataset.status = item.status;
    row.dataset.vip = String(item.vip);
    row.dataset.cost = String(item.cost);

    const status = row.querySelector('[data-status-label]');
    status.classList.remove('badge-success', 'badge-warning', 'badge-danger');
    status.classList.add(
        item.status === 'hidup' ? 'badge-success' : item.status === 'maintenance' ? 'badge-warning' : 'badge-danger',
    );
    status.textContent = item.status + (row.dataset.rusak === 'true' ? ' (bermasalah)' : '');

    const akses = row.querySelector('[data-vip-badge]');
    akses.classList.toggle('badge-warning', item.vip);
    akses.classList.toggle('badge-neutral', !item.vip);
    akses.textContent = item.vip ? 'VIP' : 'Free';
    row.querySelector('[data-cost-cell]').textContent = item.cost;
}

function perbaruiRingkasanStatus() {
    ['hidup', 'maintenance', 'mati'].forEach((status) => {
        document.querySelector(`[data-status-count="${status}"]`).textContent =
            [...formEndpoint.querySelectorAll('tr.row')].filter((row) => row.dataset.status === status).length;
    });
}

async function kirimPerubahan(action, rows) {
    const data = new URLSearchParams();
    data.set('csrf', formEndpoint.elements.csrf.value);
    data.set('action', action);
    rows.forEach((row) => data.append('paths', row.dataset.path));
    if (action === 'edit') {
        data.set('cost', editEndpointCost.value.trim());
        data.set('access', endpointAccess.value);
    }

    sedangMenyimpan = true;
    endpointFeedback.hidden = true;
    editEndpointFeedback.hidden = true;
    sinkronTombolStatus();
    try {
        const response = await fetch('/admin/endpoint', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            },
            body: data.toString(),
        });
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            const message = (await response.text()).trim();
            if (response.redirected && new URL(response.url).pathname === '/admin/endpoint') {
                throw new Error('Server masih menjalankan kode lama. Restart aplikasi Node, lalu coba lagi.');
            }
            if (message && message.length < 200 && !/<\/?[a-z][\s\S]*>/i.test(message)) {
                throw new Error(message);
            }
            throw new Error('Server mengembalikan halaman HTML, bukan respons aksi. Periksa sesi Owner dan restart aplikasi Node.');
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Perubahan endpoint gagal disimpan');

        if (!Array.isArray(result.items) || result.items.length !== rows.length) {
            throw new Error('Respons server tidak cocok dengan endpoint yang dipilih.');
        }
        const itemsByPath = new Map(result.items.map((item) => [item.path, item]));
        rows.forEach((row) => {
            const item = itemsByPath.get(row.dataset.path);
            if (!item) throw new Error('Respons server tidak memuat endpoint yang dipilih.');
            perbaruiStatus(row, item);
        });
        perbaruiRingkasanStatus();
        sinkronTombolStatus();
        if (action === 'edit') editEndpointModal.close();
        tampilkanPesan(
            result.updatedCount
                ? `${result.updatedCount} endpoint berhasil diperbarui tanpa memuat ulang halaman.`
                : 'Tidak ada perubahan; status atau pengaturan sudah sesuai.',
        );
    } catch (error) {
        if (action === 'edit') {
            editEndpointFeedback.textContent = error.message;
            editEndpointFeedback.hidden = false;
        } else {
            tampilkanPesan(error.message);
        }
    } finally {
        sedangMenyimpan = false;
        sinkronTombolStatus();
    }
}

formEndpoint.addEventListener('submit', (event) => {
    const submitter = event.submitter;
    if (!submitter || !['hidup', 'maintenance', 'mati', 'edit'].includes(submitter.value)) return;
    event.preventDefault();
    const rowAction = submitter.matches('[data-row-status-action]') ? submitter.closest('tr') : null;
    const rows = rowAction ? [rowAction] : selectedRows();
    if (!rows.length) return tampilkanPesan('Pilih setidaknya satu endpoint.');
    kirimPerubahan(submitter.value, rows);
});

document.addEventListener('change', (event) => {
    if (event.target.matches('[name=paths], #selall')) requestAnimationFrame(sinkronTombolStatus);
});

document.querySelector('[data-edit-bulk]').addEventListener('click', () => {
    const rows = selectedRows();
    if (!rows.length) return;
    editEndpointCost.value = '';
    editEndpointFeedback.hidden = true;
    endpointAccess.value = '';
    selectedCountLabel.textContent = `${rows.length} endpoint dipilih`;
    accessDropdown.classList.remove('is-open');
    accessDropdown.querySelector('.dropdown-trigger').setAttribute('aria-expanded', 'false');
    accessDropdown.querySelector('.dropdown-value').textContent = 'Tidak diubah';
    accessDropdown.querySelectorAll('.dropdown-option').forEach((option) => {
        option.classList.toggle('is-selected', option.dataset.value === '');
    });
    editEndpointModal.showModal();
});

document.getElementById('endpointEditCancel').addEventListener('click', () => editEndpointModal.close());
const accessTrigger = accessDropdown.querySelector('.dropdown-trigger');
accessTrigger.addEventListener('click', () => {
    requestAnimationFrame(() => {
        accessTrigger.setAttribute('aria-expanded', String(accessDropdown.classList.contains('is-open')));
    });
});
accessDropdown.querySelectorAll('.dropdown-option').forEach((option) => {
    option.addEventListener('click', () => {
        endpointAccess.value = option.dataset.value;
        accessDropdown.querySelector('.dropdown-value').textContent = option.textContent;
        accessDropdown.querySelectorAll('.dropdown-option').forEach((item) => {
            item.classList.toggle('is-selected', item === option);
        });
        accessDropdown.classList.remove('is-open');
        accessTrigger.setAttribute('aria-expanded', 'false');
    });
});

sinkronTombolStatus();
