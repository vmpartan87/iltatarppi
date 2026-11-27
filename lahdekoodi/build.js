// Kokoaa pelin yhdeksi HTML-tiedostoksi: node build.js
// Tuottaa ../index.html (tavallinen) ja ../testi/index.html (testiversio, jossa bonuksen voi ostaa).
const fs = require('fs'), path = require('path');
const js = ['math', 'art', 'audio', 'game', 'bonus'].map(f => fs.readFileSync(path.join(__dirname, 'src', f + '.js'), 'utf8')).join('\n');
if (js.includes('</script')) throw new Error('script close in js');
const tpl = fs.readFileSync(path.join(__dirname, 'src', 'index.tpl.html'), 'utf8');
function make(out, { test, title, head }) {
  const html = tpl.replace('/*__JS__*/', () => js.replace('/*__TEST__*/false', test ? 'true' : 'false')).split('/*__TITLE__*/').join(title).replace('/*__HEAD__*/', head);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html);
  console.log(out, (fs.statSync(out).size / 1024).toFixed(1) + ' kB');
}
const root = process.argv[2] || path.join(__dirname, '..'); // oletuksena kirjoittaa repon juureen
make(path.join(root, 'index.html'), { test: false, title: 'Iltatärppi', head: '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" type="image/png" href="icon-192.png">' });
make(path.join(root, 'testi', 'index.html'), { test: true, title: 'Iltatärppi testi', head: '<link rel="apple-touch-icon" href="../icon-testi-180.png">\n<link rel="icon" type="image/png" href="../icon-testi-180.png">' });
if (process.argv[3]) make(process.argv[3], { test: true, title: 'Iltatärppi', head: '' }); // itsenäinen versio ilman kuvakelinkkejä
