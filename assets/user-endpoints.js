(() => {
    const modal = document.getElementById('userEndpointTry');
    if (!modal) return;

    const form = document.getElementById('userEndpointForm');
    const title = document.getElementById('userEndpointTitle');
    const subtitle = document.getElementById('userEndpointSubtitle');
    const path = document.getElementById('userEndpointPath');
    const summary = document.getElementById('userEndpointSummary');
    const parameterList = document.getElementById('userEndpointParameterList');
    const apiKey = document.getElementById('userEndpointApiKey');
    const fields = document.getElementById('userEndpointFields');
    const sendButton = document.getElementById('userEndpointSend');
    const responseStatus = document.getElementById('userEndpointResponseStatus');
    const responseText = document.getElementById('userEndpointResponseText');
    const imagePreview = document.getElementById('userEndpointImagePreview');
    const image = document.getElementById('userEndpointImage');
    const fileLink = document.getElementById('userEndpointFileLink');
    const tips = {
        apikey: 'Kredensial akun untuk autentikasi API.',
        kata: 'Kata atau teks yang akan diproses.',
        page: 'Nomor halaman hasil.',
        q: 'Kata kunci atau URL sumber.',
        query: 'Kata kunci pencarian.',
        text: 'Teks yang akan diproses.',
        text2: 'Teks kedua untuk endpoint yang memerlukannya.',
        url: 'URL sumber yang akan diproses.',
        username: 'Nama pengguna yang akan dicari.',
    };

    let activeUrl;
    let responseObjectUrl;

    function setTab(name) {
        modal.querySelectorAll('[data-user-test-tab]').forEach((tab) => {
            const active = tab.dataset.userTestTab === name;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-selected', String(active));
        });
        modal.querySelectorAll('[data-user-test-panel]').forEach((panel) => {
            panel.hidden = panel.dataset.userTestPanel !== name;
        });
    }

    function clearResponse() {
        responseText.hidden = true;
        responseText.textContent = '';
        imagePreview.hidden = true;
        image.removeAttribute('src');
        fileLink.hidden = true;
        fileLink.removeAttribute('href');
        if (responseObjectUrl) {
            URL.revokeObjectURL(responseObjectUrl);
            responseObjectUrl = null;
        }
    }

    image.addEventListener('error', () => {
        if (!responseObjectUrl || image.src !== responseObjectUrl) return;
        imagePreview.hidden = true;
        responseStatus.textContent = 'Gambar tidak dapat ditampilkan';
        responseText.textContent = 'Penyedia mengembalikan data yang tidak dapat dibuka sebagai gambar.';
        responseText.hidden = false;
    });

    function isiParameter(url, requiredText) {
        const parameters = new Map(
            [...url.searchParams.entries()]
                .filter(([name]) => name.toLowerCase() !== 'apikey')
                .map(([name, value]) => [name, value]),
        );
        requiredText
            .split('&')
            .map((name) => name.trim().toLowerCase())
            .filter((name) => name && name !== 'apikey' && !parameters.has(name))
            .forEach((name) => parameters.set(name, ''));
        fields.replaceChildren();
        parameterList.replaceChildren();

        parameters.forEach((value, name) => {
            const label = document.createElement('label');
            label.className = 'user-endpoint-field';
            label.textContent = name;

            const input = document.createElement('input');
            input.type = 'text';
            input.name = name;
            input.value = value;
            input.autocomplete = 'off';
            input.required = true;
            label.append(input);
            fields.append(label);

            const item = document.createElement('li');
            const code = document.createElement('code');
            code.textContent = name;
            const description = document.createElement('span');
            description.textContent = tips[name] || 'Parameter request endpoint.';
            item.append(code, description);
            parameterList.append(item);
        });

        const keyItem = document.createElement('li');
        const keyName = document.createElement('code');
        keyName.textContent = 'apikey';
        const keyDescription = document.createElement('span');
        keyDescription.textContent = tips.apikey;
        keyItem.append(keyName, keyDescription);
        parameterList.prepend(keyItem);

        if (!parameters.length) {
            const empty = document.createElement('li');
            empty.textContent = 'Tidak ada parameter tambahan.';
            parameterList.append(empty);
        }
    }

    function bukaModal(link) {
        activeUrl = new URL(link.href, window.location.href);
        const row = link.closest('tr');
        const nama = row && row.cells[0] ? row.cells[0].textContent.trim() : activeUrl.pathname;
        const kebutuhan = row && row.cells[1] ? row.cells[1].textContent.trim() : 'API key';

        title.textContent = nama;
        subtitle.textContent = 'Dokumentasi endpoint dan pengujian langsung';
        path.textContent = activeUrl.pathname;
        summary.textContent = `Endpoint ${nama}. Parameter yang diperlukan: ${kebutuhan}.`;
        apiKey.value = activeUrl.searchParams.get('apikey') || apiKey.value;
        isiParameter(activeUrl, kebutuhan);
        responseStatus.textContent = 'Jalankan request untuk melihat hasil.';
        clearResponse();
        setTab('request');
        modal.showModal();
    }

    async function kirimRequest() {
        if (!activeUrl) return;

        const requestUrl = new URL(activeUrl.pathname, window.location.origin);
        requestUrl.searchParams.set('apikey', apiKey.value);
        fields.querySelectorAll('input[name]').forEach((input) => {
            requestUrl.searchParams.append(input.name, input.value);
        });

        clearResponse();
        setTab('response');
        responseStatus.textContent = 'Mengirim request...';
        sendButton.disabled = true;

        try {
            const response = await fetch(requestUrl, {
                headers: { Accept: 'application/json, image/*, text/plain, */*' },
            });
            const contentType = response.headers.get('content-type') || '';
            responseStatus.textContent = `HTTP ${response.status} · ${contentType || 'tipe tidak diketahui'}`;

            if (contentType.startsWith('image/')) {
                const blob = await response.blob();
                responseObjectUrl = URL.createObjectURL(blob);
                image.src = responseObjectUrl;
                imagePreview.hidden = false;
                return;
            }

            if (contentType.includes('json') || contentType.startsWith('text/')) {
                const body = await response.text();
                try {
                    responseText.textContent = JSON.stringify(JSON.parse(body), null, 2);
                } catch {
                    responseText.textContent = body || '(response kosong)';
                }
                responseText.hidden = false;
                return;
            }

            const blob = await response.blob();
            responseObjectUrl = URL.createObjectURL(blob);
            fileLink.href = responseObjectUrl;
            fileLink.hidden = false;
        } catch (error) {
            responseStatus.textContent = 'Request gagal';
            responseText.textContent = error.message;
            responseText.hidden = false;
        } finally {
            sendButton.disabled = false;
        }
    }

    document.addEventListener('click', (event) => {
        const link = event.target.closest('.user-api-shell .user-endpoint-page a.btn-icons');
        if (!link) return;
        event.preventDefault();
        bukaModal(link);
    });

    modal.querySelectorAll('[data-user-test-tab]').forEach((tab) => {
        tab.addEventListener('click', () => setTab(tab.dataset.userTestTab));
    });
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        kirimRequest();
    });
    new MutationObserver(() => {
        if (!modal.classList.contains('is-active')) clearResponse();
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
})();
