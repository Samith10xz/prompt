/* Graphix Prompt Studio — backend URL config (v1.2).
   ONE place to point the site at its backend. Leave empty to use the
   built-in generator and browser keys only (the site works fully
   without a backend). To use the Node backend in backend/, set this to
   its URL, e.g. 'https://api.prompt.graphixdesign.agency' or
   'http://localhost:3000' while testing. The same value can also be set
   from the Connect AI box on the Builder page (saved in localStorage).
   Never put an API key in this file. */
/* v1.6.1: on the live site the backend is the site itself — PHP endpoints in
   api/ (write, refine, health). Keys live on the server in ~/.gps-secrets.php,
   outside public_html and never in git. Elsewhere (local copies) stays empty. */
window.GPS_BACKEND_URL = (location.hostname === 'prompt.graphixdesign.agency') ? location.origin : '';
