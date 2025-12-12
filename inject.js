(function () {
    const CHECK_INTERVAL = 200;
    const MAX_ATTEMPTS = 50; // 10 seconds

    let attempts = 0;

    function checkSMH() {
        if (window.SMH && window.SMH.files && window.SMH.path) {
            console.log('Manga Fitter (Page): Found SMH data', window.SMH);
            window.postMessage({
                type: 'MANGA_FITTER_DATA',
                data: {
                    files: window.SMH.files,
                    path: window.SMH.path,
                    cid: window.SMH.cid,
                    md5: window.SMH.md5 // Sometimes needed for construction
                }
            }, '*');
            return true;
        }
        return false;
    }

    const timer = setInterval(() => {
        if (checkSMH() || ++attempts > MAX_ATTEMPTS) {
            clearInterval(timer);
        }
    }, CHECK_INTERVAL);

})();
