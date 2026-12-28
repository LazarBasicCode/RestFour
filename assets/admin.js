const f = document.getElementById('f'),
    m = document.getElementById('m'),
    ya = document.getElementById('ya'),
    bulkEdit = document.getElementById('bulkEdit'),
    bulkEditForm = document.getElementById('bulkEditForm');
const boxes = () => [...f.querySelectorAll('[name=ids]')];
const bulkBanButton = document.getElementById('bulkBanButton');
let step, action, timer, targetIds = [];
const userVipDropdowns = new Map();

function updateBulkBanButton() {
    const selected = boxes().filter((checkbox) => checkbox.checked);
    const allBanned =
        selected.length > 0 && selected.every((checkbox) => checkbox.closest('tr').dataset.banned === 'true');
    const nextAction = allBanned ? 'unban' : 'ban';
    bulkBanButton.dataset.a = nextAction;
    bulkBanButton.setAttribute('aria-label', allBanned ? 'Unban' : 'Ban');
    bulkBanButton.querySelector('.material-symbols-outlined').textContent = allBanned ? 'lock_open' : 'block';
    bulkBanButton.querySelector('[data-bulk-ban-label]').textContent = allBanned ? 'Unban' : 'Ban';
}

document.addEventListener('change', (event) => {
    if (event.target.matches('#selall, [name=ids]')) requestAnimationFrame(updateBulkBanButton);
});
updateBulkBanButton();

document.querySelectorAll('[data-user-vip-dropdown]').forEach((dropdown) => {
    const form = dropdown.closest('form');
    const modal = dropdown.closest('.modal-card');
    const input = form.querySelector('[name=vip]');
    const trigger = dropdown.querySelector('.dropdown-trigger');
    const options = [...dropdown.querySelectorAll('.dropdown-option')];
    const setValue = (value) => {
        const selected = options.find((option) => option.dataset.value === value);
        if (!selected) return;
        input.value = value;
        dropdown.querySelector('.dropdown-value').textContent = selected.textContent;
        options.forEach((option) => option.classList.toggle('is-selected', option === selected));
        dropdown.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        modal.classList.remove('user-vip-dropdown-open');
    };
    userVipDropdowns.set(form, { dropdown, modal, trigger, setValue });
    trigger.addEventListener('click', () => {
        requestAnimationFrame(() => {
            trigger.setAttribute('aria-expanded', String(dropdown.classList.contains('is-open')));
        });
    });
    options.forEach((option) => {
        option.addEventListener('click', () => setValue(option.dataset.value));
    });
});

document.addEventListener('click', () => {
    requestAnimationFrame(() => {
        userVipDropdowns.forEach(({ dropdown, modal, trigger }) => {
            const open = dropdown.classList.contains('is-open');
            modal.classList.toggle('user-vip-dropdown-open', open);
            trigger.setAttribute('aria-expanded', String(open));
        });
    });
});

document.getElementById('openAddUser').addEventListener('click', () => {
    const form = document.querySelector('#tambah form');
    form.reset();
    userVipDropdowns.get(form).setValue('');
    document.getElementById('tambah').showModal();
});

function send(ids) {
    document.getElementById('action').value = action;
    boxes().forEach((checkbox) => (checkbox.disabled = true));
    f.querySelectorAll('[data-submit-id]').forEach((input) => input.remove());
    ids.forEach((id) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'ids';
        input.value = id;
        input.dataset.submitId = 'true';
        f.append(input);
    });
    HTMLFormElement.prototype.submit.call(f);
}

// konfirmasi 2 kali, tombol baru aktif setelah 5 detik
function confirmStep() {
    m.querySelector('h3').textContent = action === 'ban' ? 'Ban pengguna?' : 'Hapus pengguna?';
    m.querySelector('p').textContent =
        'Konfirmasi ' + step + ' dari 2 (' + targetIds.length + ' akun)';
    const bar = m.querySelector('.bar');
    bar.classList.remove('go');
    void bar.offsetWidth;
    bar.classList.add('go');
    ya.disabled = true;
    clearTimeout(timer);
    timer = setTimeout(() => (ya.disabled = false), 5000);
}

f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const rowCheckbox = b.closest('tr')?.querySelector('[name=ids]');
    targetIds = rowCheckbox
        ? [rowCheckbox.value]
        : boxes().filter((checkbox) => checkbox.checked).map((checkbox) => checkbox.value);
    if (!targetIds.length) return;
    action = b.dataset.a;
    if (action === 'atur') {
        bulkEditForm.reset();
        const modeDropdown = document.getElementById('bulkModeDropdown');
        modeDropdown.querySelector('.dropdown-value').textContent = 'Timpa';
        modeDropdown.classList.remove('is-open');
        modeDropdown.querySelector('.dropdown-trigger').setAttribute('aria-expanded', 'false');
        modeDropdown.querySelectorAll('.dropdown-option').forEach((option) => {
            option.classList.toggle('is-selected', option.dataset.value === 'timpa');
        });
        bulkEdit.showModal();
        return;
    }
    if (action !== 'ban' && action !== 'hapus') return send(targetIds);
    step = 1;
    confirmStep();
    m.showModal();
});
ya.onclick = () => {
    if (step === 1) {
        step = 2;
        confirmStep();
    } else send(targetIds);
};
document.getElementById('batal').onclick = () => m.close();
m.addEventListener('click', (e) => {
    if (e.target === m) m.close();
});

const modeDropdown = document.getElementById('bulkModeDropdown');
const modeTrigger = modeDropdown.querySelector('.dropdown-trigger');
modeTrigger.addEventListener('click', () => {
    requestAnimationFrame(() => {
        modeTrigger.setAttribute('aria-expanded', String(modeDropdown.classList.contains('is-open')));
    });
});
modeDropdown.querySelectorAll('.dropdown-option').forEach((option) => {
    option.addEventListener('click', () => {
        document.getElementById('bulkMode').value = option.dataset.value;
        modeDropdown.querySelector('.dropdown-value').textContent = option.textContent;
        modeTrigger.setAttribute('aria-expanded', 'false');
        modeDropdown.querySelectorAll('.dropdown-option').forEach((item) => {
            item.classList.toggle('is-selected', item === option);
        });
        modeDropdown.classList.remove('is-open');
    });
});

bulkEditForm.querySelectorAll('[name=vip]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
        if (checkbox.checked)
            bulkEditForm.querySelectorAll('[name=vip]').forEach((other) => {
                if (other !== checkbox) other.checked = false;
            });
        document.getElementById('bulkEditError').hidden = true;
    });
});

document.getElementById('bulkEditCancel').addEventListener('click', () => bulkEdit.close());
bulkEditForm.querySelector('[name=jumlah]').addEventListener('input', () => {
    document.getElementById('bulkEditError').hidden = true;
});
bulkEditForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const selected = boxes().filter((checkbox) => checkbox.checked);
    if (!selected.length) return;
    const limit = bulkEditForm.elements.jumlah.value.trim();
    const vip = bulkEditForm.querySelector('[name=vip]:checked');
    const error = document.getElementById('bulkEditError');
    if (!limit && !vip) {
        error.hidden = false;
        return;
    }
    error.hidden = true;

    bulkEditForm.querySelectorAll('input[name=ids]').forEach((input) => input.remove());
    selected.forEach((checkbox) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'ids';
        input.value = checkbox.value;
        bulkEditForm.append(input);
    });
    HTMLFormElement.prototype.submit.call(bulkEditForm);
});

document.querySelectorAll('[data-edit]').forEach(
    (b) =>
        (b.onclick = () => {
            const d = document.getElementById('edit'),
                editForm = d.querySelector('form'),
                el = editForm.elements,
                x = b.dataset;
            el.id.value = x.edit;
            el.nama.value = x.nama;
            el.email.value = x.email;
            el.limit.value = x.limit;
            el.apikey.value = x.key;
            userVipDropdowns.get(editForm).setValue('');
            d.showModal();
        }),
);

document.getElementById('gen')?.addEventListener('click', () => {
    const x = crypto.getRandomValues(new Uint8Array(10));
    document.getElementById('newkey').value = [...x]
        .map((v) => 'abcdefghijklmnopqrstuvwxyz0123456789'[v % 36])
        .join('');
});
document.getElementById('pulih')?.addEventListener('click', () => {
    document.querySelector('#edit [name=limit]').value = document.body.dataset.limit;
});
